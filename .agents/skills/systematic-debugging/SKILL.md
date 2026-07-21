---
name: systematic-debugging
description: 'Apply a systematic approach to debugging: reproduce the issue, isolate the root cause, implement a fix, and verify. Use when encountering bugs, test failures, unexpected behavior, or performance issues.'
license: MIT
allowed-tools: Bash,Read,Grep,Glob,Write,Edit
---

# Systematic Debugging

## Overview

Replace guesswork with a methodical debugging process. Each step builds on evidence from the previous one.

## Workflow

### 1. REPRODUCE — Confirm the Issue

Before touching any code, reliably reproduce the bug:

- What exact steps trigger it?
- What input/state is required?
- Is it deterministic or intermittent?
- Can you write a minimal reproduction?

### 2. NARROW — Isolate the Source

Use a binary search approach to find the root cause:

- **Stack trace**: Start at the error and work backward
- **Git bisect**: If it's a regression, find the commit that introduced it
- **Logging**: Add targeted logs at decision points
- **Bisect code**: Comment out or skip sections to narrow the search space
- **Compare**: If it works elsewhere, compare the working vs broken path

### 3. UNDERSTAND — Diagnose the Root Cause

Once isolated, understand WHY it's broken:

- What assumption is being violated?
- Is it a logic error, data issue, timing problem, or environment difference?
- What is the gap between expected and actual behavior?

### 4. FIX — Implement the Solution

Apply the minimal fix:

- Fix the root cause, not just the symptom
- Consider edge cases the original code missed
- Check if similar patterns elsewhere have the same bug
- If the fix feels too large, revisit step 3

### 5. VERIFY — Confirm It's Fixed

Prove the fix works:

- The original reproduction steps no longer trigger the bug
- Existing tests still pass
- Add a regression test for the specific bug
- Consider related scenarios that might also be affected

## Common Pitfalls

- **Debugging by random edits**: Don't change code you don't understand
- **Fixing symptoms**: A null check might hide a deeper data flow problem
- **Not writing a regression test**: The bug WILL come back
- **Assuming the fix**: Always verify, even for "obvious" fixes

## When Stuck

1. **Explain it out loud** (rubber duck debugging)
2. **Check assumptions**: List and verify every assumption
3. **Look at git history**: Recent changes often introduce bugs
4. **Check external factors**: Environment, dependencies, configuration
5. **Strip it down**: Simplify the scenario to the minimum that fails
