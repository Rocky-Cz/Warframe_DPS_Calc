# Agent guide

## What this repository is

`Warframe_DPS_Calc` is a single-file, offline Warframe DPS calculator. Open `Warframe_DPS_Calc.html` directly in a browser. There is no build step, server, package manifest, or new runtime dependency. Keep it that way.

GitHub repository: `Rocky-Cz/Warframe_DPS_Calc`. The `gh` CLI is authenticated in the coding sandbox.

## File and code map

| Path | Purpose |
|---|---|
| `Warframe_DPS_Calc.html` | The complete app: inline CSS/HTML/JavaScript, catalogs, state, simulation, UI, OCR/import, optimizer, and tests. |
| `tests.mjs` | Standalone Node 22+ regression suite using `vm` with mocked browser globals. This is the source file for the embedded test copy. |
| `README.md` | User-facing features, usage, and test command. |
| `CHANGELOG.md` | Reference math deltas and release notes. |
| `AGENTS.md` | This repo map and engineering guide. |
| `HANDOVER.md` | Time-stamped status and next steps for a new chat. |

Use function/section names rather than line numbers; the HTML is large and lines move.

### HTML landmarks

- Catalogs and data: `W`, `M`, `ARCANES`, `DEFAULT_BUFFS`, `INCARNON_EVOS`, `DATA_BUNDLE`.
- State and persistence: `state`, `captureActiveState()`, `restoreActiveState()`, `saveState()`, `loadState()`, `captureWeaponBuild()`, `restoreWeaponBuild()`.
- Damage and defense: `computeBuildStats()`, `simulateBuild()`, `createDefenseTracker()`.
- Mod compatibility: `compatMods()`, `exclusiveGroupForModId()`, `filterExclusiveMods()`.
- Riven invariant: `isRivenSlotId()`, `validRivenSlotIds()`, `sanitizeRivenSlots()`, `rivenSlotConflict()`, `sanitizeSnapshotRivenSlots()`.
- UI: `renderWeaponControls()`, `renderModSlots()`, `renderBuffsTab()`, `renderCompareTab()`.
- Optimizer: `optimizerCandidates()`, `optimizerWorkerMain()`, `optimizerWorkerSource()`.
- Import/OCR: `handleImportFile()`, `processScreenshotForMods()`, `processRivenScreenshot()`.
- Tests and boot: `SELFTEST_CASES`, `STANDALONE_TESTS_SOURCE`, `runSelfTests()`, `// 15. WIRE EVENTS & INIT`.

## Invariants to preserve

- The app remains one self-contained HTML file and works offline. Do not add a framework, build step, server, or dependency for a small fix.
- A build has at most one valid `rv:` entry across its eight mod slots. Manual equipping replaces the previous Riven; imports, restores, calculation, and both optimizer candidate generators sanitize or reject additional Rivens.
- Preserve standard mod exclusive groups, optimizer locks, locked-Riven comparison, and the existing behavior for incompatible standard mods.
- Keep unverified mechanics labeled `VERIFY_WIKI` or behind explicit toggles. Do not claim full Frozen post-thaw modeling, exact random proc order, multi-enemy spread, or a verified enemy shield-gate duration.
- If `tests.mjs` changes, regenerate `STANDALONE_TESTS_SOURCE` in the HTML so it exactly matches the file. Update test counts in README, patch notes, and changelog when coverage changes.

## Verification

From the repository root:

```sh
node --test tests.mjs
git diff --check
```

The HTML Math Inspector also runs the in-app self-tests. Current coverage is 37 in-app tests and 27 standalone tests; confirm the counts rather than assuming them after adding tests.

For a JavaScript syntax check, extract the last inline script and run `node --check` on the extracted file. Browser automation and jsdom are not available in the sandbox; use the existing Node `vm` mocks for smoke tests.

## Delivery

Create a `vibe/<short-slug>-75cdaa` branch from the latest `origin/main`, stage only intended files, and open a draft pull request unless the user requests otherwise. Do not merge or modify merged PRs without explicit approval. Read `HANDOVER.md` for the latest recorded status, but fetch and check GitHub before acting because it can become stale.
