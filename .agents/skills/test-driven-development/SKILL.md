---
name: test-driven-development
description: 'Follow test-driven development (TDD) workflow: write a failing test first, implement the minimum code to pass, then refactor. Use when adding features, fixing bugs, or refactoring with test coverage.'
license: MIT
allowed-tools: Bash,Read,Grep,Glob,Write,Edit
---

# Test-Driven Development (TDD)

## Overview

Follow the Red-Green-Refactor cycle. Write tests before implementation to drive design and ensure correctness.

## The Cycle

### 1. RED — Write a Failing Test

Write the smallest possible test that defines the desired behavior:

- Name the test clearly: `should <behavior> when <condition>`
- Focus on WHAT, not HOW
- Only test one behavior per test case
- The test MUST fail initially (proves it's testing something new)

### 2. GREEN — Make It Pass

Write the minimum code to make the test pass:

- Don't over-engineer — simplest solution first
- Hardcoding is acceptable temporarily
- Aim for fast feedback (<1s test run time)
- Run ONLY the new test initially, then the full suite

### 3. REFACTOR — Clean Up

Improve the code while keeping tests green:

- Remove duplication
- Improve names
- Extract helpers/utilities
- Simplify logic
- Run tests after EACH refactor step

## Bug Fixes

For bugs, the TDD cycle is:

1. Write a test that reproduces the bug (should fail)
2. Fix the bug (test passes)
3. Refactor

## Guidelines

### Test Structure (Arrange-Act-Assert)

```
// Arrange — set up test data and state
// Act — execute the behavior under test
// Assert — verify the expected outcome
```

### Test Priorities

1. **Core business logic** — highest value
2. **Boundary/edge cases** — where bugs hide
3. **Error paths** — how the system handles failure
4. **Integration points** — API contracts, database interactions
5. **UI behavior** — component rendering and user interactions

### What NOT to Test

- Framework internals
- Trivial getters/setters
- Third-party library behavior
- Configuration constants

## Before Starting

- Check existing test setup: test framework, test runner, test file conventions
- Look at existing tests for patterns to follow
- Run the existing test suite to confirm it's green
