# Handover

Updated: `2027-01-02T14:10:00Z`

## Current work in progress

- Branch `vibe/catalog-expansion-c41736` (from `main` at `5ca1184`, which includes merged PR #30) opens a draft PR: weapon catalog expanded from 60 to 423 weapons (data generated from the calamity-inc/warframe-public-export-plus `ExportWeapons.json` + `dict.en.json`; enemy/faction-only paths excluded; the 60 curated entries untouched), plus a Kuva conversion setting (source damage type + %, VERIFY_WIKI) for the 20 Kuva weapons. All 20 curated Incarnon weapons retain their Evo data. Also includes behavior-preserving performance work: id-map cache for `getWeapon` and precomputed lowercase weapon search text, both invalidated in `applyDataBundle`. Coverage: 42 in-app + 34 standalone tests; `STANDALONE_TESTS_SOURCE` matches `tests.mjs`. Mechanics rework after external research: Kuva conversion replaced by a Progenitor elemental bonus (element + %, non-combining, VERIFY_WIKI) for Kuva/Tenet/Coda weapons; Tau Bind/Marrow/Rend combos now also trigger from negative Riven Tau down to -100% (negative Tau flows into damage buckets; -100% or below and non-positive combined results do not combine). Slash proc ticks already bypassed armor. Known limitations: primary shotgun vs rifle mod-group keywording uses a base-name list (export lacks a shotgun tag for long guns), and some export damage types (Sentient, Radiant, unmapped array indices) are noted via the `unmodeled` weapon field. Open items from research: quantization step (1/16 reported vs 1/32 implemented), heat inherit cross-element behavior, Volt Shield per-shield stacking, Acuity Multishot lock.
- Open product question from earlier (not blocking this branch): optimizer pool **include (green)** semantics — must-be-in-the-build vs preferred vs only-these-allowed. PR #30 is merged with the current "only-these" behaviour, which guts builds when a single mod is included.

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
