# Handover

Updated: `2027-01-02T19:05:00Z`

## Current work in progress

- Branch `vibe/riven-fixes-c41736` (from `main` at `23c4135`, which includes merged PR #39) opens a draft PR with user-feedback fixes to synthetic rivens: (1) negative stat now prefers **-CC** whenever Crit Chance is not already positive on the riven (fallback -Mag ranged / -SD melee); (2) new `optimizerMaxEvos` helper fully evolves Incarnon weapons in **current-weapon** optimizer searches too (previously only weapon-category searches maxed evos; base simulation uses the same evolved base for consistent deltas). Also measured Damage% vs Multishot% per slot with the full sim: Damage% wins everywhere (Felarx x3.11 vs x2.58, Braton x3.64 vs x2.51, Lex x4.59 vs x2.96 sustained) due to community base values (dmg 165-219 vs ms 90-119); MS only wins on proc/DoT-heavy builds; sim does not charge extra ammo per MS projectile. Coverage: 44 in-app + 49 standalone tests; smoke sweep clean.
- PR #39 (synthetic rivens) is MERGED at `23c4135`. Previous branch `vibe/synthetic-rivens-c41736` is done.
- Branch `vibe/synthetic-rivens-c41736` (from latest `origin/main`, which includes merged PRs #30-#38) opens a draft PR: optimizer **synthetic temporary Rivens** — a Synthetic rivens selector (Off / Best case · 2p1n / Best case · 3p1n / Best + worst · 2p1n / 3p1n / both) adds generated riven candidates to the slot search in both the serialized worker and the main-thread fallback. Generation uses community-reported per-class base values (rifle/shotgun/pistol/archgun/melee, extracted from the user's Riven.Stat.Range.Calculator.2.6.html) x 1.20 disposition x layout multiplier (2p1n b=1.2375/m=-0.495, 3p1n b=0.9375/m=-0.75) x random roll; best case = positives x1.1 / negative x0.9 magnitude, worst case inverted. Archetypes: damage+crit, damage+multishot, damage+status, damage+each element, spliced WPD/WPCC/Status Damage, fire/attack speed, plus a faction archetype matching the current enemy (Grineer/Corpus/Infested only). Synthetic rivens bypass pool include/exclude but respect forbidden stat effects, obey the one-Riven invariant, carry their record in `snap.rivens`, and the worker returns used records in `synthRecords` so main-thread rendering/`getModOrRiven`/Apply resolve them. Results label synthetic rivens with their stats; Apply keeps the riven as an editable saved Riven. Coverage: 44 in-app + 48 standalone tests; `STANDALONE_TESTS_SOURCE` matches `tests.mjs`; smoke sweep 423 weapons / 691 mode checks clean.
- Known limitation (not fixed here): the optimizer surrogate score itself is a rough heuristic — its DoT model and missing reload downtime make it diverge from `simulateBuild` by up to ~20x depending on build; it still guides mod selection inside a single-weapon search. Fixing the surrogate to match the full sim is a larger piece of work.
- Process note: PRs are merged by the user while work is still landing; always `git fetch origin main` and `gh pr view <n> --json state` before assuming a PR is unmerged. PRs #30-#38 are all MERGED as of this update.
- Open product question from earlier (not blocking): optimizer pool **include (green)** semantics — must-be-in-the-build vs preferred vs only-these-allowed. Current "only-these" behaviour can gut builds when a single mod is included.
- Open research items: quantization step (1/16 reported vs 1/32 implemented), heat inherit cross-element behavior, Volt Shield per-shield stacking, Acuity Multishot lock on innate-MS weapons. Riven base values are community-reported (VERIFY_WIKI); Update 45: Tau officially gives IPS riven bonuses a x1.5 increase (not doubled).

## Recorded status

- `main` includes merged PRs #30-#38 (optimizer pools/forbid stats, 423-weapon catalog, weapon search per category, full-sim ranking, arcane eligibility + result counts, Helminth removal, Progenitor max/evo fixes).
- Test baseline: 44 in-app self-tests, 48 standalone Node tests (`node --test tests.mjs`).

## Do not redo

- PRs #30-#38 and everything they delivered (see CHANGELOG.md).
- One-Riven invariant across manual slots, saved/shared restoration, calculation, and both optimizer paths.
- Fandom (warframe.fandom.com) blocks automated access — use wiki.warframe.com via `connector_web_search.open_url` instead.

## Next chat checklist

1. Run `git fetch origin main` and inspect current branches/PRs; this file is a snapshot, not live status.
2. Read `AGENTS.md` for the file map, invariants, and verification commands.
3. Run `node --test tests.mjs` before editing (baseline 48/48 standalone, 44/44 in-app).
4. Start a new `vibe/<short-slug>-c41736` branch from latest `main` for new work. Do not stack it on a merged task branch.
5. Keep the app single-file and offline. Synchronize `STANDALONE_TESTS_SOURCE` with `tests.mjs` whenever the standalone suite changes (regen: replace between `const STANDALONE_TESTS_SOURCE = ` and `;\nfunction exportStandaloneTests()` with `JSON.stringify(tests.mjs content)`).

## Verification baseline

The last code verification passed:

- `node --test tests.mjs`: 48/48.
- In-app self-tests: 44/44.
- Smoke sweep: 423 weapons, 691 mode checks, 0 failures.
- Inline JavaScript syntax check, embedded-test equality, and `git diff --check`: passed.
- Serialized optimizer worker with synthetic riven candidates: passed.

## Boundaries

The calculator remains an expected-value, single-target model. Frozen post-thaw behavior, exact random proc order, multi-enemy spread, and the enemy 0.1s shield-gate duration are not claimed as fully modeled. Keep unverified mechanics labeled or behind explicit toggles. Synthetic riven base values are community-reported, not official wiki data.
