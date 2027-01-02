# Refactor changelog

Baseline: merged `90458d1` (`vibe/full-upgrade-75cdaa`, PR #26). The comparisons below run the same build inputs against that baseline and the refactored calculator.

## Reference math deltas

Weakpoint scenarios use a headcrit-capable target, CD = 3.0, CC = 150% (and CC = 100% with Vigilante 5%). TTK scenarios use a Corpus Tech target with Overguard and pre-primed Viral stacks.

| Reference build | Weakpoint average crit, CC 150% | Weakpoint average crit, CC 100% + Vigilante | Overguard + Viral TTK |
|---|---:|---:|---:|
| Ocucor | 8.50× → **8.00×** | 6.25× → **6.20×** | 1.30s → **2.60s** |
| Torid Incarnon | 8.50× → **8.00×** | 6.25× → **6.20×** | 0.70s → **1.10s** |
| Braton Prime | 8.50× → **8.00×** | 6.25× → **6.20×** | 0.80s → **1.80s** |

The TTK increases are intentional: Overguard no longer receives the Health-layer Viral/armor multipliers, and Shield/Health damage is allocated from the remaining hit fraction.

## Beam M² reference checks

With a test Riven supplying +100% Multishot (2× total) and **Beam M² DoT/proc scaling** enabled:

| Build | Toxin DoT before | Toxin DoT after |
|---|---:|---:|
| Ocucor | 2,082.937 | **4,468.780** |
| Torid Incarnon | 17,252.869 | **34,505.738** |

Ocucor's mixed Puncture/Radiation/Toxin build also has Puncture-driven crit ramp, so its total is not a pure constant-ratio fixture. The dedicated regression checks exact 2×/4× ratios for single-element Torid and Kuva Nukor cases and bounded scaling for Ocucor.

## Other changes

- Separate Overguard, Shield, and Health damage channels; corrected the 0.1s shield-gate boundary while retaining its unverified-duration label.
- Default enemy armor DR is capped at 90%; exceptional `NetArmor/(NetArmor+300)` behavior requires `allowUncappedArmor`.
- Repaired wrapped DE Public Export/clean-mirror ingestion, hygiene filters, downgrade warnings, bundle cache invalidation, and the `arcanes` diff key.
- Added optional Magnetic, Heat inheritance, alternate Acuity, Slash resistance-immunity, Heat-duration, and beam M² toggles.
- Added status-aware arcane gating, Archgun Secondary adapter support, per-mod ranks, fuzzy search, compact Compare snapshots with re-simulation, offline `#b=` sharing, Baseline Diff, and a Blob Worker optimizer with pools, per-buff Helminth choices, locked-Riven comparison, and CSV export.
- Expanded coverage to 36 in-app self-tests and 23 standalone Node tests.
- Enforced one Riven per weapon across manual slot changes, saved/shared build restoration, damage calculation, and both optimizer candidate generators; equipping another Riven replaces the previous one.
- Expanded current coverage to 37 in-app self-tests and 27 standalone Node tests, including serialized-worker Riven uniqueness.
- Reworked the optimizer pool include/exclude UI into tri-state cards (click cycles any → included (green) → excluded (red) → any) and fixed pool enforcement: excluded or non-included mods are now stripped from the optimizer base and never offered as slot candidates, in both the main-thread search and the serialized worker. Also corrected the worker's Riven-comparison variants so the without-Riven variant actually drops unlocked Rivens.
- Expanded coverage to 39 in-app self-tests and 30 standalone Node tests, including pool tri-state cycling and exclusion enforcement in candidates and the worker.
- Expanded the built-in weapon catalog from 60 to 423 weapons (131 Primary, 101 Secondary, 163 Melee, 19 Arch-Gun, 9 Arch-Melee) using DE Public Export weapon records (damage, behaviours, crit and status values) with display names from the public export dictionary; enemy/faction-only weapon paths (Corpus, Sentients, Infested, Lasrian, Archon, operator, pet parts) are excluded, and the 60 curated entries are untouched. All 20 curated Incarnon weapons keep their Evo II–V data, and the catalog now includes 20 Kuva weapons.
- Added a Kuva conversion setting for Kuva weapons: choose the source damage type and percentage to convert into a Kuva damage bucket (VERIFY_WIKI — exact in-game conversion values and Kuva resistance interactions are not modeled). The setting is stored per weapon build and active state.
- Expanded coverage to 41 in-app self-tests and 32 standalone Node tests, including catalog integrity and Kuva conversion.
- Performance: replaced linear `W.find` weapon lookups with an id-map cache and precomputed lowercase search text for the weapon list; both caches are invalidated when a data bundle replaces the catalogs (`applyDataBundle`). No behavior change; coverage now 41 in-app self-tests and 33 standalone Node tests, including cache invalidation across bundle apply/restore.
- Reworked the Kuva weapon setting after research showed there is no Kuva damage type: it is now a **Progenitor bonus** for Kuva/Tenet/Coda weapons — choose an element and percentage (in-game rolls 25–60%) that adds that share of modded base damage as a separate, non-combining element (VERIFY_WIKI: exact placement and roll values unverified). The previous Kuva damage-bucket conversion was removed.
- Tau combinations (Bind/Marrow/Rend) now also trigger from **negative Riven Tau stats**, as long as the Tau stat is not less than -100% and the combined result stays positive; negative Tau now flows into the damage buckets instead of being dropped. Slash proc ticks already bypassed armor (`bypassArmor`), confirmed and covered by the existing DoT mitigation path.
- Coverage: 42 in-app self-tests and 34 standalone Node tests, including Progenitor non-combining behavior and negative-Riven-Tau combinations.
- Optimizer pool now supports **forbidding stat effects**, not just whole mods: toggle chips for Fire Rate, Reload Speed, Magazine, Multishot, Crit Chance/Damage, Status Chance/Duration, Flat Damage, Faction Damage, Weak Point Damage/Crit, Punch Through, Elemental and Physical Damage. Mods granting a forbidden stat (any nonzero value, including debuffs) are stripped from the optimizer base and never offered as candidates, in both the main-thread search and the serialized worker. Coverage: 43 in-app self-tests and 36 standalone Node tests, including stat matcher, pool integration, and serialized-worker enforcement.
- Optimizer can now **search for the best weapon in one category per run**: a Weapon search selector (current weapon only, Primary, Secondary, Melee, Arch-Gun, Arch-Melee) shortlists the top 8 category weapons by a fast surrogate score and fully optimizes each variant in both the main-thread search and the serialized worker, and an **Ignore Rivens** option strips Riven slots/entries from the base and bars Rivens from candidates. Finalist keys now include the weapon id so results from different weapons no longer collide; results show the weapon name and CSV export gained a Weapon column. Riven comparison applies to current-weapon searches only. Coverage: 44 in-app self-tests and 39 standalone Node tests, including weapon-base/exilus helper, riven stripping, and serialized-worker category search.
- Fixed weapon-search result ranking: the fast surrogate score diverges from the full simulator by up to ~20x depending on the build (its DoT estimate and lack of reload downtime misrank weapons, e.g. it overvalued Kuva Tonkor ~5x and recommended it over Felarx). Weapon-category searches now full-simulate each shortlisted weapon's best build and rank the results by that full-simulation score in both the worker and the main-thread fallback, so displayed results match the calculator's own simulation. Current-weapon searches keep the previous finalist funnel. Coverage: 40 standalone Node tests, including full-sim ranking consistency and a Kuva Tonkor/Felarx regression case.
- Weapon search now handles **weapon arcanes correctly**: swapping weapons resets an arcane that isn't eligible for the new weapon's class (previously the base arcane was carried over unchecked, so e.g. a Secondary arcane could appear on Primary results), and weapon-category searches now always optimize the arcane per weapon — each result gets the best class-eligible arcane even when "Lock Arcane" is checked (the lock only applies to current-weapon searches, since a locked arcane cannot apply across weapon classes). Coverage: 42 standalone Node tests, including arcane class-eligibility on weapon swaps and locked-arcane weapon searches.
- Optimizer results count is now **selectable (Top 5/10/25/50/100)** instead of a fixed 5, in both the worker and the main-thread fallback (finalist pool caps scale with the requested count; weapon-category searches fill the list from each shortlisted weapon's best build plus the best remaining builds). Result boxes now **label the ranking metric** on every entry and show the 15s sustained DPS alongside when ranking by another metric — the default metric is 2s Burst DPS, which can make later-ranked weapons show higher sustained damage and look inconsistent. Coverage: 43 standalone Node tests, including result-count honored with full-sim ranking consistency.
- Result boxes now read **"Rank #N: <value> DPS"** (e.g. "Rank #1: 295.38M DPS") instead of "#N <value>", so the rank number no longer visually merges with the damage value; TTK results read "Rank #N: <seconds>s TTK".
- Removed the optimizer's **"Lock Helminth choices" option and Helminth toggling entirely**: the optimizer no longer creates variants with flipped Helminth flags (e.g. suggesting Roar unequipped on Saryn, which is not possible in-game once a power is absorbed) and no longer offers per-buff Helminth exclude checkboxes. Your current Helminth choices are always kept exactly as set in the Buffs tab. Coverage: 43 standalone Node tests.
- Optimizer now accounts for **Progenitor bonuses and Incarnon evolutions** in weapon-category searches: Kuva/Tenet/Coda weapon variants are evaluated at the **maximum in-game Progenitor bonus (60%)** with the **best element chosen per weapon** (swept during the search, since element choice interacts with mod synergy), and Incarnon weapons are evaluated **fully evolved** (every evo tier at its maximum row) instead of evo index 0 ("None"). Previously these carried over as 0%/None from the base build, undervaluing special weapons — e.g. an empty Kuva Tonkor variant scored 114 sus15 at 0% vs 419 at 60%. Current-weapon searches keep your actual per-weapon settings. Coverage: 44 standalone Node tests, including max-progenitor/full-evo helper and per-result assertions.

Unverified mechanics remain labeled `VERIFY_WIKI` or behind explicit toggles. Frozen movement/duration and post-thaw behavior, exact random proc order, multi-enemy spread, and the enemy 0.1s gate duration are not claimed as fully modeled.
