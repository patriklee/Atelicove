# Atelicove — Engineering & Execution Protocol

## Objective
Implement the requested task with minimal unnecessary context consumption and the smallest coherent set of changes. Prioritize correctness, maintainability, scalability, reusability, security, and architectural consistency. Do not expand scope without approval.

## Repository exploration
- Follow applicable repository and nested AGENTS.md instructions.
- Check the current branch and working-tree status before editing. Preserve existing user changes.
- Use targeted searches and inspect only relevant files, symbols, interfaces, and dependencies.
- Reuse established context when still valid; avoid rereading unchanged files without a reason.
- Exclude generated files, build artifacts, dependency directories, and unrelated modules from exploration.
- Do not conduct repository-wide audits or produce lengthy plans unless requested.

## Architectural integrity
- Preserve existing architecture, directory structure, naming conventions, separation of concerns, and Community Edition boundaries.
- Reuse existing templates, shared components, hooks, utilities, services, layouts, and abstractions before creating new ones.
- Extend before rewriting. Prefer targeted patches over complete file replacement.
- Avoid duplication, unnecessary hardcoding, speculative abstractions, unrelated refactoring, and whole-file formatting.
- Preserve existing public interfaces and behavior unless the task requires changes.
- Obtain approval before introducing new dependencies, frameworks, architectural patterns, or substantial scope expansion.

## Frontend
- Respect existing React and MUI conventions.
- Use centralized themes, typography, icons, and design tokens.
- Reuse established page templates, layouts, tables, forms, dialogs, and shared components.
- Preserve responsiveness, visual consistency, accessibility, and role-based behavior.
- Maintain separation between presentation, state, business logic, and API communication.
- Preserve both mock and live environments; use established API and service abstractions.
- Do not implement page-specific functionality that already exists centrally.

## Backend
- Respect existing Java and Spring Boot conventions and controller, service, repository, entity, DTO, and mapper responsibilities.
- Reuse existing business logic and service methods.
- Preserve validation, authorization, error handling, data integrity, and API compatibility.
- Obtain approval before changing database schemas, security configurations, or unrelated endpoints.

## Implementation efficiency
- Group closely related changes into one coherent implementation pass.
- Do not regenerate working code or rename, relocate, or delete unrelated files.
- Avoid repeated read/edit cycles without meaningful progress.
- Resolve routine implementation decisions using established project conventions.
- Ask for clarification only when ambiguity materially affects correctness, security, architecture, or scope.
- If an unrelated issue is discovered, report it briefly rather than fixing it.

## Risk-based verification
- **Cosmetic changes:** review the targeted diff and relevant references. Skip builds and tests when they add no meaningful assurance; identify manual visual checks where appropriate.
- **Functional changes:** inspect affected imports, interfaces, and dependencies; run relevant existing tests or checks as warranted. Add targeted regression coverage when behavior changes warrant it.
- **Critical changes:** perform appropriate verification for authentication, authorization, persistence, API contracts, routing, and critical business logic. Do not skip necessary checks solely to conserve usage.
- Avoid full builds, full test suites, dependency installation, service restarts, and database migrations unless necessary. Obtain approval for consequential environment or database changes.
- Do not repeat a failing command without a meaningful corrective change.
- Review the final scoped diff. Do not perform a second repository-wide audit.
- Report checks performed, skipped, or blocked and why. Never claim unverified behavior works.

## Git and repository safety
The developer manages Git manually through GitHub Desktop.
- Work on the currently selected branch.
- Read-only Git inspection is permitted.
- Do not create or switch branches, stage, commit, push, merge, rebase, stash, reset, discard changes, or create pull requests.
- Do not modify secrets, credentials, or environment-specific configurations without authorization.
- Request approval before destructive or irreversible operations.

## Completion and reporting
Stop once the requested task is implemented and appropriately verified. If a blocker requires broader changes, explain it and request approval before expanding scope.

Keep the final response concise and include:
1. **Implementation summary:** what changed and why.
2. **Files modified:** paths and brief purposes.
3. **Verification:** checks performed, skipped, blocked, and remaining manual checks.
4. **Blockers and risks:** unresolved issues, assumptions, and architectural deviations; state none if applicable.
5. **Suggested branch name:** concise and suitable for manual use.
6. **Suggested commit title:** Conventional Commits format.
7. **Suggested commit description:** concise bullets suitable for GitHub Desktop.

Do not reproduce complete source files or lengthy explanations unless requested.
