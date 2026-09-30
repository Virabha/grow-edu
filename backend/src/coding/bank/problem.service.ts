import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, eq, inArray } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { parseContent } from "../../assessment/bank/content";
import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  codingEditorials,
  codingFrontendAssertions,
  codingProblemLanguages,
  codingProblems,
  codingTestCases,
} from "../../database/schema";
import { EXECUTION_SETTINGS_GROUP } from "../../settings/settings.definitions";
import { SettingsService } from "../../settings/settings.service";
import {
  contentBlocksToRichDocument,
  isAuthoredRichDocument,
  richDocumentToSimpleBlocks,
} from "../../common/rich-document/from-content-blocks";
import {
  EMPTY_RICH_DOCUMENT,
  type RichDocument,
} from "../../common/rich-document/rich-document";
import type { ContentBlock } from "../../database/schema";
import {
  CreateProblemDto,
  UpdateProblemDto,
  UpsertLanguageDto,
  UpsertTestCaseDto,
  UpsertAssertionDto,
  UpsertEditorialDto,
} from "./dto/problem.dto";
import {
  isLegacySignatureStarter,
  learnerStarterFor,
  starterTemplateFor,
} from "./starter-templates";

type ProblemRow = typeof codingProblems.$inferSelect;
type Viewer = { isAdmin: boolean; userId: string };

@Injectable()
export class ProblemService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly settings: SettingsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(
    dto: CreateProblemDto,
    createdBy: string,
    statement: unknown,
    constraintsText: unknown,
  ) {
    const now = this.clock.now();
    const authoredStatement = this.authored(statement, "statement");
    const authoredConstraints = this.authored(constraintsText, "constraints", {
      allowEmpty: true,
    });
    const [created] = await this.db
      .insert(codingProblems)
      .values({
        kind: dto.kind ?? "ALGORITHMIC",
        title: dto.title,
        slug: dto.slug,
        statement: authoredStatement.blocks,
        statementRich: authoredStatement.rich,
        constraintsText: authoredConstraints.blocks,
        constraintsRich: authoredConstraints.rich,
        topicId: dto.topicId ?? null,
        difficulty: dto.difficulty ?? 1,
        createdBy,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return created;
  }

  async update(
    problemId: string,
    dto: UpdateProblemDto,
    statement: unknown,
    constraintsText: unknown,
    viewer: Viewer,
  ) {
    const existing = await this.require(problemId);
    this.assertOwner(existing, viewer);
    const now = this.clock.now();
    const authoredStatement =
      statement === undefined ? null : this.authored(statement, "statement");
    const authoredConstraints =
      constraintsText === undefined
        ? null
        : this.authored(constraintsText, "constraints", { allowEmpty: true });
    const [updated] = await this.db
      .update(codingProblems)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.topicId !== undefined && { topicId: dto.topicId }),
        ...(dto.difficulty !== undefined && { difficulty: dto.difficulty }),
        ...(authoredStatement && {
          statement: authoredStatement.blocks,
          statementRich: authoredStatement.rich,
        }),
        ...(authoredConstraints && {
          constraintsText: authoredConstraints.blocks,
          constraintsRich: authoredConstraints.rich,
        }),
        ...this.reopenGate(existing),
        updatedAt: now,
      })
      .where(eq(codingProblems.problemId, problemId))
      .returning();
    return updated;
  }

  async list(viewer: Viewer, isStaff: boolean) {
    const scope = viewer.isAdmin
      ? eq(codingProblems.isDeleted, false)
      : isStaff
        ? and(
            eq(codingProblems.isDeleted, false),
            eq(codingProblems.createdBy, viewer.userId),
          )
        : and(
            eq(codingProblems.isDeleted, false),
            eq(codingProblems.status, "PUBLISHED"),
          );
    const rows = await this.db
      .select()
      .from(codingProblems)
      .where(scope)
      .orderBy(asc(codingProblems.difficulty), asc(codingProblems.title));
    return rows.map((row) => this.summarise(row));
  }

  async read(problemId: string, viewer: Viewer, isStaff: boolean) {
    const problem = await this.require(problemId);
    if (!viewer.isAdmin) {
      if (isStaff) {
        if (problem.createdBy !== viewer.userId) {
          throw new NotFoundException("No such problem");
        }
      } else if (problem.status !== "PUBLISHED") {
        throw new NotFoundException("No such problem");
      }
    }

    const [languages, cases, assertions, editorial] = await Promise.all([
      this.db
        .select()
        .from(codingProblemLanguages)
        .where(eq(codingProblemLanguages.problemId, problemId))
        .orderBy(asc(codingProblemLanguages.language)),
      this.db
        .select()
        .from(codingTestCases)
        .where(eq(codingTestCases.problemId, problemId))
        .orderBy(asc(codingTestCases.ordinal)),
      this.db
        .select()
        .from(codingFrontendAssertions)
        .where(eq(codingFrontendAssertions.problemId, problemId))
        .orderBy(asc(codingFrontendAssertions.ordinal)),
      isStaff ? this.editorialFor(problemId) : Promise.resolve(null),
    ]);

    return {
      ...this.summarise(problem),
      statement: problem.statement,
      statementRich:
        problem.statementRich ?? contentBlocksToRichDocument(problem.statement),
      constraints: problem.constraintsText,
      constraintsRich:
        problem.constraintsRich ??
        contentBlocksToRichDocument(problem.constraintsText),
      languages: languages.map((language) => ({
        language: language.language,
        starterCode: isStaff
          ? language.starterCode
          : learnerStarterFor(language.language, language.starterCode),
        timeLimitMs: language.timeLimitMs,
        memoryLimitMb: language.memoryLimitMb,
        ...(isStaff ? { referenceSolution: language.referenceSolution } : {}),
      })),
      cases: cases
        .filter((testCase) => isStaff || testCase.visibility === "VISIBLE")
        .map((testCase) =>
          isStaff
            ? testCase
            : {
                ordinal: testCase.ordinal,
                input: testCase.input,
                expectedOutput: testCase.expectedOutput,
                explanation: testCase.explanation,
              },
        ),
      hiddenCaseCount: cases.filter((c) => c.visibility === "HIDDEN").length,
      assertions: assertions
        .filter((a) => isStaff || a.visibility === "VISIBLE")
        .map((a) =>
          isStaff ? a : { ordinal: a.ordinal, description: a.description },
        ),
      editorial: editorial
        ? {
            modelSolution: editorial.modelSolution,
            modelSolutionLanguage: editorial.modelSolutionLanguage,
            timeComplexity: editorial.timeComplexity,
            spaceComplexity: editorial.spaceComplexity,
            body: editorial.body,
            bodyRich:
              editorial.bodyRich ?? contentBlocksToRichDocument(editorial.body),
          }
        : null,
    };
  }

  async upsertLanguage(
    problemId: string,
    dto: UpsertLanguageDto,
    viewer: Viewer,
  ) {
    const existing = await this.require(problemId);
    this.assertOwner(existing, viewer);
    await this.assertLanguageSupported(dto.language);
    if (
      dto.starterCode !== undefined &&
      isLegacySignatureStarter(dto.starterCode)
    )
      throw new BadRequestException(
        "Starter code must read the test input from stdin and write the answer to stdout. A bare solve() signature is never called by the judge.",
      );

    const defaults = await this.executionDefaults();
    const now = this.clock.now();

    const [saved] = await this.db
      .insert(codingProblemLanguages)
      .values({
        problemId,
        language: dto.language,
        starterCode: dto.starterCode ?? "",
        referenceSolution: dto.referenceSolution ?? null,
        timeLimitMs: dto.timeLimitMs ?? defaults.timeLimitMs,
        memoryLimitMb: dto.memoryLimitMb ?? defaults.memoryLimitMb,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          codingProblemLanguages.problemId,
          codingProblemLanguages.language,
        ],
        set: {
          ...(dto.starterCode !== undefined && {
            starterCode: dto.starterCode,
          }),
          ...(dto.referenceSolution !== undefined && {
            referenceSolution: dto.referenceSolution,
          }),
          ...(dto.timeLimitMs !== undefined && {
            timeLimitMs: dto.timeLimitMs,
          }),
          ...(dto.memoryLimitMb !== undefined && {
            memoryLimitMb: dto.memoryLimitMb,
          }),
          updatedAt: now,
        },
      })
      .returning();

    await this.reopenGateFor(existing);
    return saved;
  }

  async upsertCase(problemId: string, dto: UpsertTestCaseDto, viewer: Viewer) {
    const existing = await this.require(problemId);
    this.assertOwner(existing, viewer);
    if (existing.kind !== "ALGORITHMIC") {
      throw new BadRequestException(
        "Only an algorithmic problem carries input and output test cases",
      );
    }
    const now = this.clock.now();
    const [saved] = await this.db
      .insert(codingTestCases)
      .values({
        problemId,
        ordinal: dto.ordinal,
        visibility: dto.visibility,
        input: dto.input,
        expectedOutput: dto.expectedOutput,
        explanation: dto.explanation ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [codingTestCases.problemId, codingTestCases.ordinal],
        set: {
          visibility: dto.visibility,
          input: dto.input,
          expectedOutput: dto.expectedOutput,
          explanation: dto.explanation ?? null,
          updatedAt: now,
        },
      })
      .returning();

    await this.reopenGateFor(existing);
    return saved;
  }

  async upsertAssertion(
    problemId: string,
    dto: UpsertAssertionDto,
    viewer: Viewer,
  ) {
    const existing = await this.require(problemId);
    this.assertOwner(existing, viewer);
    if (existing.kind !== "FRONTEND") {
      throw new BadRequestException(
        "Only a front-end problem carries assertions",
      );
    }
    const now = this.clock.now();
    const [saved] = await this.db
      .insert(codingFrontendAssertions)
      .values({
        problemId,
        ordinal: dto.ordinal,
        visibility: dto.visibility,
        description: dto.description,
        script: dto.script,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          codingFrontendAssertions.problemId,
          codingFrontendAssertions.ordinal,
        ],
        set: {
          visibility: dto.visibility,
          description: dto.description,
          script: dto.script,
          updatedAt: now,
        },
      })
      .returning();
    return saved;
  }

  async upsertEditorial(
    problemId: string,
    dto: UpsertEditorialDto,
    body: unknown,
    viewer: Viewer,
  ) {
    const existing = await this.require(problemId);
    this.assertOwner(existing, viewer);
    const now = this.clock.now();
    const { blocks: parsedBody, rich: bodyRich } = this.authored(
      body,
      "editorial",
    );
    const [saved] = await this.db
      .insert(codingEditorials)
      .values({
        problemId,
        body: parsedBody,
        bodyRich,
        modelSolution: dto.modelSolution,
        modelSolutionLanguage: dto.modelSolutionLanguage,
        timeComplexity: dto.timeComplexity,
        spaceComplexity: dto.spaceComplexity,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: codingEditorials.problemId,
        set: {
          body: parsedBody,
          bodyRich,
          modelSolution: dto.modelSolution,
          modelSolutionLanguage: dto.modelSolutionLanguage,
          timeComplexity: dto.timeComplexity,
          spaceComplexity: dto.spaceComplexity,
          updatedAt: now,
        },
      })
      .returning();
    return saved;
  }

  async casesFor(problemId: string, visibility: "VISIBLE" | "HIDDEN" | "ALL") {
    const conditions = [eq(codingTestCases.problemId, problemId)];
    if (visibility !== "ALL") {
      conditions.push(eq(codingTestCases.visibility, visibility));
    }
    return this.db
      .select()
      .from(codingTestCases)
      .where(and(...conditions))
      .orderBy(asc(codingTestCases.ordinal));
  }

  async languageFor(problemId: string, language: string) {
    const [row] = await this.db
      .select()
      .from(codingProblemLanguages)
      .where(
        and(
          eq(codingProblemLanguages.problemId, problemId),
          eq(codingProblemLanguages.language, language),
        ),
      );
    if (!row) {
      throw new BadRequestException(
        "That problem does not support that language",
      );
    }
    return row;
  }

  async requireOwned(problemId: string, viewer: Viewer): Promise<ProblemRow> {
    const problem = await this.require(problemId);
    this.assertOwner(problem, viewer);
    return problem;
  }

  async require(problemId: string): Promise<ProblemRow> {
    const [problem] = await this.db
      .select()
      .from(codingProblems)
      .where(
        and(
          eq(codingProblems.problemId, problemId),
          eq(codingProblems.isDeleted, false),
        ),
      );
    if (!problem) throw new NotFoundException("No such problem");
    return problem;
  }

  async requirePublished(problemId: string): Promise<ProblemRow> {
    const problem = await this.require(problemId);
    if (problem.status !== "PUBLISHED") {
      throw new NotFoundException("No such problem");
    }
    return problem;
  }

  async assertLanguageSupported(language: string): Promise<void> {
    const supported = await this.supportedLanguages();
    if (!supported.some((entry) => entry.key === language)) {
      throw new BadRequestException("That language is not supported");
    }
  }

  async supportedLanguages(): Promise<
    { key: string; label: string; starterTemplate: string }[]
  > {
    const group = await this.settings.getGroup(EXECUTION_SETTINGS_GROUP);
    const configured = group.values.supportedLanguages;
    if (typeof configured !== "string") return [];
    return configured
      .split("\n")
      .map((line) => line.split("|").map((part) => part.trim()))
      .filter((parts) => parts[0])
      .map((parts) => ({
        key: parts[0],
        label: parts[1] ?? parts[0],
        starterTemplate: starterTemplateFor(parts[0]),
      }));
  }

  async executionDefaults(): Promise<{
    timeLimitMs: number;
    memoryLimitMb: number;
  }> {
    const group = await this.settings.getGroup(EXECUTION_SETTINGS_GROUP);
    const time = Number(group.values.defaultTimeLimitMs);
    const memory = Number(group.values.defaultMemoryLimitMb);
    return {
      timeLimitMs: Number.isFinite(time) && time > 0 ? time : 2000,
      memoryLimitMb: Number.isFinite(memory) && memory > 0 ? memory : 256,
    };
  }

  async markValidated(problemId: string, validated: boolean): Promise<void> {
    const now = this.clock.now();
    await this.db
      .update(codingProblems)
      .set({
        status: validated ? "VALIDATED" : "DRAFT",
        validatedAt: validated ? now : null,
        updatedAt: now,
      })
      .where(eq(codingProblems.problemId, problemId));
  }

  async publish(problemId: string, viewer: Viewer) {
    const problem = await this.require(problemId);
    this.assertOwner(problem, viewer);
    if (problem.status === "PUBLISHED") return problem;

    if (problem.kind === "FRONTEND") {
      const assertions = await this.db
        .select({ assertionId: codingFrontendAssertions.assertionId })
        .from(codingFrontendAssertions)
        .where(eq(codingFrontendAssertions.problemId, problemId));
      if (assertions.length === 0) {
        throw new ConflictException(
          "A front-end problem must carry at least one assertion",
        );
      }
    } else if (problem.validatedAt === null || problem.status !== "VALIDATED") {
      throw new ConflictException(
        "Validate the problem against its reference solution before publishing",
      );
    }
    const editorial = await this.db
      .select({ editorialId: codingEditorials.editorialId })
      .from(codingEditorials)
      .where(eq(codingEditorials.problemId, problemId));
    if (editorial.length === 0) {
      throw new ConflictException(
        "A published problem must carry an editorial",
      );
    }
    const now = this.clock.now();
    const [published] = await this.db
      .update(codingProblems)
      .set({ status: "PUBLISHED", publishedAt: now, updatedAt: now })
      .where(eq(codingProblems.problemId, problemId))
      .returning();
    return published;
  }

  async editorialFor(problemId: string) {
    const [editorial] = await this.db
      .select()
      .from(codingEditorials)
      .where(eq(codingEditorials.problemId, problemId));
    return editorial ?? null;
  }

  async problemsByIds(problemIds: string[]) {
    if (problemIds.length === 0) return [];
    return this.db
      .select()
      .from(codingProblems)
      .where(inArray(codingProblems.problemId, problemIds));
  }

  private assertOwner(problem: ProblemRow, viewer: Viewer): void {
    if (viewer.isAdmin) return;
    if (problem.createdBy !== viewer.userId)
      throw new ForbiddenException(
        "You do not have permission to modify this problem",
      );
  }

  private authored(
    raw: unknown,
    where: string,
    { allowEmpty = false } = {},
  ): { blocks: ContentBlock[]; rich: RichDocument } {
    if (!isAuthoredRichDocument(raw)) {
      const blocks = parseContent(raw, where, { allowEmpty });
      return { blocks, rich: contentBlocksToRichDocument(blocks) };
    }

    const blocks = richDocumentToSimpleBlocks(raw);
    if (blocks.length === 0 && !allowEmpty) {
      throw new BadRequestException(`${where}: content cannot be empty`);
    }
    return {
      blocks,
      rich: blocks.length === 0 ? EMPTY_RICH_DOCUMENT : [...raw],
    };
  }

  private reopenGate(problem: ProblemRow) {
    if (problem.status === "DRAFT") return {};
    return { status: "DRAFT" as const, validatedAt: null, publishedAt: null };
  }

  private async reopenGateFor(problem: ProblemRow): Promise<void> {
    if (problem.status === "DRAFT") return;
    await this.db
      .update(codingProblems)
      .set({
        status: "DRAFT",
        validatedAt: null,
        publishedAt: null,
        updatedAt: this.clock.now(),
      })
      .where(eq(codingProblems.problemId, problem.problemId));
  }

  private summarise(problem: ProblemRow) {
    return {
      problemId: problem.problemId,
      kind: problem.kind,
      title: problem.title,
      slug: problem.slug,
      topicId: problem.topicId,
      difficulty: problem.difficulty,
      status: problem.status,
      publishedAt: problem.publishedAt,
      createdBy: problem.createdBy,
    };
  }
}
