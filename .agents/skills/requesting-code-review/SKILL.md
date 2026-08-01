---
name: requesting-code-review
description: 'Prepare and request a code review: summarize changes, identify risky areas, verify completeness, and present changes clearly for reviewer context. Use when user asks for a code review, PR review, or wants to review recent changes.'
license: MIT
allowed-tools: Bash,Read,Grep,Glob
---

# Requesting Code Review

## Overview

Prepare a structured code review that gives reviewers the context they need to provide meaningful feedback quickly.

## Workflow

### 1. Gather Changes

First, understand what changed:

```bash
git diff --stat            # Files changed and line counts
git diff                   # Full diff of unstaged changes
git diff --staged          # Staged changes
git log --oneline -10      # Recent commits
```

### 2. Self-Review

Review your own changes before asking others:

- **Obvious mistakes**: Typos, leftover debug logs, commented-out code
- **Incomplete changes**: TODO comments, half-finished features, missing edge cases
- **Style violations**: Does it match the project's conventions?
- **Breaking changes**: Did any public API, config format, or behavior change?
- **Missing tests**: New logic should have corresponding tests
- **Secrets**: No API keys, tokens, or credentials committed

### 3. Structure the Review Summary

Present findings in a clear, scannable format:

```
## Summary
[1-2 sentences describing what this change accomplishes]

## Files Changed
- `path/to/file` — What changed and why
- `path/to/other` — What changed and why

## Key Decisions
- [Decision 1]: Why this approach over alternatives
- [Decision 2]: Trade-offs considered

## Risk Assessment
- **High**: Areas most likely to cause issues
- **Medium**: Areas to double-check
- **Low**: Safe/cosmetic changes

## Testing
- [ ] Manual testing steps performed
- [ ] Automated tests pass
- [ ] Edge cases considered

## Screenshots / Output
[If applicable, relevant output or behavioral evidence]
```

### 4. Verify Completeness

Check the diff against the goal:

- Does every change serve the stated purpose?
- Are unrelated changes mixed in?
- Is the diff size reasonable? (>400 lines should be multiple reviews)
- Could anything be split into a follow-up PR?

### 5. Pre-Commit Checklist

Before considering the review ready:

- [ ] Lints pass
- [ ] Type checker passes
- [ ] Tests pass
- [ ] No debugging code left in
- [ ] Files are properly staged/committed

## Review Etiquette

- **Be concise**: Reviewers skim first, read deeply second
- **Highlight risky areas**: Don't make reviewers hunt for danger
- **Explain WHY, not WHAT**: The diff shows WHAT, comments should explain WHY
- **Keep PRs focused**: One purpose per PR — split unrelated changes
