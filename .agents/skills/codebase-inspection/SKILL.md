---
name: codebase-inspection
description: 'Systematically inspect and understand a codebase: discover architecture, entry points, dependencies, data flow, patterns, and conventions. Use when needing to onboard to a new project area, understand how features connect, or map out the structure of unfamiliar code.'
license: MIT
allowed-tools: Bash,Read,Grep,Glob
---

# Codebase Inspection

## Overview

Systematically inspect and understand codebases by working from macro to micro. Build a mental model of the architecture, then validate with real code examples.

## Workflow

### 1. Surface-Level Scan

Start with the project root to understand the lay of the land:

```bash
ls -la
```

Identify:
- Project type (language, framework, monorepo?)
- Build system and dependency manager
- Config files (package.json, cargo.toml, tsconfig.json, etc.)
- Directory structure conventions

### 2. Architecture Discovery

Map the high-level structure:

- Entry points (`main`, `index`, `app` files)
- Layer organization (frontend/backend, services/controllers/models)
- Module boundaries and dependency direction
- Shared libraries and utilities

### 3. Dependency Graph

Trace the import chain to understand coupling:

```bash
rg "import.*from" --include "*.ts" --include "*.tsx"
rg "require\(" --include "*.js"
```

- What imports what?
- Circular dependencies?
- External vs internal dependency split

### 4. Data Flow

Trace data from entry to exit:

- Where does data enter the system? (API routes, CLI args, file reads)
- How is it transformed?
- Where does it persist? (database, file system, external APIs)
- What types/structures are used?

### 5. Patterns & Conventions

Identify repeated patterns:

- Naming conventions (camelCase, PascalCase, snake_case)
- Error handling style (exceptions, Result types, error callbacks)
- Testing patterns and test file locations
- Logging approach
- Configuration management

### 6. Key Files

After scanning, list the files that matter most:

- Core business logic files
- Configuration and environment setup
- API/interface definitions
- Shared types and constants

## Output Format

When reporting findings, structure as:

1. **Project Type**: One-line summary
2. **Architecture**: Layers and their responsibilities
3. **Entry Points**: Files where execution starts
4. **Key Modules**: Most important directories/files and their purpose
5. **Conventions**: Patterns the codebase follows
6. **Gotchas**: Surprising or non-obvious decisions
