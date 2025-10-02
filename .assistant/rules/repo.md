# Repository Guidelines

## Project Overview

- **Name**: oauth-one-module
- **Description**: Revival and modernization of legacy OAuth1-related packages within a Node.js ecosystem.

## Languages & Frameworks

- **Runtime**: Node.js (latest LTS recommended)
- **Primary Languages**: JavaScript, TypeScript
- **Module Format**: Prefer ESM with CommonJS compatibility as needed

## Coding Standards

1. **Style**: Follow modern JavaScript/TypeScript best practices with ESLint defaults (e.g., `eslint:recommended`).
2. **Type Safety**: Favor TypeScript or add type definitions (`.d.ts`) for JavaScript modules.
3. **Testing**: Use Jest for unit tests; ensure `npm test` runs the test suite without additional setup.
4. **Documentation**: Maintain clear README sections for usage, API, and contribution guidelines.

## Project Structure

```
root
├── src/           # Source code (TS/JS)
├── dist/          # Build output (ignored from version control)
├── tests/         # Automated tests
├── package.json   # Node package configuration
├── README.md      # Documentation and usage instructions
└── .assistant/    # Assistant automation rules
```

## Dependency Management

- Use `npm` with lockfile (`package-lock.json`).
- Keep dependencies updated; aim for zero known vulnerabilities.

## Build & CI

- Provide `npm run build` for compilation (if using TypeScript/bundling).
- Set up GitHub Actions workflow for linting, testing, and build checks.

## Contribution Workflow

1. Create feature branches per change.
2. Update or add tests for each feature/bug fix.
3. Ensure lint/test suites pass before submitting PRs.
4. Document non-trivial changes in CHANGELOG or README.
5. Raise a PR against the  contribution branch.
6. Merge to contribution branch after review and approval by maintainers.


#Jooooolahh!