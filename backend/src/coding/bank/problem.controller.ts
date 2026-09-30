import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { Authenticated } from "../../auth/decorators/authenticated.decorator";
import { CurrentUser } from "../../auth/decorators/current-user.decorator";
import { Roles, UserRole } from "../../auth/decorators/roles.decorator";
import { isStaffRole } from "../../auth/staff";
import {
  CreateProblemDto,
  UpdateProblemDto,
  UpsertAssertionDto,
  UpsertEditorialDto,
  UpsertLanguageDto,
  UpsertTestCaseDto,
} from "./dto/problem.dto";
import { ProblemService } from "./problem.service";
import { ValidationService } from "./validation.service";

interface AuthedUser {
  userId: string;
  role: string;
}

function viewerFrom(user: AuthedUser) {
  return { isAdmin: user.role === UserRole.PLATFORM_ADMIN, userId: user.userId };
}

@ApiTags("coding")
@ApiBearerAuth()
@Controller("coding/problems")
export class ProblemController {
  constructor(
    private readonly problems: ProblemService,
    private readonly validation: ValidationService,
  ) {}

  @Authenticated()
  @ApiOperation({ summary: "List coding problems" })
  @Get()
  list(@CurrentUser() user: AuthedUser) {
    return this.problems.list(viewerFrom(user), isStaffRole(user.role));
  }

  @Authenticated()
  @ApiOperation({ summary: "The languages the platform supports" })
  @Get("languages")
  languages() {
    return this.problems.supportedLanguages();
  }

  @Authenticated()
  @ApiOperation({ summary: "Read a coding problem" })
  @Get(":problemId")
  read(@Param("problemId") problemId: string, @CurrentUser() user: AuthedUser) {
    const isStaff =
      user.role === UserRole.PLATFORM_ADMIN || user.role === UserRole.INSTRUCTOR;
    return this.problems.read(problemId, viewerFrom(user), isStaff);
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Author a coding problem" })
  @Post()
  create(
    @Body() dto: CreateProblemDto,
    @Body("statement") statement: unknown,
    @Body("constraints") constraints: unknown,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.problems.create(dto, user.userId, statement, constraints ?? []);
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Update a coding problem" })
  @Put(":problemId")
  update(
    @Param("problemId") problemId: string,
    @Body() dto: UpdateProblemDto,
    @Body("statement") statement: unknown,
    @Body("constraints") constraints: unknown,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.problems.update(problemId, dto, statement, constraints, viewerFrom(user));
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Configure a problem for a language" })
  @Put(":problemId/languages")
  upsertLanguage(
    @Param("problemId") problemId: string,
    @Body() dto: UpsertLanguageDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.problems.upsertLanguage(problemId, dto, viewerFrom(user));
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Add or replace a test case" })
  @Put(":problemId/cases")
  upsertCase(
    @Param("problemId") problemId: string,
    @Body() dto: UpsertTestCaseDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.problems.upsertCase(problemId, dto, viewerFrom(user));
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Add or replace a front-end assertion" })
  @Put(":problemId/assertions")
  upsertAssertion(
    @Param("problemId") problemId: string,
    @Body() dto: UpsertAssertionDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.problems.upsertAssertion(problemId, dto, viewerFrom(user));
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Write the editorial" })
  @Put(":problemId/editorial")
  upsertEditorial(
    @Param("problemId") problemId: string,
    @Body() dto: UpsertEditorialDto,
    @Body("body") body: unknown,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.problems.upsertEditorial(problemId, dto, body, viewerFrom(user));
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Validate the reference solution against every case" })
  @Post(":problemId/validate")
  async validate(
    @Param("problemId") problemId: string,
    @Query("language") language: string,
    @CurrentUser() user: AuthedUser,
  ) {
    await this.problems.requireOwned(problemId, viewerFrom(user));
    return this.validation.validate(problemId, language);
  }

  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: "Publish a validated problem" })
  @Post(":problemId/publish")
  publish(@Param("problemId") problemId: string, @CurrentUser() user: AuthedUser) {
    return this.problems.publish(problemId, viewerFrom(user));
  }
}
