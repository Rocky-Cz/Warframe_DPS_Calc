# Handover

Updated: `2027-01-01T21:39:27Z`

## Current work in progress

- Branch `vibe/optimizer-pool-cards-c41736` (from `main` at `563dae2`) opens a draft PR: tri-state optimizer pool cards (any → included green → excluded red → any) and real pool enforcement — excluded/non-included mods are stripped from the optimizer base and never offered as candidates in either the main-thread search or the serialized worker. Also fixes the worker's Riven-comparison variants (the without-Riven variant now actually drops unlocked Rivens). Coverage: 39 in-app + 30 standalone tests. `README.md`, `CHANGELOG.md`, and this file are updated; `STANDALONE_TESTS_SOURCE` matches `tests.mjs`.

## Recorded status

- `main` is at `765e7df` (`Merge pull request #28 from Rocky-Cz/vibe/unique-rivens-75cdaa`).
- PR #28, **Enforce unique Rivens across builds and optimizer**, is merged. Its head commit was `cf89e72`; merge commit `765e7df89f282d9da1a5cf55e281a036a6a9d3a1` was merged at `2027-01-01T21:12:06Z`.
- PR #27, the defense-layer and optimizer refactor, was already merged at `5d43612`.
- This handover and `AGENTS.md` are on `vibe/repo-handover-75cdaa`, created from that `main`. They are documentation only; check the PR status before continuing.

## Do not redo

- PR #27's Overguard/Shield/Health separation, shield-gate fix, armor cap, data-sync repairs, optimizer worker, and offline tooling.
- PR #28's one-Riven invariant across manual slots, saved/shared restoration, calculation, and both optimizer paths.
- Earlier audit and refactor rounds are already delivered. Read the changelog and merged PRs before proposing similar changes.

## Next chat checklist

1. Run `git fetch origin main` and inspect current branches/PRs; this file is a snapshot, not live status.
2. Read `AGENTS.md` for the file map, invariants, and verification commands.
3. Run `node --test tests.mjs` before editing. The last recorded baseline was 27/27 standalone tests and 37/37 in-app tests.
4. Start a new `vibe/<short-slug>-75cdaa` branch from latest `main` for new work. Do not stack it on a merged task branch.
5. Keep the app single-file and offline. Synchronize `STANDALONE_TESTS_SOURCE` with `tests.mjs` whenever the standalone suite changes.

## Verification baseline

The last code verification before this documentation branch passed:

- `node --test tests.mjs`: 27/27.
- In-app self-tests: 37/37.
- 99 weapon-mode simulation sweep: no errors.
- Confirmed-bug regressions and full inline-script boot smoke: passed.
- Serialized optimizer worker and Riven uniqueness probes: passed.
- Compressed shared-build round trip: passed.
- Inline JavaScript syntax check, embedded-test equality, and `git diff --check`: passed.

## Boundaries

The calculator remains an expected-value, single-target model. Frozen post-thaw behavior, exact random proc order, multi-enemy spread, and the enemy 0.1s shield-gate duration are not claimed as fully modeled. Keep unverified mechanics labeled or behind explicit toggles.
