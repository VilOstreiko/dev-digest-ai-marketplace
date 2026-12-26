# Changelog

Versions follow [SemVer](https://semver.org). The newest release is first.

## 1.1.0 (2026-12-26)

- `spec-creator` does not finish or approve a spec while a mandatory requirement has no acceptance criterion. It names the requirement instead.
- An eighth eval checks this. Existing specs keep working; an approved spec is not checked again.

## 1.0.3 (2026-12-26)

- `spec-creator` no longer repeats rules that its skills already hold. Its behaviour is the same.
- A seventh eval checks a complete plan, and the `spec-creator` eval also checks the quality of the spec.

## 1.0.2 (2026-12-25)

- The README explains how to turn on auto-update.

## 1.0.1 (2026-12-25)

- The README installs the marketplace by its HTTPS address, so no SSH key for GitHub is needed.

## 1.0.0 (2026-12-25)

First release:

- agents `spec-creator`, `implementation-planner`, `implementer`, `test-writer` and `plan-verifier`;
- skills `run-plan`, `workflow-retro`, `spec-writing` and `spec-analysis`;
- hooks that limit what each agent can write and run;
- six evals.

Requires `engineering-paved-path`, `research-tools` and `architecture-review`, each `^1.0.0`.
