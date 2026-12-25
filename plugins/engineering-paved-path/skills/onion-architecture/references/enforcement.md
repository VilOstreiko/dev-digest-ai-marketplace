# Enforcement

Import rules are mechanical, so let a tool check them. This is an example with [dependency-cruiser](https://github.com/sverweij/dependency-cruiser); `eslint-plugin-boundaries` does the same inside ESLint. Adapt the paths to the project.

```js
module.exports = {
  forbidden: [
    {
      name: 'inner-no-infrastructure',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/(service|ports|domain)' },
      to: { path: '^src/(db|adapters)/|node_modules/(fastify|drizzle-orm|postgres)/' },
    },
    {
      name: 'inner-no-io',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/(service|ports|domain)' },
      to: { dependencyTypes: ['core'], path: '^(node:)?(fs|child_process|net|https?)' },
    },
    {
      name: 'routes-no-infrastructure',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/routes' },
      to: { path: '^src/(db|adapters)/|/repository|node_modules/drizzle-orm/' },
    },
    {
      name: 'adapters-no-modules',
      severity: 'error',
      from: { path: '^src/adapters/' },
      to: { path: '^src/modules/' },
    },
    {
      name: 'no-cross-module-internals',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/[^/]+/', pathNot: '^src/modules/($1/|[^/]+/ports)' },
    },
  ],
  options: { tsPreCompilationDeps: true, tsConfig: { fileName: 'tsconfig.json' } },
};
```

`tsPreCompilationDeps: true` makes `import type` count: a type import still couples the rings.

## An existing codebase

Record today's violations once with `depcruise-baseline`, commit the file and run the check with `--ignore-known`. The check then fails only on new violations.

- A baseline only shrinks. Never regenerate it to make a new violation pass.
- Regenerate it after fixing an old violation, and compare the entries as sets, because the tool may reorder them.

## When it fails

1. Read the rule's name; it tells you which hard rule is broken.
2. Fix the direction of the dependency: use a port, move the code to the right ring or inject it from the root.
3. Do not add an exception for one file. If you believe a rule is wrong, show the user the case; changing the rule is their decision.

## What it cannot see

- Property access instead of an import, such as `app.container.payments.charge()` in a route.
- Responsibilities: business rules in a route, HTTP statuses in a use case, filtering in memory that belongs in SQL.

The review workflow in `SKILL.md` covers those.

## Sources

- dependency-cruiser rules reference: https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md
- dependency-cruiser CLI, known violations: https://github.com/sverweij/dependency-cruiser/blob/main/doc/cli.md
- eslint-plugin-boundaries: https://github.com/javierbrea/eslint-plugin-boundaries
