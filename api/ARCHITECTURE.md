# Project Architecture Guide

A template-ready NestJS + GraphQL + Prisma backend architecture, designed for
modularity, type safety, and maintainability. This document explains the
structure, patterns, and rationale so you can replicate it in new projects.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Directory Structure](#2-directory-structure)
3. [Module Architecture](#3-module-architecture)
4. [Request Pipeline](#4-request-pipeline)
5. [Data Access Layer](#5-data-access-layer)
6. [Configuration Strategy](#6-configuration-strategy)
7. [Testing Strategy](#7-testing-strategy)
8. [Code Quality & Tooling](#8-code-quality--tooling)
9. [Build & Deploy](#9-build--deploy)
10. [New Project Setup Checklist](#10-new-project-setup-checklist)
11. [Key Design Decisions & Rationale](#11-key-design-decisions--rationale)

---

## 1. Overview

**Stack:**

| Layer | Choice |
|-------|--------|
| Runtime | Node.js (LTS) |
| Language | TypeScript (strict null checks) |
| Framework | NestJS |
| API | Apollo GraphQL (code-first) + optional REST controllers |
| Primary ORM | Prisma (Postgres) |
| Secondary ORM | TypeORM (external systems) |
| Cache | Redis (ioredis) |
| Auth | Passport JWT (cookie-based) |
| Validation | class-validator + class-transformer |
| Testing | Jest + jest-mock-extended |
| Linter/Formatter | Biome (single tool, replaces ESLint + Prettier) |
| Package Manager | Bun (install) + npm (production) |
| Builder | Nest CLI with tsc (type-check enabled) |

**Core philosophy:**

- **Feature modules** are self-contained: each owns its domain logic, GraphQL
  models, DTOs, mappers, loaders, and tests.
- **Mappers** isolate ORM entities from GraphQL models — no entity leaks.
- **Global guard pipeline** separates concerns: authenticate → validate status →
  check activity → authorize.
- **Request-scoped store** (`UserStore`) passes authenticated context between
  guards without digging into the request object.
- **Biome** replaces ESLint + Prettier with a single, faster tool.
- **tsc builder** with `typeCheck: true` catches type errors at build time.

---

## 2. Directory Structure

```
project-root/
├── .editorconfig          # Consistent editor settings (2 spaces, LF, UTF-8)
├── .env                   # Local env vars (gitignored)
├── .gitignore
├── biome.json             # Linter + formatter config (replaces ESLint/Prettier)
├── Dockerfile             # Multi-stage build (Bun builder → Node Alpine production)
├── nest-cli.json          # NestJS CLI config (tsc builder, typeCheck: true)
├── package.json           # Dependencies, scripts, Jest config (inline)
├── tsconfig.json          # Base TS config (nodenext module, decorators, strictNullChecks)
├── tsconfig.build.json    # Build-specific overrides
│
├── prisma/                # Prisma ORM
│   ├── schema.prisma      # Data model (models, enums, relations)
│   ├── migrations/        # Timestamped SQL migrations
│   └── seed.ts            # Database seed script
│
├── emails/                # Transactional email templates (React Email)
│   ├── components/        # Shared email components (EmailLayout, EmailButton, etc.)
│   ├── EmailVerification.tsx
│   └── EmailWelcome.tsx
│
├── test/                  # E2E tests
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
│
└── src/
    ├── main.ts                        # Bootstrap: pipes, filters, middleware, listen
    ├── app.module.ts                  # Root module: imports + global guards
    │
    ├── config/                        # Configuration layer
    │   ├── config.module.ts           # @Global() NestJS config module
    │   ├── config.service.ts          # Typed wrapper around @nestjs/config
    │   ├── config.type.ts             # TypeScript types for all config namespaces
    │   ├── env.validation.ts          # Env var validation (class-validator)
    │   ├── app.config.ts              # App config factory (registerAs)
    │   ├── database.config.ts         # DB config factory
    │   └── mail.config.ts             # Mail config factory
    │
    ├── common/                        # @Global() shared services
    │   ├── common.module.ts
    │   └── services/
    │       ├── hash.service.ts        # Argon2 hashing
    │       ├── mail.service.ts        # Nodemailer + React Email
    │       ├── uuid.service.ts        # UUID generation
    │       └── money.service.ts       # Decimal.js calculations
    │
    ├── infrastructure/                # Infrastructure layer
    │   ├── database/
    │   │   ├── database.module.ts     # Aggregates Prisma + TypeORM + Redis
    │   │   ├── prisma/
    │   │   │   ├── prisma.service.ts          # PrismaClient wrapper
    │   │   │   └── prisma-exception.filter.ts # Prisma error → HTTP exception
    │   │   ├── redis/
    │   │   │   └── redis.service.ts           # ioredis wrapper (get/set/del)
    │   │   └── typeorm/
    │   │       ├── entities/                  # TypeORM entities (external DBs)
    │   │       └── typeorm-exception.filter.ts
    │   └── graphql/
    │       └── graphql.module.ts      # Apollo code-first setup
    │
    ├── modules/                       # Feature modules (domain-driven)
    │   └── <feature-name>/
    │       ├── <feature>.module.ts    # Module definition
    │       ├── services/              # Business logic
    │       │   ├── <feature>.service.ts
    │       │   └── <feature>.service.spec.ts
    │       ├── resolvers/             # GraphQL resolvers (opt-in)
    │       │   ├── <feature>.resolver.ts
    │       │   └── <feature>.resolver.spec.ts
    │       ├── controllers/           # REST controllers (opt-in)
    │       │   ├── <feature>.controller.ts
    │       │   └── <feature>.controller.spec.ts
    │       ├── mappers/               # DB entity → GraphQL model conversion
    │       │   └── <feature>.mapper.ts
    │       ├── loaders/               # DataLoader for N+1 prevention
    │       │   └── <feature>.loader.ts
    │       ├── models/                # GraphQL @ObjectType definitions
    │       │   └── <feature>.model.ts
    │       ├── dto/
    │       │   ├── args/              # GraphQL @ArgsType
    │       │   ├── inputs/            # GraphQL @InputType
    │       │   └── ...dto.ts          # REST DTOs (class-validator)
    │       ├── responses/             # Swagger @ApiProperty response types
    │       └── __mocks__/             # Module-specific mocks
    │
    └── shared/                        # Cross-cutting code (pure TS, no NestJS)
        ├── consts/
        │   └── pagination.const.ts    # DEFAULT_LIMIT, DEFAULT_OFFSET
        ├── dto/
        │   └── args/
        │       └── pagination.args.ts # Reusable GraphQL pagination args
        ├── enums/
        │   ├── error-code.enum.ts     # All application error codes
        │   ├── permission.enum.ts     # RBAC permission keys
        │   └── sort-order.enum.ts     # ASC / DESC
        ├── models/                    # Shared GraphQL models
        ├── responses/                 # Shared Swagger response DTOs
        │   ├── error.response.ts
        │   └── validation-error.response.ts
        ├── types/                     # Shared utility types
        │   └── database.type.ts
        └── utils/
            ├── get-request.util.ts       # Extract req from HTTP/GraphQL context
            ├── is-public.util.ts         # Check @Public() decorator
            ├── field-depth.util.ts       # Prevent deep nested queries
            └── catch-database-error.util.ts  # Centralized DB error handler
```

### Directory Responsibilities

| Directory | Purpose | NestJS `@Global()`? |
|-----------|---------|---------------------|
| `config/` | Typed env config with validation | Yes |
| `common/` | Shared services (hash, mail, uuid, money) | Yes |
| `infrastructure/` | DB connections, GraphQL setup, ORM wrappers | No |
| `modules/` | Feature modules — each owns its domain | No |
| `shared/` | Pure TS utilities, enums, types, consts, DTOs | N/A (not NestJS modules) |

---

## 3. Module Architecture

### 3.1 Feature Module Anatomy

Every feature module follows the same structure:

```
modules/<feature>/
├── <feature>.module.ts      # NestJS @Module({})
├── services/                # Business logic, injects PrismaService
├── resolvers/               # GraphQL query/mutation/field resolvers
├── controllers/             # REST endpoints (only when REST is needed)
├── mappers/                 # DB entity → GraphQL model conversion
├── loaders/                 # DataLoader for batching
├── models/                  # @ObjectType GraphQL models
├── dto/
│   ├── args/                # @ArgsType for GraphQL queries
│   └── inputs/              # @InputType for GraphQL mutations
├── responses/               # Swagger response DTOs
└── __mocks__/               # Test mocks
```

**Module definition** — imports only what it needs, exports what others need:

```typescript
// modules/roles/roles.module.ts
import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/infrastructure/database/database.module';
import { RoleMapper } from './mappers';
import { RolesResolver } from './resolvers';
import { RolesService } from './services';

@Module({
  imports: [DatabaseModule],
  providers: [RolesService, RolesResolver, RoleMapper],
  exports: [RolesService, RoleMapper],
})
export class RolesModule {}
```

### 3.2 The Resolver → Mapper → Service Pattern

Each layer has a single responsibility:

```
[Resolver] → delegates to service, maps result via mapper
[Mapper]   → transforms Prisma entity → GraphQL model
[Service]  → business logic, Prisma queries, validation
```

**Resolver** — thin layer, just delegates:

```typescript
// modules/roles/resolvers/roles.resolver.ts
import { ParseIntPipe } from '@nestjs/common';
import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';
import { AuthContext, RequirePermissions } from 'src/modules/auth/decorators';
import { Permission } from 'src/shared/enums';
import { RoleArgs } from '../dto/args';
import { RoleMapper } from '../mappers';
import { RoleModel } from '../models';
import { RolesService } from '../services';

@Resolver(() => RoleModel)
@AuthContext('employee')
export class RolesResolver {
  constructor(
    private readonly roleMapper: RoleMapper,
    private readonly rolesService: RolesService,
  ) {}

  @Query(() => [RoleModel], { name: 'roles' })
  @RequirePermissions(Permission.ROLES_READ)
  async findAll(@Args() roleArgs: RoleArgs): Promise<RoleModel[]> {
    const roles = await this.rolesService.findAll(roleArgs);
    return roles.map((role) => this.roleMapper.toModel(role));
  }

  @Query(() => RoleModel, { name: 'role' })
  @RequirePermissions(Permission.ROLES_READ)
  async findOne(
    @Args('id', { type: () => ID }, ParseIntPipe) id: number,
  ): Promise<RoleModel | null> {
    const role = await this.rolesService.findOne(id);
    return role ? this.roleMapper.toModel(role) : null;
  }

  @Query(() => Int, { name: 'totalRoles' })
  @RequirePermissions(Permission.ROLES_READ)
  total(@Args() totalRolesArgs: TotalRolesArgs): Promise<number> {
    return this.rolesService.total(totalRolesArgs);
  }
}
```

**Mapper** — explicit field mapping, no class-transformer magic:

```typescript
// modules/roles/mappers/role.mapper.ts
import { Injectable } from '@nestjs/common';
import type { Role } from 'src/generated/prisma/client';
import type { RoleModel } from '../models';

@Injectable()
export class RoleMapper {
  toModel(role: Role): RoleModel {
    const { id, name, description, isActive } = role;
    return { id, name, description, isActive };
  }
}
```

**Service** — business logic, always accepts optional transaction client:

```typescript
// modules/roles/services/roles.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Role, Prisma } from 'src/generated/prisma/client';
import { PrismaService } from 'src/infrastructure/database/prisma/prisma.service';
import { DEFAULT_LIMIT, DEFAULT_OFFSET } from 'src/shared/consts';
import { ErrorCode, SortOrder } from 'src/shared/enums';
import { RoleArgs, TotalRolesArgs } from '../dto/args';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  findOne(roleId: number, tx?: Prisma.TransactionClient): Promise<Role | null> {
    const prisma = tx ?? this.prisma;
    return prisma.role.findUnique({ where: { id: roleId } });
  }

  async ensureExists(roleId: number, tx?: Prisma.TransactionClient): Promise<void> {
    const prisma = tx ?? this.prisma;
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      select: { id: true },
    });
    if (!role) throw new NotFoundException(ErrorCode.ROLE_NOT_FOUND);
  }

  async findAll(roleArgs: RoleArgs): Promise<Role[]> {
    const { limit, offset, sortOrder, ...totalRolesArgs } = roleArgs;
    return this.prisma.role.findMany({
      skip: limit === -1 ? undefined : (offset ?? DEFAULT_OFFSET),
      take: limit === -1 ? undefined : (limit ?? DEFAULT_LIMIT),
      where: this.buildWhereClause(totalRolesArgs),
      orderBy: { name: sortOrder ?? SortOrder.asc },
    });
  }

  total(totalRolesArgs: TotalRolesArgs): Promise<number> {
    return this.prisma.role.count({
      where: this.buildWhereClause(totalRolesArgs),
    });
  }

  private buildWhereClause(args: TotalRolesArgs): Prisma.RoleWhereInput {
    const { search, includeDeleted } = args;
    return {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
      isActive: includeDeleted ? undefined : true,
    };
  }
}
```

### 3.3 GraphQL Model & DTO Definitions

**Model** (`@ObjectType`) — exposes data over GraphQL:

```typescript
// modules/roles/models/role.model.ts
import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType('Role')
export class RoleModel {
  @Field(() => ID)
  id: number;

  @Field(() => String)
  name: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => Boolean)
  isActive: boolean;
}
```

**Args** (`@ArgsType`) — query parameters:

```typescript
// modules/roles/dto/args/total-roles.args.ts
import { ArgsType, Field } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

@ArgsType()
export class TotalRolesArgs {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  search?: string | null;

  @Field(() => Boolean, { nullable: true, defaultValue: true })
  @IsOptional()
  @IsBoolean()
  includeDeleted?: boolean | null;
}
```

```typescript
// modules/roles/dto/args/role.args.ts
import { ArgsType, Field, IntersectionType } from '@nestjs/graphql';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationArgs } from 'src/shared/dto/args';
import { SortOrder } from 'src/shared/enums';
import { TotalRolesArgs } from './total-roles.args';

@ArgsType()
export class RoleArgs extends IntersectionType(TotalRolesArgs, PaginationArgs) {
  @Field(() => SortOrder, { nullable: true, defaultValue: SortOrder.asc })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder | null;
}
```

### 3.4 Shared DTOs

Reusable across modules via composition:

```typescript
// shared/dto/args/pagination.args.ts
import { ArgsType, Field, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, Min } from 'class-validator';

@ArgsType()
export class PaginationArgs {
  @Field(() => Int, { nullable: true, defaultValue: 12 })
  @IsOptional()
  @IsInt()
  @Min(-1)
  limit?: number | null;

  @Field(() => Int, { nullable: true, defaultValue: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number | null;
}
```

---

## 4. Request Pipeline

Every request flows through four global guards (registered in `AppModule`):

```
Incoming Request
       │
       ▼
┌─────────────────────────────┐
│  1. JwtAuthGuard            │
│     ├─ @Public()? → skip    │
│     ├─ Validate JWT cookie  │
│     ├─ Load user + employee │
│     └─ Populate UserStore   │
└─────────────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  2. UserStatusGuard         │
│     ├─ @Public()? → skip    │
│     ├─ @AllowedStatuses()?  │
│     └─ Check user.status    │
└─────────────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  3. EmployeeActiveGuard     │
│     ├─ @Public()? → skip    │
│     └─ Check employee active│
└─────────────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│  4. PermissionGuard         │
│     ├─ @Public()? → skip    │
│     ├─ Read @AuthContext()  │
│     ├─ Read @RequirePerms() │
│     └─ Validate context +   │
│        permissions          │
└─────────────────────────────┘
       │
       ▼
   [Resolver / Controller]
```

### 4.1 UserStore — Request-Scoped Context

A request-scoped provider that carries the authenticated user's data through
the pipeline. Populated by `JwtAuthGuard`, consumed by subsequent guards.

```typescript
// modules/auth/store/user/user.store.ts
import { Injectable, Scope } from '@nestjs/common';

export type EmployeeData = {
  isActive: boolean;
  permissions: Set<string>;
};

export type CustomerData = {
  id: number;
};

export type UserStoreData = {
  status: UserStatus;
  employee: EmployeeData | null;
  customer: CustomerData | null;
};

@Injectable({ scope: Scope.REQUEST })
export class UserStore {
  private status: UserStatus;
  private employee: EmployeeData | null;
  private customer: CustomerData | null;

  set user({ status, employee, customer }: UserStoreData) {
    this.status = status;
    this.employee = employee;
    this.customer = customer;
  }

  get user(): UserStoreData {
    return {
      status: this.status,
      employee: this.employee,
      customer: this.customer,
    };
  }
}
```

### 4.2 JwtAuthGuard

Authenticates via Passport JWT strategy (cookie extractor), then loads user
details and permissions into `UserStore`:

```typescript
// modules/auth/guards/jwt-auth/jwt-auth.guard.ts
@Injectable({ scope: Scope.REQUEST })
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    private readonly userStore: UserStore,
    private readonly usersService: UsersService,
    private readonly employeePermissionsAuthzService: EmployeePermissionsAuthzService,
  ) { super(); }

  async canActivate(ctx: ExecutionContext) {
    if (isPublic(this.reflector, ctx)) return true;

    const can = await super.canActivate(ctx);
    if (!can) return false;

    const request = this.getRequest(ctx);
    const { userId } = request.user as JwtPayload;

    const { status, employee, customer } = await this.usersService.findOne(userId);

    this.userStore.user = {
      status,
      customer,
      employee: employee ? {
        isActive: employee.isActive,
        permissions: new Set(
          (await this.employeePermissionsAuthzService
            .findPermissionsByEmployeeId(employee.id))!.map(({ key }) => key),
        ),
      } : null,
    };

    return true;
  }
}
```

### 4.3 PermissionGuard

Validates `@AuthContext()` (which principals can access) and
`@RequirePermissions()` (RBAC checks):

```typescript
// modules/authz/guards/permission.guard.ts
@Injectable({ scope: Scope.REQUEST })
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly userStore: UserStore,
  ) {}

  canActivate(context: ExecutionContext) {
    if (isPublic(this.reflector, context)) return true;

    const allowedContexts = this.reflector.getAllAndOverride<
      AuthContextType[] | undefined
    >(AUTH_CONTEXT_KEY, [context.getHandler(), context.getClass()]);

    const requiredPermissions = this.reflector.getAllAndOverride<
      Permission[] | undefined
    >(REQUIRED_PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    const user = this.userStore.user;

    if (!allowedContexts || allowedContexts.length === 0)
      throw new ForbiddenException(ErrorCode.AUTH_CONTEXT_MISSING);

    const userContexts: AuthContextType[] = [];
    if (user.customer) userContexts.push('customer');
    if (user.employee) userContexts.push('employee');
    if (!userContexts.length)
      throw new ForbiddenException(ErrorCode.AUTH_CONTEXT_MISSING);

    const isAllowed = allowedContexts.some((ctx) => userContexts.includes(ctx));
    if (!isAllowed) throw new ForbiddenException(ErrorCode.AUTH_PERMISSION_DENIED);

    if (requiredPermissions?.length) {
      if (!user.employee)
        throw new ForbiddenException(ErrorCode.AUTH_PERMISSION_DENIED);

      const hasPermissions = requiredPermissions.every((p) =>
        user.employee?.permissions.has(p),
      );
      if (!hasPermissions)
        throw new ForbiddenException(ErrorCode.AUTH_PERMISSION_DENIED);
    }

    return true;
  }
}
```

### 4.4 Decorators

Simple metadata setters consumed by the guards:

```typescript
// modules/auth/decorators/public.decorator.ts
export const PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(PUBLIC_KEY, true);
```

```typescript
// modules/auth/decorators/auth-context.decorator.ts
export const AUTH_CONTEXT_KEY = 'authContext';
export const AuthContext = (...contexts: AuthContextType[]) =>
  SetMetadata(AUTH_CONTEXT_KEY, contexts);
```

```typescript
// modules/auth/decorators/require-permissions.decorator.ts
export const REQUIRED_PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
```

---

## 5. Data Access Layer

### 5.1 Three Data Stores

| Store | Purpose | ORM | Connection |
|-------|---------|-----|------------|
| Postgres | Primary application data | Prisma | `PrismaService` (PrismaClient + PrismaPg adapter) |
| External DB | Legacy/external systems | TypeORM | `TypeOrmModule.forRootAsync()` |
| Redis | Caching, rate-limiting, sessions | ioredis | `@nestjs-modules/ioredis` |

All three are configured in `DatabaseModule` and consolidated into one
exportable module:

```typescript
// infrastructure/database/database.module.ts
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres', // or 'sap', 'mysql', etc.
        synchronize: false, // NEVER true in production
        autoLoadEntities: true,
        // ... host, port, username, password, database from config
      }),
    }),
    RedisModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'single',
        options: {
          host: configService.get('database.redis.host'),
          port: configService.get('database.redis.port'),
          // ... username, password from config
        },
      }),
    }),
  ],
  providers: [PrismaService, RedisService],
  exports: [PrismaService, RedisService],
})
export class DatabaseModule {}
```

### 5.2 PrismaService

Extends `PrismaClient` with lifecycle hooks:

```typescript
// infrastructure/database/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(protected readonly configService: ConfigService) {
    const { host, port, username, password, database } =
      configService.get('database.postgres');

    const adapter = new PrismaPg({ host, port, user: username, password, database });
    super({ adapter });
  }

  async onModuleInit() { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
}
```

### 5.3 Exception Filters

Each ORM gets its own exception filter. A shared error handler maps
database errors to HTTP exceptions:

```typescript
// shared/types/database.type.ts
export type DatabaseError = {
  error: ErrorCode;
  exception: new (message: string) => HttpException;
};

export type ErrorHandler<T extends string> = Record<T, DatabaseError>;
```

```typescript
// shared/utils/catch-database-error.util.ts
export const catchDatabaseError = (databaseError: DatabaseError): never => {
  const error = databaseError ?? {
    error: ErrorCode.DATABASE_ERROR,
    exception: InternalServerErrorException,
  };
  throw new error.exception(error.error);
};
```

```typescript
// infrastructure/database/prisma/prisma-exception.filter.ts
type PrismaErrorCode = 'P2002' | 'P2025' | 'P2003';

const handlers: ErrorHandler<PrismaErrorCode> = {
  P2002: { error: ErrorCode.DATABASE_UNIQUE_CONSTRAINT, exception: ConflictException },
  P2025: { error: ErrorCode.DATABASE_RECORD_NOT_FOUND, exception: NotFoundException },
  P2003: { error: ErrorCode.DATABASE_FOREIGN_KEY_CONSTRAINT, exception: ConflictException },
};

@Catch(PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: PrismaClientKnownRequestError) {
    catchDatabaseError(handlers[exception.code as PrismaErrorCode]);
  }
}
```

### 5.4 GraphQL Setup

Code-first approach with Apollo, depth limiting, and introspection off in production:

```typescript
// infrastructure/graphql/graphql.module.ts
@Module({
  imports: [
    NestGraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        playground: false,
        introspection: configService.get('app.nodeEnv') === 'development',
        autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
        validationRules: [
          createDepthLimitRule({
            maxDepth: 10,
            message: () => ErrorCode.GRAPHQL_QUERY_TOO_DEEP,
          }),
        ],
      }),
    }),
  ],
})
export class GraphQLModule {}
```

---

## 6. Configuration Strategy

### 6.1 Validation-First

Environment variables are validated at startup via `class-validator`. If any
variable is missing or invalid, the application **fails to start**:

```typescript
// config/env.validation.ts
class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment;

  @IsInt()
  @Min(0)
  @Max(65535)
  PORT: number;

  @IsString()
  JWT_ACCESS_SECRET: string;

  // ... more variables with validators
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) throw new Error(errors.toString());
  return validatedConfig;
}
```

### 6.2 Typed Config Access

Config is registered as namespaces with `registerAs` and accessed through
a typed wrapper:

```typescript
// config/app.config.ts
export default registerAs('app', (): AppConfig => ({
  port: +process.env.PORT!,
  nodeEnv: process.env.NODE_ENV as Environment,
  authPepper: process.env.AUTH_PEPPER!,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET!,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET!,
  jwtAccessExpiresIn: +process.env.JWT_ACCESS_EXPIRES_IN!,
  jwtRefreshExpiresIn: +process.env.JWT_REFRESH_EXPIRES_IN!,
}));
```

```typescript
// config/config.type.ts
export type AppConfig = {
  port: number;
  nodeEnv: Environment;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessExpiresIn: number;
  jwtRefreshExpiresIn: number;
};

export type AllConfig = {
  app: AppConfig;
  mail: MailConfig;
  database: DatabaseConfig;
};
```

```typescript
// config/config.service.ts
@Injectable()
export class ConfigService {
  constructor(private readonly configService: NestConfigService<AllConfig>) {}

  get<P extends Path<AllConfig>>(key: P): PathValue<AllConfig, P> {
    return this.configService.get(key, { infer: true })!;
  }
}
```

### 6.3 ConfigModule

```typescript
// config/config.module.ts
@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      validate,
      load: [appConfig, mailConfig, databaseConfig],
    }),
  ],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
```

---

## 7. Testing Strategy

### 7.1 Unit Tests

- Tests live **next to the source file** as `*.spec.ts`.
- Jest config is **inline in `package.json`** (no separate Jest config file for
  unit tests).
- Services: use `DeepMockProxy` from `jest-mock-extended` for `PrismaService`.
- Resolvers: create plain mock objects for service and mapper dependencies.

**Service test example:**

```typescript
// modules/roles/services/roles.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { PrismaService } from 'src/infrastructure/database/prisma/prisma.service';
import { RolesService } from './roles.service';

describe('RolesService', () => {
  let service: RolesService;
  let prisma: DeepMockProxy<PrismaService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: PrismaService, useValue: mockDeep<PrismaService>() },
      ],
    }).compile();

    service = module.get(RolesService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => { jest.clearAllMocks(); });

  describe('findOne', () => {
    it('should return a role by id', async () => {
      prisma.role.findUnique.mockResolvedValue(mockRole as never);
      const result = await service.findOne(1);
      expect(result).toEqual(mockRole);
      expect(prisma.role.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
```

**Resolver test example:**

```typescript
// modules/roles/resolvers/roles.resolver.spec.ts
describe('RolesResolver', () => {
  let resolver: RolesResolver;
  let rolesService: { findAll: jest.Mock; findOne: jest.Mock; total: jest.Mock };
  let roleMapper: { toModel: jest.Mock };

  beforeEach(async () => {
    rolesService = { findAll: jest.fn(), findOne: jest.fn(), total: jest.fn() };
    roleMapper = { toModel: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        RolesResolver,
        { provide: RolesService, useValue: rolesService },
        { provide: RoleMapper, useValue: roleMapper },
      ],
    }).compile();

    resolver = module.get(RolesResolver);
  });

  describe('findAll', () => {
    it('should delegate to service and map each role', async () => {
      rolesService.findAll.mockResolvedValue([/* ... */]);
      roleMapper.toModel.mockReturnValue(/* ... */);
      const result = await resolver.findAll({});
      expect(result).toEqual([/* ... */]);
      expect(rolesService.findAll).toHaveBeenCalledWith({});
    });
  });
});
```

### 7.2 E2E Tests

- Located in `test/` folder.
- Separate Jest config (`test/jest-e2e.json`).

### 7.3 Test Patterns

| Pattern | When to use |
|---------|-------------|
| `mockDeep<PrismaService>()` | Service tests (full mock of PrismaClient) |
| Plain `jest.fn()` mocks | Resolver/controller tests (only mock what's used) |
| Manual `__mocks__/` | Module-specific mocks (e.g., React Email components) |

### 7.4 Jest Config (inline)

```json
{
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": { "^.+\\.(t|j)s$": "ts-jest" },
    "collectCoverageFrom": ["**/*.(t|j)s"],
    "coverageDirectory": "../coverage",
    "testEnvironment": "node",
    "moduleNameMapper": {
      "src/(.*)$": "<rootDir>/$1"
    }
  }
}
```

---

## 8. Code Quality & Tooling

### 8.1 Biome (replaces ESLint + Prettier)

A single tool for both linting and formatting. Benefits: faster, simpler
config, no plugin conflicts.

```json
// biome.json
{
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineEnding": "lf",
    "lineWidth": 80
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": false,
      "correctness": {
        "noUnusedVariables": "error",
        "noUnusedPrivateClassMembers": "error",
        "noUndeclaredVariables": "error"
      },
      "style": {
        "noCommonJs": "error",
        "noNamespace": "error"
      },
      "suspicious": {
        "noExplicitAny": "error",
        "useAwait": "error"
      }
    },
    "includes": ["src/**/*.ts", "test/**/*.ts"]
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "trailingCommas": "all",
      "semicolons": "always"
    }
  }
}
```

### 8.2 EditorConfig

Consistent across all editors:

```ini
# .editorconfig
root = true

[*]
indent_size = 2
charset = utf-8
end_of_line = lf
indent_style = space
insert_final_newline = true
trim_trailing_whitespace = true
```

### 8.3 TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "target": "ES2023",
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "strictNullChecks": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "skipLibCheck": true,
    "noImplicitAny": false,
    "declaration": true,
    "sourceMap": true
  }
}
```

### 8.4 NestJS CLI

```json
// nest-cli.json
{
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "builder": "tsc",
    "typeCheck": true,
    "deleteOutDir": true
  }
}
```

Using `tsc` builder with `typeCheck: true` means the build fails on type
errors — slower than SWC but safer.

---

## 9. Build & Deploy

### 9.1 Multi-stage Dockerfile

Uses Bun for fast installs in the builder stage, then copies only what's
needed to a minimal Node Alpine production image:

```dockerfile
# Dockerfile
FROM oven/bun:1 AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
RUN bunx prisma generate
RUN bun run build

FROM node:26-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts
COPY --from=builder /app/prisma/migrations ./prisma/migrations
COPY --from=builder /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/dist ./dist/src
CMD ["npm", "run", "start:prod"]
```

### 9.2 Package Scripts

```json
{
  "scripts": {
    "build": "nest build",
    "format": "biome format --write && prisma format",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "prisma migrate deploy && node dist/src/main",
    "lint": "biome lint",
    "test": "jest",
    "test:cov": "jest --coverage",
    "test:e2e": "jest --config ./test/jest-e2e.json",
    "prepare": "husky"
  }
}
```

---

## 10. New Project Setup Checklist

1. **Initialize NestJS project**
   ```bash
   nest new <project-name> --package-manager npm
   ```

2. **Install core dependencies**
   ```bash
   npm install @nestjs/graphql @nestjs/apollo @apollo/server graphql
   npm install @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
   npm install @prisma/client class-validator class-transformer
   npm install cookie-parser helmet
   npm install -D prisma @biomejs/biome husky jest-mock-extended
   ```

3. **Copy directory structure** — create `src/` subdirectories:
   `config/`, `common/services/`, `infrastructure/database/{prisma,redis}`,
   `infrastructure/graphql/`, `modules/`, `shared/{consts,dto/args,enums,models,responses,types,utils}`

4. **Configure Biome** — copy `biome.json`, remove any ESLint/Prettier deps.

5. **Configure EditorConfig** — copy `.editorconfig`.

6. **Configure TypeScript** — copy `tsconfig.json` and `tsconfig.build.json`.

7. **Configure NestJS CLI** — copy `nest-cli.json` with `"builder": "tsc"` and
   `"typeCheck": true`.

8. **Create ConfigModule** — with `env.validation.ts`, typed config namespaces,
   and `ConfigService`.

9. **Create DatabaseModule** — with `PrismaService`, optional TypeORM and Redis.

10. **Create GraphQLModule** — Apollo code-first, depth limiting.

11. **Create bootstrap pipeline** — `main.ts` with global pipes (ValidationPipe),
    global filters (PrismaExceptionFilter), and middleware (helmet, cookieParser).

12. **Create Auth infrastructure** — guards pipeline (`JwtAuthGuard`,
    `PermissionGuard`, etc.), `UserStore`, decorators (`@Public()`,
    `@AuthContext()`, `@RequirePermissions()`).

13. **Implement one feature module end-to-end** — model, args, mapper,
    service, resolver, tests.

14. **Configure Jest** — copy inline config into `package.json`.

15. **Create Dockerfile** — multi-stage with Bun builder + Node production.

16. **Set up Husky** — `npx husky init` for pre-commit hooks.

---

## 11. Key Design Decisions & Rationale

### Why Biome over ESLint + Prettier?

| | ESLint + Prettier | Biome |
|---|---|---|
| Configuration | Two separate configs (`.eslintrc.js` + `.prettierrc`) | One `biome.json` |
| Speed | Slow (multiple passes) | Fast (Rust-based) |
| Plugin conflicts | Frequent (e.g., Prettier vs ESLint formatting rules) | Single source of truth |
| Maintenance | Hundreds of plugins to keep compatible | Single tool, built-in rules |

**Decision:** Biome is faster, simpler, and eliminates plugin conflicts. The
`noCommonJs` and `noExplicitAny` rules catch real issues early.

### Why Prisma + TypeORM instead of one ORM?

- **Prisma** for the primary Postgres database: auto-generated types, type-safe
  queries, migrations, and a clean schema definition language.
- **TypeORM** for legacy/external databases: mature, supports many dialects
  (SAP HANA, Oracle, MSSQL), and doesn't require Prisma schema generation for
  tables we don't own.

When you only need one database, **just use Prisma** and skip TypeORM.

### Why request-scoped guards + UserStore instead of passing JWT everywhere?

- **Separation of concerns:** each guard validates exactly one thing.
- **Testability:** guards can be tested in isolation.
- **UserStore** avoids digging into `ExecutionContext` across multiple guards
  and resolvers — the authenticated user is available via dependency injection.
- If you don't need multi-guard pipelines, a simpler interceptor-based approach
  may suffice.

### Why mappers instead of class-transformer on entities?

- **Explicit mapping:** you can see exactly which fields are exposed.
- **No entity leak:** Prisma types never appear in GraphQL models.
- **Flexible transformation:** you can compute derived fields, join related
  data, or strip sensitive fields without decorator clutter.
- Downside: more boilerplate. Worth it for security and clarity.

### Why DataLoaders for N+1 prevention?

GraphQL resolvers can trigger N+1 queries when resolving related fields.
`DataLoader` batches those calls into a single DB query per request.

```typescript
// modules/roles/loaders/role-permissions.loader.ts
@Injectable({ scope: Scope.REQUEST })
export class RolePermissionsLoader {
  constructor(private readonly prisma: PrismaService) {}

  public readonly batchPermissions = new DataLoader(async (roleIds: number[]) => {
    const permissions = await this.prisma.rolePermission.findMany({
      where: { roleId: { in: [...roleIds] } },
    });
    return roleIds.map((id) =>
      permissions.filter((p) => p.roleId === id),
    );
  });
}
```

### Why tsc over SWC for build?

| | SWC | tsc |
|---|---|---|
| Speed | Very fast | Slower |
| Type checking | No (requires separate `tsc --noEmit`) | Yes (built-in) |
| Catch type errors | In CI only | At build time |

**Decision:** Use `tsc` with `typeCheck: true` in `nest-cli.json`. The slower
build is a fair price for catching type errors before deployment. You can
switch to SWC later if build speed becomes a bottleneck.

### Why Bun in builder stage only?

- Bun installs dependencies significantly faster than npm.
- Node Alpine is lighter and more battle-tested for production.
- Using npm in production avoids Bun's compatibility risks with native modules
  at runtime.

### Why `@nestjs/config` instead of dotenv directly?

- **Validation** via `class-validator` fails fast on missing/misconfigured env vars.
- **Typed access** via `ConfigService.get()` with `infer: true`.
- **Namespaced config** (`registerAs`) groups related variables.

### Why error codes as enums instead of string constants?

- `ErrorCode` enum is registered as a GraphQL enum type — clients get
  autocomplete and validation.
- Centralized: one file lists every possible error the API can return.
- No typos: TypeScript catches invalid error codes at compile time.

---

## Related

- `prisma/schema.prisma` — data model definition
- `src/shared/enums/error-code.enum.ts` — all API error codes
- `src/shared/enums/permission.enum.ts` — all RBAC permission keys
