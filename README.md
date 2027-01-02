# Warframe DPS Calc

A single-file HTML weapon DPS simulator for Warframe. No build step, no server — just open `Warframe_DPS_Calc.html` in a browser.

## Features

- **Weapon DPS simulation** — 2s burst and 120s sustained DPS with DoT-aware status simulation
- **Full weapon catalog** — 423 weapons across Primary, Secondary, Melee, Arch-Gun and Arch-Melee classes, with per-attack modes; Kuva weapons include a configurable Kuva conversion (damage type + %, VERIFY_WIKI)
- **Mod builder** — equip up to 8 mods, arcane, and exilus for any weapon; incompatible mods and Rivens are ignored
- **Mod search** — type full names, categories, or stats to list every compatible mod and equip it directly
- **Ammo efficiency** — included in magazine/reload timing and raw sheet sustained DPS
- **Critical tiers and armor** — higher critical tiers are included, and enemy armor uses the post–Jade Shadows square-root damage-reduction curve
- **Tau combinations** — verified single physical mod + Tau mod combinations produce Bind, Marrow or Rend for existing nonzero physical components; multi-physical ordering, newly introduced IPS components and utility effects are not modeled
- **Incarnon evolutions** — select every available Evo II–V perk; conditional or variant-dependent effects are identified as unmodeled
- **Arcane limitations** — conditional and utility Arcanes remain selectable, with hints identifying effects that are not scored
- **📷 Screenshot import** — upload an in-game screenshot and OCR auto-detects equipped mods, arcane, and exilus (client-side via Tesseract.js, works offline after first load)
- **📷 Riven import** — upload a screenshot of a Riven's stats to auto-fill the riven builder
- **Buffs & augments** — tick Warframe abilities and augments; strength-scaled values use Ability Strength
- **🧬 Helminth** — tick the helminth checkbox only on subsumable abilities to use their subsumed value and Ability Strength scaling; non-subsumable abilities and passives do not show the checkbox
- **💾 Saved weapons** — save and load complete weapon setups, including mods, Rivens, arcane/exilus, active buffs, Helminth flags, enemy settings, and simulation settings
- **💾 Save sets** — save/load Warframe buff + arcane + exilus + helminth configurations
- **Rivens** — build custom Rivens with positive/negative stats; only one Riven can be equipped per weapon, with manual replacement and import/optimizer sanitization
- **Compare** — snapshot and compare multiple builds side by side
- **Enemy presets** — faction-specific targets with armor, resistances, and vulnerabilities
- **Data Sync** — versioned embedded catalogs, JSON import/export, DE Public Export and clean-mirror previews, and bundled reset
- **Layered TTK** — Overguard, Shield and Health timing with Steel Path and selectable mission deviations
- **Build Optimizer** — cancellable heuristic search with locks, compatibility filters, tri-state mod pool cards (any/included/excluded), per-stat effect forbids (e.g. no Fire Rate or Faction Damage mods), per-category weapon search, and optional synthetic best/worst-case Riven candidates (2p1n/3p1n); Apply/Compare actions
- **Regression tests** — 44 in-app self-tests, 48 standalone Node tests, golden fixture export, Baseline Diff, and a standalone `tests.mjs` suite
- **Offline build sharing** — compressed `#b=` URL-hash build links with a plain-payload fallback
- **Optimizer worker and pools** — inline Blob Worker search, candidate-specific status checks, mod pools, per-buff Helminth choices, locked-Riven comparison, and CSV export
- **Build ranks and compact Compare** — per-mod rank selectors, complete build configs, KPI summaries, downsampled curves, and on-demand Compare re-simulation

## Tests

Run the standalone suite from this directory with Node.js 22 or newer:

```sh
node --test tests.mjs
```

The HTML Math Inspector also provides **Run Self-Tests**, **Copy Golden Fixture JSON**, and **Export tests.mjs**.

## Developer docs

- [AGENTS.md](AGENTS.md) — repo map, invariants, and verification commands for coding agents.
- [HANDOVER.md](HANDOVER.md) — time-stamped status and next steps for a new chat.

## Usage

1. Open `Warframe_DPS_Calc.html` in any modern browser
2. Select a weapon, equip mods, tick buffs
3. Use **Save Weapon** in the Builder to save or reload a complete setup
4. View DPS graphs and KPIs

## Notes

- Buffs tagged **NOT SUPPORTED** are not modelled by the calculator (conditional or non-DPS effects)
- Buffs tagged **VERIFY_WIKI** have values that haven't been verified against the wiki
- Native and Helminth values can differ where separate values are modeled; otherwise 100% Ability Strength makes manual and scaled values identical
- First-time OCR use downloads ~15MB (cached by the browser afterward)
