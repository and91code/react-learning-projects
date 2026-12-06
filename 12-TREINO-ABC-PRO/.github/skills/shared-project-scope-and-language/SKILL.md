---
name: shared-project-scope-and-language
description: Project-wide language and scope rules. Use whenever planning, documenting, implementing, or reviewing changes in this project.
---

# Project Scope and Language

## Language

- Write all new project-authored descriptions and documentation in English, including plans, technical documentation, code comments, and developer-facing messages.
- Use English for new identifiers, test names, and other developer-facing text.
- Preserve existing user-facing localization and follow any explicitly requested UI language. If the required language for new user-facing copy is unclear, ask before choosing.
- Do not translate or rewrite unrelated existing content as part of a scoped change.

## Scope and requirements

- Implement or document only behavior explicitly requested or already specified by approved project requirements.
- Do not invent features, fields, routes, business rules, defaults, dependencies, or architecture beyond the stated scope.
- When a requirement is ambiguous or missing and the choice affects behavior, data contracts, persistence, security, or user experience, stop and ask a concise, specific question before proceeding.
- Do not silently choose a fallback or present an assumption as an approved requirement.
- For non-functional details that do not change product behavior, follow established project patterns and choose the smallest compatible solution.
- Keep changes surgical; do not refactor or alter unrelated behavior.
- Preserve existing behavior unless a requirement explicitly changes it, and keep directly dependent call sites and tests consistent.
- Report unresolved assumptions and limitations clearly; do not claim unrequested behavior is implemented.
