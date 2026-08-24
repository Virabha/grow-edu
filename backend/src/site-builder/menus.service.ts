import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asc, count, eq, inArray } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../database/schema';
import { menuItems, menus } from '../database/schema';
import { DATABASE_CONNECTION } from '../database/database.module';
import { CreateMenuDto, UpdateMenuDto } from './dto/menu.dto';
import { CreateMenuItemDto, UpdateMenuItemDto } from './dto/menu-item.dto';
import { RevalidationService, REVALIDATE_TAGS } from '../site-config/revalidation.service';

type Db = PostgresJsDatabase<typeof schema>;

interface MenuItemRow {
  id: string;
  menu: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  isActive: boolean;
  displayOrder: number;
  parentItemId: string | null;
}

export interface MenuItemNode extends MenuItemRow {
  children: MenuItemNode[];
}

function buildTree(items: MenuItemRow[]): MenuItemNode[] {
  const map = new Map<string, MenuItemNode>();
  for (const item of items) {
    map.set(item.id, { ...item, children: [] });
  }
  const roots: MenuItemNode[] = [];
  for (const item of items) {
    const node = map.get(item.id);
    if (!node) continue;
    if (item.parentItemId && map.has(item.parentItemId)) {
      map.get(item.parentItemId)?.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

function collectIds(nodes: MenuItemNode[]): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    ids.push(node.id);
    ids.push(...collectIds(node.children));
  }
  return ids;
}

function detectCycle(
  itemId: string,
  newParentId: string,
  allItems: MenuItemRow[],
): boolean {
  const parentMap = new Map<string, string | null>();
  for (const i of allItems) {
    parentMap.set(i.id, i.parentItemId);
  }
  parentMap.set(itemId, newParentId);
  let current: string | null = newParentId;
  const visited = new Set<string>();
  while (current !== null) {
    if (current === itemId) return true;
    if (visited.has(current)) return false;
    visited.add(current);
    current = parentMap.get(current) ?? null;
  }
  return false;
}

@Injectable()
export class MenusService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Db,
    private readonly revalidation: RevalidationService,
  ) {}

  private async findOrCreateMenu(key: string): Promise<string> {
    const [existing] = await this.db
      .select({ menuId: menus.menuId })
      .from(menus)
      .where(eq(menus.key, key))
      .limit(1);
    if (existing) return existing.menuId;
    const [created] = await this.db
      .insert(menus)
      .values({ key, name: key })
      .returning({ menuId: menus.menuId });
    return created.menuId;
  }

  async listMenus(page: number, limit: number) {
    const offset = (page - 1) * limit;
    const [totalResult, rows] = await Promise.all([
      this.db.select({ count: count() }).from(menus),
      this.db
        .select()
        .from(menus)
        .orderBy(asc(menus.key))
        .limit(limit)
        .offset(offset),
    ]);
    const total = totalResult[0]?.count ?? 0;
    return {
      data: rows.map((r) => ({ id: r.menuId, key: r.key, name: r.name })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getMenuByKey(key: string) {
    const [menu] = await this.db
      .select()
      .from(menus)
      .where(eq(menus.key, key))
      .limit(1);
    if (!menu) throw new NotFoundException(`Menu "${key}" not found`);

    const rawItems = await this.db
      .select({
        id: menuItems.itemId,
        label: menuItems.label,
        url: menuItems.url,
        openInNewTab: menuItems.openInNewTab,
        isActive: menuItems.isVisible,
        displayOrder: menuItems.displayOrder,
        parentItemId: menuItems.parentItemId,
      })
      .from(menuItems)
      .where(eq(menuItems.menuId, menu.menuId))
      .orderBy(asc(menuItems.displayOrder));

    const flat: MenuItemRow[] = rawItems.map((r) => ({
      ...r,
      menu: menu.key,
    }));

    return {
      id: menu.menuId,
      key: menu.key,
      name: menu.name,
      items: buildTree(flat),
    };
  }

  async createMenu(dto: CreateMenuDto) {
    const [existing] = await this.db
      .select({ menuId: menus.menuId })
      .from(menus)
      .where(eq(menus.key, dto.key))
      .limit(1);
    if (existing) throw new ConflictException(`Menu with key "${dto.key}" already exists`);
    const [row] = await this.db
      .insert(menus)
      .values({ key: dto.key, name: dto.name })
      .returning();
    return { id: row.menuId, key: row.key, name: row.name };
  }

  async updateMenu(menuId: string, dto: UpdateMenuDto) {
    const [existing] = await this.db
      .select()
      .from(menus)
      .where(eq(menus.menuId, menuId))
      .limit(1);
    if (!existing) throw new NotFoundException(`Menu ${menuId} not found`);
    const [row] = await this.db
      .update(menus)
      .set({
        ...(dto.name !== undefined && { name: dto.name }),
        updatedAt: new Date(),
      })
      .where(eq(menus.menuId, menuId))
      .returning();
    return { id: row.menuId, key: row.key, name: row.name };
  }

  async deleteMenu(menuId: string) {
    const [existing] = await this.db
      .select({ menuId: menus.menuId })
      .from(menus)
      .where(eq(menus.menuId, menuId))
      .limit(1);
    if (!existing) throw new NotFoundException(`Menu ${menuId} not found`);
    await this.db.delete(menuItems).where(eq(menuItems.menuId, menuId));
    await this.db.delete(menus).where(eq(menus.menuId, menuId));
    return { deleted: true, menuId };
  }

  async listMenuItems(page: number, limit: number) {
    const offset = (page - 1) * limit;
    const [totalResult, rows] = await Promise.all([
      this.db.select({ count: count() }).from(menuItems),
      this.db
        .select({
          id: menuItems.itemId,
          menuId: menuItems.menuId,
          label: menuItems.label,
          url: menuItems.url,
          openInNewTab: menuItems.openInNewTab,
          isActive: menuItems.isVisible,
          displayOrder: menuItems.displayOrder,
          parentItemId: menuItems.parentItemId,
          menuKey: menus.key,
        })
        .from(menuItems)
        .innerJoin(menus, eq(menuItems.menuId, menus.menuId))
        .orderBy(asc(menus.key), asc(menuItems.displayOrder))
        .limit(limit)
        .offset(offset),
    ]);
    const total = totalResult[0]?.count ?? 0;
    return {
      data: rows.map((r) => ({
        id: r.id,
        menu: r.menuKey,
        label: r.label,
        url: r.url,
        openInNewTab: r.openInNewTab,
        isActive: r.isActive,
        displayOrder: r.displayOrder,
        parentItemId: r.parentItemId,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async createMenuItem(dto: CreateMenuItemDto) {
    const menuId = await this.findOrCreateMenu(dto.menu);

    if (dto.parentItemId) {
      const [parent] = await this.db
        .select({ itemId: menuItems.itemId, menuId: menuItems.menuId })
        .from(menuItems)
        .where(eq(menuItems.itemId, dto.parentItemId))
        .limit(1);
      if (!parent) throw new NotFoundException(`Parent item ${dto.parentItemId} not found`);
      if (parent.menuId !== menuId) {
        throw new BadRequestException('Parent item belongs to a different menu');
      }
    }

    const [row] = await this.db
      .insert(menuItems)
      .values({
        menuId,
        parentItemId: dto.parentItemId ?? null,
        label: dto.label,
        url: dto.url,
        openInNewTab: dto.openInNewTab ?? false,
        isVisible: dto.isActive ?? true,
        displayOrder: dto.displayOrder ?? 0,
      })
      .returning();

    this.revalidation.trigger(REVALIDATE_TAGS.siteConfig);

    return {
      id: row.itemId,
      menu: dto.menu,
      label: row.label,
      url: row.url,
      openInNewTab: row.openInNewTab,
      isActive: row.isVisible,
      displayOrder: row.displayOrder,
      parentItemId: row.parentItemId,
    };
  }

  async updateMenuItem(itemId: string, dto: UpdateMenuItemDto) {
    const [existing] = await this.db
      .select({
        itemId: menuItems.itemId,
        menuId: menuItems.menuId,
        parentItemId: menuItems.parentItemId,
      })
      .from(menuItems)
      .where(eq(menuItems.itemId, itemId))
      .limit(1);
    if (!existing) throw new NotFoundException(`Menu item ${itemId} not found`);

    let newMenuId = existing.menuId;
    let menuKey: string | undefined = dto.menu;

    if (dto.menu) {
      newMenuId = await this.findOrCreateMenu(dto.menu);
    } else {
      const [m] = await this.db
        .select({ key: menus.key })
        .from(menus)
        .where(eq(menus.menuId, existing.menuId))
        .limit(1);
      menuKey = m?.key;
    }

    if (dto.parentItemId !== undefined && dto.parentItemId !== null) {
      const allRaw = await this.db
        .select({
          id: menuItems.itemId,
          parentItemId: menuItems.parentItemId,
          menuId: menuItems.menuId,
        })
        .from(menuItems)
        .where(eq(menuItems.menuId, newMenuId));

      const allFlat: MenuItemRow[] = allRaw.map((r) => ({
        id: r.id,
        menu: '',
        label: '',
        url: '',
        openInNewTab: false,
        isActive: true,
        displayOrder: 0,
        parentItemId: r.parentItemId,
      }));

      if (detectCycle(itemId, dto.parentItemId, allFlat)) {
        throw new BadRequestException('Setting this parent would create a cycle');
      }

      const [parent] = await this.db
        .select({ menuId: menuItems.menuId })
        .from(menuItems)
        .where(eq(menuItems.itemId, dto.parentItemId))
        .limit(1);
      if (!parent) throw new NotFoundException(`Parent item ${dto.parentItemId} not found`);
      if (parent.menuId !== newMenuId) {
        throw new BadRequestException('Parent item belongs to a different menu');
      }
    }

    const [row] = await this.db
      .update(menuItems)
      .set({
        ...(newMenuId !== existing.menuId && { menuId: newMenuId }),
        ...(dto.label !== undefined && { label: dto.label }),
        ...(dto.url !== undefined && { url: dto.url }),
        ...(dto.openInNewTab !== undefined && { openInNewTab: dto.openInNewTab }),
        ...(dto.isActive !== undefined && { isVisible: dto.isActive }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.parentItemId !== undefined && { parentItemId: dto.parentItemId }),
        updatedAt: new Date(),
      })
      .where(eq(menuItems.itemId, itemId))
      .returning();

    this.revalidation.trigger(REVALIDATE_TAGS.siteConfig);

    return {
      id: row.itemId,
      menu: menuKey ?? dto.menu,
      label: row.label,
      url: row.url,
      openInNewTab: row.openInNewTab,
      isActive: row.isVisible,
      displayOrder: row.displayOrder,
      parentItemId: row.parentItemId,
    };
  }

  async deleteMenuItem(itemId: string) {
    const [existing] = await this.db
      .select({ itemId: menuItems.itemId })
      .from(menuItems)
      .where(eq(menuItems.itemId, itemId))
      .limit(1);
    if (!existing) throw new NotFoundException(`Menu item ${itemId} not found`);
    await this.db.delete(menuItems).where(eq(menuItems.itemId, itemId));
    this.revalidation.trigger(REVALIDATE_TAGS.siteConfig);
    return { deleted: true, itemId };
  }

  async reorderMenuItems(order: string[]) {
    if (order.length === 0) return { reordered: 0 };

    const rows = await this.db
      .select({ itemId: menuItems.itemId, menuId: menuItems.menuId })
      .from(menuItems)
      .where(inArray(menuItems.itemId, order));

    if (rows.length !== order.length) {
      const found = new Set(rows.map((r) => r.itemId));
      const missing = order.filter((id) => !found.has(id));
      throw new BadRequestException(`Unknown menu item ids: ${missing.join(', ')}`);
    }

    const menuIds = new Set(rows.map((r) => r.menuId));
    if (menuIds.size > 1) {
      throw new BadRequestException('All items in a reorder must belong to the same menu');
    }

    await this.db.transaction(async (tx) => {
      for (let i = 0; i < order.length; i++) {
        await tx
          .update(menuItems)
          .set({ displayOrder: i, updatedAt: new Date() })
          .where(eq(menuItems.itemId, order[i]));
      }
    });

    this.revalidation.trigger(REVALIDATE_TAGS.siteConfig);
    return { reordered: order.length };
  }
}
