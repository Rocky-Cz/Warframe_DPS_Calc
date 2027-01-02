# Handover

Updated: `2027-01-02T14:57:00Z`

## Current work in progress

- Branch `vibe/optimizer-weapon-search-c41736` (from `main` at `def9b20`, which includes merged PRs #31-#33) opens a draft PR: optimizer **weapon search per category** — a Weapon search selector (current/Primary/Secondary/Melee/Arch-Gun/Arch-Melee, one category per run) shortlists the top 8 category weapons by surrogate score and fully optimizes each variant in both the main-thread search and the serialized worker; an **Ignore Rivens** option strips Riven slots/entries and bars Rivens from candidates; finalist keys now include `wId` (fixes cross-weapon result collisions); results show the weapon name and CSV gained a Weapon column; Riven comparison is current-weapon-only. **Ranking fix:** weapon-category results are now full-simulated per shortlisted weapon's best build and ranked by full-sim score (the surrogate diverges from the full sim up to ~20x per build — its DoT estimate and no reload modeling misrank weapons; it overvalued Kuva Tonkor ~5x over Felarx). Current-weapon searches keep the surrogate finalist funnel. Coverage: 44 in-app + 40 standalone tests; `STANDALONE_TESTS_SOURCE` matches `tests.mjs`.
- Known limitation (not fixed here): the optimizer surrogate score itself is a rough heuristic — its DoT model and missing reload downtime make it diverge from `simulateBuild` by up to ~20x depending on build; it still guides mod selection inside a single-weapon search. Fixing the surrogate to match the full sim is a larger piece of work.
- Arcane handling in weapon search (latest commit on `vibe/optimizer-weapon-search-c41736`, awaiting PR): `optimizerWeaponBase` now resets an arcane that is not class-eligible for the swapped weapon (previously carried over unchecked, unlike exilus which was already checked), and weapon-category searches ignore the arcane lock so each variant gets its best class-eligible arcane. The arcane lock now applies to current-weapon searches only. Coverage: 44 in-app + 42 standalone tests.
- Also on that branch: selectable optimizer result count (Top 5/10/25/50/100, worker + main thread, finalist caps scale) and result boxes now label the ranking metric per entry plus show 15s sustained DPS when ranking by another metric. Note: the default metric is `bur2` (2s Burst DPS) — ranking by burst can show later entries with higher sustained DPS, which looks inconsistent until the metric label is noticed. Coverage: 43 standalone tests.
- Latest on that branch: **removed the optimizer's Helminth toggling entirely** — no "Lock Helminth choices" checkbox, no per-buff Helminth exclude checkboxes, no helminth-flipped variants in worker or main thread. The optimizer always keeps the user's current Helminth choices (set manually in the Buffs tab); this prevents impossible in-game suggestions like unequipping an already-absorbed power. Result headers now read "Rank #N: <value> DPS". Coverage: 43 standalone tests.
- Newest on that branch: **optimizer now counts Progenitor bonuses and Incarnon evolutions in weapon-category searches** — Kuva/Tenet/Coda variants assume the max in-game Progenitor bonus (60%) with the best element swept per weapon during the descent, and Incarnon weapons are set fully evolved (every evo tier at max row) instead of inheriting index 0 ("None") from the base build. Current-weapon searches keep the user's actual per-weapon settings. Coverage: 44 in-app + 44 standalone tests.
- Process note: PRs #31-#33 were merged while work was still landing on their branches; always `git fetch origin main` and check `gh pr view` before assuming a PR is unmerged.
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
