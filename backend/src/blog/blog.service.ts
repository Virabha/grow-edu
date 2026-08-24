import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnprocessableEntityException,
} from '@nestjs/common';
import { SQL, and, asc, count, desc, eq, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import { blogCategories, blogPosts, blogPostCategories } from '../database/schema';
import { RevalidationService, REVALIDATE_TAGS } from '../site-config/revalidation.service';
import {
  isRichDocument,
  richDocumentToPlainText,
  type RichDocument,
} from '../common/rich-document/rich-document';

const READ_MINUTES = sql<number>`GREATEST(1, CEIL(LENGTH(${blogPosts.content}) / 1000.0))::int`;

function resolvePlainContent(
  content: string | undefined,
  contentRich: RichDocument | undefined,
): string {
  if (typeof content === 'string' && content.trim()) return content;
  if (contentRich && isRichDocument(contentRich)) {
    return richDocumentToPlainText(contentRich);
  }
  return '';
}
import { CLOCK, Clock } from '../common/clock';
import { JOB_QUEUE, JobQueue, registerAndRepeat } from '../jobs/job-queue';
import { CreateBlogCategoryDto } from './dto/create-blog-category.dto';
import { UpdateBlogCategoryDto } from './dto/update-blog-category.dto';
import { ListBlogCategoriesDto } from './dto/list-blog-categories.dto';
import { CreateBlogPostDto } from './dto/create-blog-post.dto';
import { UpdateBlogPostDto } from './dto/update-blog-post.dto';
import { ListBlogPostsDto } from './dto/list-blog-posts.dto';
import { PublicListBlogPostsDto } from './dto/public-list-blog-posts.dto';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 20;
const SCHEDULE_POLL_MS = 60_000;
const JOB_BLOG_PUBLISH_SCHEDULED = 'blog.schedule.publish';

type Db = PostgresJsDatabase<typeof schema>;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function paginationMeta(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

function validateStructuredData(data: Record<string, unknown>): void {
  if (!data['@context'] || !data['@type']) {
    throw new UnprocessableEntityException(
      'Structured data must include @context and @type',
    );
  }
  const context = data['@context'];
  if (typeof context !== 'string' && typeof context !== 'object') {
    throw new UnprocessableEntityException('@context must be a string or object');
  }
  const type = data['@type'];
  if (typeof type !== 'string' && !Array.isArray(type)) {
    throw new UnprocessableEntityException('@type must be a string or array');
  }
}

@Injectable()
export class BlogService implements OnModuleInit {
  private readonly logger = new Logger(BlogService.name);

  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOB_QUEUE) private readonly queue: JobQueue,
    private readonly revalidation: RevalidationService,
  ) {}

  private async insertPostCategories(postId: string, categoryIds: string[]) {
    if (categoryIds.length === 0) return;
    await this.db.insert(blogPostCategories).values(
      categoryIds.map((categoryId, index) => ({
        postId,
        categoryId,
        displayOrder: index,
      })),
    );
  }

  private async validateCategoryIds(categoryIds: string[]): Promise<string[]> {
    const unique = [...new Set(categoryIds.filter(Boolean))];

    if (unique.length > 0) {
      const found = await this.db
        .select({ id: blogCategories.id })
        .from(blogCategories)
        .where(
          and(
            inArray(blogCategories.id, unique),
            eq(blogCategories.isDeleted, false),
          ),
        );
      const known = new Set(found.map((c) => c.id));
      const missing = unique.filter((id) => !known.has(id));
      if (missing.length > 0) {
        throw new NotFoundException(`Unknown blog categories: ${missing.join(', ')}`);
      }
    }

    return unique;
  }

  private async syncPostCategories(
    postId: string,
    categoryIds: string[],
  ): Promise<string | null> {
    const unique = await this.validateCategoryIds(categoryIds);

    await this.db
      .delete(blogPostCategories)
      .where(eq(blogPostCategories.postId, postId));

    if (unique.length === 0) return null;

    await this.db.insert(blogPostCategories).values(
      unique.map((categoryId, index) => ({
        postId,
        categoryId,
        displayOrder: index,
      })),
    );

    return unique[0] ?? null;
  }

  private async categoriesForPosts(
    postIds: string[],
  ): Promise<Map<string, { id: string; name: string; slug: string }[]>> {
    const byPost = new Map<string, { id: string; name: string; slug: string }[]>();
    if (postIds.length === 0) return byPost;

    const rows = await this.db
      .select({
        postId: blogPostCategories.postId,
        id: blogCategories.id,
        name: blogCategories.name,
        slug: blogCategories.slug,
      })
      .from(blogPostCategories)
      .innerJoin(blogCategories, eq(blogPostCategories.categoryId, blogCategories.id))
      .where(
        and(
          inArray(blogPostCategories.postId, postIds),
          eq(blogCategories.isDeleted, false),
        ),
      )
      .orderBy(asc(blogPostCategories.displayOrder));

    for (const row of rows) {
      const list = byPost.get(row.postId);
      const entry = { id: row.id, name: row.name, slug: row.slug };
      if (list) list.push(entry);
      else byPost.set(row.postId, [entry]);
    }
    return byPost;
  }

  onModuleInit() {
    registerAndRepeat(
      this.queue,
      JOB_BLOG_PUBLISH_SCHEDULED,
      () => this.publishDueScheduledPosts(),
      SCHEDULE_POLL_MS,
      (err) => this.logger.error('Failed to schedule blog publish job', err),
    );
  }

  private async publishDueScheduledPosts(): Promise<void> {
    const now = this.clock.now();
    const rows = await this.db
      .select({ id: blogPosts.id })
      .from(blogPosts)
      .where(
        and(
          eq(blogPosts.status, 'SCHEDULED'),
          eq(blogPosts.isDeleted, false),
          lte(blogPosts.scheduledAt, now),
        ),
      );
    for (const { id } of rows) {
      await this.db
        .update(blogPosts)
        .set({ status: 'PUBLISHED', publishedAt: now, updatedAt: now })
        .where(eq(blogPosts.id, id));
    }
  }

  private async iterateSlug(
    base: string,
    isAvailable: (slug: string) => Promise<boolean>,
  ): Promise<string> {
    if (await isAvailable(base)) return base;
    for (let n = 2; n <= 50; n++) {
      const candidate = `${base}-${n}`;
      if (await isAvailable(candidate)) return candidate;
    }
    return `${base}-${Date.now()}`;
  }

  private async uniqueSlugForCategory(base: string, excludeId?: string): Promise<string> {
    return this.iterateSlug(base, async (slug) => {
      const [row] = await this.db
        .select({ id: blogCategories.id })
        .from(blogCategories)
        .where(eq(blogCategories.slug, slug))
        .limit(1);
      return !row || row.id === excludeId;
    });
  }

  private async uniqueSlugForPost(base: string, excludeId?: string): Promise<string> {
    return this.iterateSlug(base, async (slug) => {
      const [row] = await this.db
        .select({ id: blogPosts.id })
        .from(blogPosts)
        .where(eq(blogPosts.slug, slug))
        .limit(1);
      return !row || row.id === excludeId;
    });
  }

  private async loadCategory(id: string) {
    const [row] = await this.db
      .select()
      .from(blogCategories)
      .where(and(eq(blogCategories.id, id), eq(blogCategories.isDeleted, false)))
      .limit(1);
    if (!row) throw new NotFoundException(`Blog category ${id} not found`);
    return row;
  }

  private async loadPost(id: string) {
    const [row] = await this.db
      .select()
      .from(blogPosts)
      .where(and(eq(blogPosts.id, id), eq(blogPosts.isDeleted, false)))
      .limit(1);
    if (!row) throw new NotFoundException(`Blog post ${id} not found`);
    return row;
  }

  async listPublicCategories() {
    const postCountSubq = sql<number>`(
      SELECT count(*)::int FROM blog_posts bp
      WHERE bp.category_id = ${blogCategories.id}
        AND bp.is_deleted = false
        AND bp.status = 'PUBLISHED'
    )`;

    return this.db
      .select({
        id: blogCategories.id,
        name: blogCategories.name,
        slug: blogCategories.slug,
        displayOrder: blogCategories.displayOrder,
        postCount: postCountSubq,
      })
      .from(blogCategories)
      .where(
        and(
          eq(blogCategories.isDeleted, false),
          eq(blogCategories.isActive, true),
        ),
      )
      .orderBy(blogCategories.displayOrder, blogCategories.name);
  }

  async listCategories(query: ListBlogCategoriesDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(blogCategories.isDeleted, false)];
    if (query.search) {
      conditions.push(ilike(blogCategories.name, `%${query.search}%`));
    }
    if (query.isActive !== undefined) {
      conditions.push(eq(blogCategories.isActive, query.isActive === 'true'));
    }

    const where = and(...conditions);

    const postCountSubq = sql<number>`(
      SELECT count(*)::int FROM blog_posts bp
      WHERE bp.category_id = ${blogCategories.id}
        AND bp.is_deleted = false
    )`;

    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: blogCategories.id,
          name: blogCategories.name,
          slug: blogCategories.slug,
          displayOrder: blogCategories.displayOrder,
          isActive: blogCategories.isActive,
          createdAt: blogCategories.createdAt,
          updatedAt: blogCategories.updatedAt,
          postCount: postCountSubq,
        })
        .from(blogCategories)
        .where(where)
        .orderBy(blogCategories.displayOrder, blogCategories.name)
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(blogCategories).where(where),
    ]);

    return {
      data: rows,
      pagination: paginationMeta(page, limit, Number(total)),
    };
  }

  async createCategory(dto: CreateBlogCategoryDto) {
    const base = dto.slug ? slugify(dto.slug) : slugify(dto.name);

    if (dto.slug) {
      const [conflict] = await this.db
        .select({ id: blogCategories.id })
        .from(blogCategories)
        .where(eq(blogCategories.slug, base))
        .limit(1);
      if (conflict) {
        throw new ConflictException(`A blog category with slug "${base}" already exists`);
      }
    }

    const slug = dto.slug ? base : await this.uniqueSlugForCategory(base);

    const [row] = await this.db
      .insert(blogCategories)
      .values({
        name: dto.name,
        slug,
        displayOrder: dto.displayOrder ?? 0,
        isActive: dto.isActive ?? true,
      })
      .returning();
    return row;
  }

  async getCategory(id: string) {
    return this.loadCategory(id);
  }

  async updateCategory(id: string, dto: UpdateBlogCategoryDto) {
    const existing = await this.loadCategory(id);

    if (dto.slug !== undefined) {
      const normalized = slugify(dto.slug);
      if (normalized !== existing.slug) {
        const [conflict] = await this.db
          .select({ id: blogCategories.id })
          .from(blogCategories)
          .where(eq(blogCategories.slug, normalized))
          .limit(1);
        if (conflict && conflict.id !== id) {
          throw new ConflictException(`A blog category with slug "${normalized}" already exists`);
        }
      }
    }

    const [updated] = await this.db
      .update(blogCategories)
      .set({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.slug !== undefined && { slug: slugify(dto.slug) }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedAt: this.clock.now(),
      })
      .where(eq(blogCategories.id, id))
      .returning();
    return updated;
  }

  async deleteCategory(id: string) {
    await this.loadCategory(id);

    const [{ postCount }] = await this.db
      .select({ postCount: count() })
      .from(blogPosts)
      .where(and(eq(blogPosts.categoryId, id), eq(blogPosts.isDeleted, false)));

    if (Number(postCount) > 0) {
      throw new ConflictException(
        `Cannot delete category: it still has ${postCount} active post(s). Reassign or delete those posts first.`,
      );
    }

    await this.db
      .update(blogCategories)
      .set({ isDeleted: true, updatedAt: this.clock.now() })
      .where(eq(blogCategories.id, id));

    return { deleted: true, id };
  }

  async listPosts(query: ListBlogPostsDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(blogPosts.isDeleted, false)];
    if (query.search) {
      conditions.push(ilike(blogPosts.title, `%${query.search}%`));
    }
    if (query.status) {
      conditions.push(eq(blogPosts.status, query.status));
    }

    const where = and(...conditions);

    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: blogPosts.id,
          title: blogPosts.title,
          slug: blogPosts.slug,
          categoryId: blogPosts.categoryId,
          categoryName: blogCategories.name,
          authorName: blogPosts.authorName,
          status: blogPosts.status,
          views: blogPosts.viewCount,
          scheduledAt: blogPosts.scheduledAt,
          publishedAt: blogPosts.publishedAt,
          createdAt: blogPosts.createdAt,
          updatedAt: blogPosts.updatedAt,
        })
        .from(blogPosts)
        .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
        .where(where)
        .orderBy(desc(blogPosts.createdAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(blogPosts).where(where),
    ]);

    return {
      data: rows,
      pagination: paginationMeta(page, limit, Number(total)),
    };
  }

  async createPost(dto: CreateBlogPostDto) {
    if (dto.structuredData) validateStructuredData(dto.structuredData);

    const base = dto.slug ? slugify(dto.slug) : slugify(dto.title);

    if (dto.slug) {
      const [conflict] = await this.db
        .select({ id: blogPosts.id })
        .from(blogPosts)
        .where(eq(blogPosts.slug, base))
        .limit(1);
      if (conflict) {
        throw new ConflictException(`A blog post with slug "${base}" already exists`);
      }
    }

    const slug = dto.slug ? base : await this.uniqueSlugForPost(base);

    const now = this.clock.now();
    const status = dto.status ?? 'DRAFT';
    const publishedAt = status === 'PUBLISHED' ? now : null;
    const scheduledAt =
      status === 'SCHEDULED' && dto.scheduledAt ? new Date(dto.scheduledAt) : null;

    const categoryIds = await this.validateCategoryIds(
      dto.categoryIds ?? (dto.categoryId ? [dto.categoryId] : []),
    );

    const [row] = await this.db
      .insert(blogPosts)
      .values({
        categoryId: categoryIds[0] ?? null,
        title: dto.title,
        slug,
        excerpt: dto.excerpt ?? null,
        content: resolvePlainContent(dto.content, dto.contentRich),
        contentRich: dto.contentRich ?? null,
        coverImageUrl: dto.coverImageUrl ?? null,
        authorName: dto.authorName ?? null,
        status,
        tags: dto.tags ?? [],
        scheduledAt,
        publishedAt,
        metaTitle: dto.metaTitle ?? null,
        metaDescription: dto.metaDescription ?? null,
        canonicalUrl: dto.canonicalUrl ?? null,
        ogImageUrl: dto.ogImageUrl ?? null,
        structuredData: dto.structuredData ?? null,
      })
      .returning();

    await this.insertPostCategories(row.id, categoryIds);

    this.revalidation.trigger(REVALIDATE_TAGS.blog);
    const categories = (await this.categoriesForPosts([row.id])).get(row.id) ?? [];
    return { ...row, categories, categoryIds: categories.map((c) => c.id) };
  }

  async getPost(id: string) {
    const [row] = await this.db
      .select({
        id: blogPosts.id,
        categoryId: blogPosts.categoryId,
        categoryName: blogCategories.name,
        title: blogPosts.title,
        slug: blogPosts.slug,
        excerpt: blogPosts.excerpt,
        content: blogPosts.content,
        contentRich: blogPosts.contentRich,
        coverImageUrl: blogPosts.coverImageUrl,
        authorName: blogPosts.authorName,
        authorUserId: blogPosts.authorUserId,
        status: blogPosts.status,
        tags: blogPosts.tags,
        views: blogPosts.viewCount,
        scheduledAt: blogPosts.scheduledAt,
        publishedAt: blogPosts.publishedAt,
        metaTitle: blogPosts.metaTitle,
        metaDescription: blogPosts.metaDescription,
        canonicalUrl: blogPosts.canonicalUrl,
        ogImageUrl: blogPosts.ogImageUrl,
        structuredData: blogPosts.structuredData,
        isDeleted: blogPosts.isDeleted,
        createdAt: blogPosts.createdAt,
        updatedAt: blogPosts.updatedAt,
      })
      .from(blogPosts)
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(and(eq(blogPosts.id, id), eq(blogPosts.isDeleted, false)))
      .limit(1);
    if (!row) throw new NotFoundException(`Blog post ${id} not found`);

    const categories = (await this.categoriesForPosts([row.id])).get(row.id) ?? [];
    return { ...row, categories, categoryIds: categories.map((c) => c.id) };
  }

  async updatePost(id: string, dto: UpdateBlogPostDto) {
    if (dto.structuredData) validateStructuredData(dto.structuredData);

    const existing = await this.loadPost(id);

    if (dto.slug !== undefined) {
      const normalized = slugify(dto.slug);
      if (normalized !== existing.slug) {
        const [conflict] = await this.db
          .select({ id: blogPosts.id })
          .from(blogPosts)
          .where(eq(blogPosts.slug, normalized))
          .limit(1);
        if (conflict && conflict.id !== id) {
          throw new ConflictException(`A blog post with slug "${normalized}" already exists`);
        }
      }
    }

    const now = this.clock.now();
    const goingLive = dto.status === 'PUBLISHED' && existing.publishedAt === null;

    const scheduledAt =
      dto.status === 'SCHEDULED' && dto.scheduledAt
        ? new Date(dto.scheduledAt)
        : dto.status === 'SCHEDULED'
          ? existing.scheduledAt
          : dto.status !== undefined
            ? null
            : undefined;

    const [updated] = await this.db
      .update(blogPosts)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.slug !== undefined && { slug: slugify(dto.slug) }),
        ...(dto.excerpt !== undefined && { excerpt: dto.excerpt }),
        ...(dto.contentRich !== undefined
          ? { content: resolvePlainContent(dto.content, dto.contentRich) }
          : dto.content !== undefined
            ? { content: dto.content }
            : {}),
        ...(dto.contentRich !== undefined && { contentRich: dto.contentRich }),
        ...(dto.coverImageUrl !== undefined && { coverImageUrl: dto.coverImageUrl }),
        ...(dto.authorName !== undefined && { authorName: dto.authorName }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
        ...(dto.metaTitle !== undefined && { metaTitle: dto.metaTitle }),
        ...(dto.metaDescription !== undefined && { metaDescription: dto.metaDescription }),
        ...(dto.canonicalUrl !== undefined && { canonicalUrl: dto.canonicalUrl }),
        ...(dto.ogImageUrl !== undefined && { ogImageUrl: dto.ogImageUrl }),
        ...(dto.structuredData !== undefined && { structuredData: dto.structuredData }),
        ...(scheduledAt !== undefined && { scheduledAt }),
        ...(goingLive && { publishedAt: now }),
        updatedAt: now,
      })
      .where(eq(blogPosts.id, id))
      .returning();

    const requestedCategories =
      dto.categoryIds ?? (dto.categoryId !== undefined ? [dto.categoryId].filter(Boolean) as string[] : undefined);

    if (requestedCategories !== undefined) {
      const primary = await this.syncPostCategories(id, requestedCategories);
      if (primary !== updated.categoryId) {
        await this.db
          .update(blogPosts)
          .set({ categoryId: primary })
          .where(eq(blogPosts.id, id));
        updated.categoryId = primary;
      }
    }

    this.revalidation.trigger(REVALIDATE_TAGS.blog);
    const categories = (await this.categoriesForPosts([id])).get(id) ?? [];
    return { ...updated, categories, categoryIds: categories.map((c) => c.id) };
  }

  async publishPost(id: string) {
    const existing = await this.loadPost(id);
    if (existing.status === 'PUBLISHED') return this.getPost(id);
    const now = this.clock.now();
    await this.db
      .update(blogPosts)
      .set({
        status: 'PUBLISHED',
        publishedAt: now,
        scheduledAt: null,
        updatedAt: now,
      })
      .where(eq(blogPosts.id, id));
    return this.getPost(id);
  }

  async unpublishPost(id: string) {
    const existing = await this.loadPost(id);
    if (existing.status === 'DRAFT') return this.getPost(id);
    const now = this.clock.now();
    await this.db
      .update(blogPosts)
      .set({
        status: 'DRAFT',
        publishedAt: null,
        scheduledAt: null,
        updatedAt: now,
      })
      .where(eq(blogPosts.id, id));
    return this.getPost(id);
  }

  async schedulePost(id: string, scheduledAt: Date) {
    await this.loadPost(id);
    const now = this.clock.now();
    await this.db
      .update(blogPosts)
      .set({
        status: 'SCHEDULED',
        scheduledAt,
        publishedAt: null,
        updatedAt: now,
      })
      .where(eq(blogPosts.id, id));
    return this.getPost(id);
  }

  async deletePost(id: string) {
    await this.loadPost(id);
    await this.db
      .update(blogPosts)
      .set({ isDeleted: true, updatedAt: this.clock.now() })
      .where(eq(blogPosts.id, id));
    return { deleted: true, id };
  }

  async listPublicPosts(query: PublicListBlogPostsDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [
      eq(blogPosts.isDeleted, false),
      eq(blogPosts.status, 'PUBLISHED'),
    ];

    if (query.categorySlug) {
      const [cat] = await this.db
        .select({ id: blogCategories.id })
        .from(blogCategories)
        .where(
          and(
            eq(blogCategories.slug, query.categorySlug),
            eq(blogCategories.isDeleted, false),
          ),
        )
        .limit(1);
      if (!cat) {
        return { data: [], pagination: paginationMeta(page, limit, 0) };
      }
      const tagged = await this.db
        .select({ postId: blogPostCategories.postId })
        .from(blogPostCategories)
        .where(eq(blogPostCategories.categoryId, cat.id));
      const postIds = tagged.map((t) => t.postId);
      if (postIds.length === 0) {
        return { data: [], pagination: paginationMeta(page, limit, 0) };
      }
      conditions.push(inArray(blogPosts.id, postIds));
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      const match = or(
        ilike(blogPosts.title, term),
        ilike(blogPosts.excerpt, term),
      );
      if (match) conditions.push(match);
    }

    const where = and(...conditions);

    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: blogPosts.id,
          title: blogPosts.title,
          slug: blogPosts.slug,
          excerpt: blogPosts.excerpt,
          coverImageUrl: blogPosts.coverImageUrl,
          authorName: blogPosts.authorName,
          tags: blogPosts.tags,
          views: blogPosts.viewCount,
          publishedAt: blogPosts.publishedAt,
          categoryId: blogPosts.categoryId,
          categoryName: blogCategories.name,
          readMinutes: READ_MINUTES,
        })
        .from(blogPosts)
        .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
        .where(where)
        .orderBy(desc(blogPosts.publishedAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(blogPosts).where(where),
    ]);

    const byPost = await this.categoriesForPosts(rows.map((r) => r.id));

    return {
      data: rows.map((r) => ({ ...r, categories: byPost.get(r.id) ?? [] })),
      pagination: paginationMeta(page, limit, Number(total)),
    };
  }

  async getPublicPostBySlug(slug: string) {
    const [row] = await this.db
      .select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        excerpt: blogPosts.excerpt,
        content: blogPosts.content,
        contentRich: blogPosts.contentRich,
        coverImageUrl: blogPosts.coverImageUrl,
        authorName: blogPosts.authorName,
        status: blogPosts.status,
        tags: blogPosts.tags,
        views: blogPosts.viewCount,
        publishedAt: blogPosts.publishedAt,
        categoryId: blogPosts.categoryId,
        categoryName: blogCategories.name,
        metaTitle: blogPosts.metaTitle,
        metaDescription: blogPosts.metaDescription,
        canonicalUrl: blogPosts.canonicalUrl,
        ogImageUrl: blogPosts.ogImageUrl,
        structuredData: blogPosts.structuredData,
        readMinutes: READ_MINUTES,
      })
      .from(blogPosts)
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(
        and(
          eq(blogPosts.slug, slug),
          eq(blogPosts.status, 'PUBLISHED'),
          eq(blogPosts.isDeleted, false),
        ),
      )
      .limit(1);

    if (!row) throw new NotFoundException(`Blog post "${slug}" not found`);

    await this.db
      .update(blogPosts)
      .set({ viewCount: sql`${blogPosts.viewCount} + 1` })
      .where(eq(blogPosts.id, row.id));

    const categories = (await this.categoriesForPosts([row.id])).get(row.id) ?? [];

    return {
      ...row,
      categories,
      views: row.views + 1,
      meta: {
        title: row.metaTitle ?? row.title,
        description: row.metaDescription ?? row.excerpt ?? null,
        canonicalUrl: row.canonicalUrl ?? null,
        ogImageUrl: row.ogImageUrl ?? row.coverImageUrl ?? null,
        structuredData: row.structuredData ?? null,
      },
    };
  }
}
