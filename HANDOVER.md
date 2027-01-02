# Handover

Updated: `2027-01-02T15:05:00Z`

## Current work in progress

- Branch `vibe/optimizer-forbid-effects-c41736` (from `main` at `018a192`, which includes merged PRs #31 and #32) opens a draft PR: optimizer pool **forbid-effects chips** — mods granting a forbidden stat (fire rate, faction damage, elements, physical, etc.; any nonzero value) are stripped from the optimizer base and never offered as candidates, in both the main-thread search and the serialized worker. Includes a self-invalidating forbidden-mod-id cache and a stat matcher shared with the worker slice. Coverage: 43 in-app + 36 standalone tests; `STANDALONE_TESTS_SOURCE` matches `tests.mjs`.
- Process note: PRs #31 and #32 were merged while work was still landing on their branches; always `git fetch origin main` and check `gh pr view` before assuming a PR is unmerged.
- Open product question from earlier (not blocking): optimizer pool **include (green)** semantics — must-be-in-the-build vs preferred vs only-these-allowed. PR #30 is merged with the current "only-these" behaviour, which guts builds when a single mod is included.
- Open research items: quantization step (1/16 reported vs 1/32 implemented), heat inherit cross-element behavior, Volt Shield per-shield stacking, Acuity Multishot lock.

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
