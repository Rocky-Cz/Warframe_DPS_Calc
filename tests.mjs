import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const htmlPath = process.env.WARFRAME_HTML || new URL('./Warframe_DPS_Calc.html', import.meta.url);
const html = fs.readFileSync(htmlPath, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length, 'inline calculator script not found');

function makeElement(tag = 'div') {
  const el = {
    tagName: tag.toUpperCase(), style: {}, dataset: {}, children: [], options: [], files: [],
    value: '', checked: false, disabled: false, hidden: false, textContent: '', _innerHTML: '',
    classList: {add() {}, remove() {}, toggle() {}, contains() { return false; }},
    setAttribute(k, v) { this[k] = v; }, getAttribute(k) { return this[k]; },
    addEventListener() {}, removeEventListener() {}, appendChild(c) { this.children.push(c); return c; },
    removeChild() {}, remove() {}, click() {}, focus() {}, blur() {},
    querySelectorAll() { return []; }, querySelector() { return makeElement(); },
    getContext() { return new Proxy({measureText() { return {width: 10}; }}, {
      get(target, prop) { return prop in target ? target[prop] : () => {}; },
      set(target, prop, value) { target[prop] = value; return true; }
    }); },
    getBoundingClientRect() { return {width: 800, height: 400, left: 0, top: 0}; },
    closest() { return null; }, contains() { return false; }
  };
  Object.defineProperty(el, 'innerHTML', {get() { return this._innerHTML; }, set(value) { this._innerHTML = String(value); this.children = []; }});
  el.parentElement = {hidden: false, style: {}, querySelectorAll() { return []; }};
  return el;
}

const document = {
  elements: {},
  getElementById(id) { if (!this.elements[id]) this.elements[id] = makeElement(); return this.elements[id]; },
  querySelectorAll() { return []; }, querySelector() { return makeElement(); },
  createElement(tag) { return makeElement(tag); }, body: makeElement('body'), documentElement: makeElement('html')
};
const store = new Map();
const context = {
  console, document, navigator: {language: 'en-US', clipboard: {writeText: async () => {}}},
  localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear()},
  sessionStorage: {getItem: () => null, setItem() {}, removeItem() {}},
  location: {href: 'https://example.test/', hash: ''}, history: {replaceState() {}},
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  URL, Blob, TextEncoder, TextDecoder, atob, btoa, performance,
  fetch: async () => { throw new Error('network disabled in tests'); },
  alert() {}, confirm: () => true, requestAnimationFrame: cb => setTimeout(cb, 0), cancelAnimationFrame: clearTimeout,
  getComputedStyle: () => ({getPropertyValue: () => ''})
};
context.window = context; context.globalThis = context; context.self = context;
vm.createContext(context);
vm.runInContext(scripts.at(-1)[1], context, {filename: 'Warframe_DPS_Calc.inline.js'});
vm.runInContext(`globalThis.__testApi = {
  criticalTierChances, criticalExpectedTier, criticalColorForTier, enemyArmorDamageReduction,
  slashTickRaw, blastDetonationRaw, quantize16, computeBuildStats, simulateBuild,
  createDefenseTracker, selfTestSnapshot, dataBundleForExport, normalizeDataBundle,
  diffDataBundles, fxShort, parseRivenStatsFromText, optimizerActivationAllowed, runSelfTests,
  weakpointCriticalAverage, recordsToDataBundle, getWeapon, optimizerFastScore,
  optimizerCandidates, optimizerSnapshotStatus, eligibleWeaponArcanes, encodeSharedBuild, decodeSharedBuild,
  state, optimizerPool, sanitizeRivenSlots, validRivenSlotIds, restoreWeaponBuild, captureWeaponBuild, optimizerWorkerSource,
  optimizerPoolState, cycleOptimizerPoolState, W, INCARNON_EVOS, applyDataBundle,
  modViolatesForbiddenStats, optimizerPoolAllows, getModOrRiven,
  optimizerWeaponBase, optimizerStripRivens, syntheticRivensForWeapon, synthRivenClassIndex,
  parseSyntheticRivenSelect, optimizerAssignSlot, SYNTH_RIVEN_RECORDS, optimizerMaxEvos
};`, context);
const api = context.__testApi;
const close = (actual, expected, epsilon = 1e-8) => assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected}`);

function critSnapshot(cc, vigilante = false, headcrit = true) {
  const mode = api.getWeapon('/W/BratonPrime').a[2];
  const rv = {id: 'crit', wId: '/W/BratonPrime', name: 'crit', pos: [
    {stat: 'flatCC', val: (cc - mode.cc) * 100},
    {stat: 'flatCd', val: (3 - mode.cm) * 100}
  ]};
  return api.selfTestSnapshot({
    wId: '/W/BratonPrime', modeIdx: 2, slots: ['rv:crit'], rivens: [rv], weakpoint: true,
    enemyId: headcrit ? 'corrupted_hg' : 'corpus_tech', enemyLvl: 1, steelPath: false,
    exilusId: vigilante ? 'vigilante_supplies' : 'none', vigilante, fullBuffs: false, startStacksPct: 0
  });
}

function beamSnapshot(wId, modeIdx, ms, toggle, mods = []) {
  const slots = [...mods], rivens = [];
  if (ms === 2) {
    slots.push('rv:ms');
    rivens.push({id: 'ms', wId, name: 'ms', pos: [{stat: 'ms', val: 100}]});
  }
  return api.selfTestSnapshot({
    wId, modeIdx, slots, rivens, beamMsSquared: toggle, enemyId: 'grineer_hg', enemyLvl: 9999,
    steelPath: false, fullBuffs: false, startStacksPct: 0
  });
}

function rivenFixture(id, value = 100, wId = '/W/BratonPrime') {
  return {id, wId, name: id, pos: [{stat: 'dmg', val: value}]};
}

function rivenIds(slots) {
  return slots.filter(id => typeof id === 'string' && id.startsWith('rv:'));
}

test('critical tier probabilities and colors', () => {
  close(api.criticalExpectedTier(0.25), 0.25);
  close(api.criticalExpectedTier(1.5), 1.5);
  close(api.criticalExpectedTier(2), 2);
  close(api.criticalExpectedTier(2.5), 2.5);
  close(api.criticalExpectedTier(3.5), 3.5);
  assert.equal(api.criticalColorForTier(1), 'yellow');
  assert.equal(api.criticalColorForTier(2), 'orange');
  assert.equal(api.criticalColorForTier(3), 'red');
});

test('critical tier probability table', () => {
  const tiers = api.criticalTierChances(1.25);
  assert.equal(tiers.length, 2);
  close(tiers[0].chance, 0.75);
  close(tiers[1].chance, 0.25);
});

test('full simulation exposes layered TTK results', () => {
  const sim = api.simulateBuild(api.selfTestSnapshot());
  assert.ok(sim.ttkLayers);
  assert.ok(Array.isArray(sim.hitSequence));
  assert.ok(Object.hasOwn(sim, 'ttk'));
});

test('enemy armor DR curve including exceptional armor', () => {
  close(api.enemyArmorDamageReduction(0), 0);
  close(api.enemyArmorDamageReduction(300), 0.3);
  close(api.enemyArmorDamageReduction(2700), 0.9);
  close(api.enemyArmorDamageReduction(3000), 0.9);
  close(api.enemyArmorDamageReduction(3000, true), 3000 / 3300);
  const snap = api.selfTestSnapshot({enemyId: 'grineer_hg', enemyLvl: 9999, steelPath: false});
  close(api.computeBuildStats(snap, {rampFrac: 1}).enemy.dr, 0.9);
  assert.ok(api.computeBuildStats({...snap, allowUncappedArmor: true}, {rampFrac: 1}).enemy.dr > 0.9);
});

test('Slash and Blast raw tick formulas', () => {
  close(api.slashTickRaw(200, 2), 140);
  close(api.blastDetonationRaw(10, 200), 600);
});

test('1/32 quantization', () => {
  close(api.quantize16(10.4, 32), 10);
  close(api.quantize16(10.6, 32), 11);
});

test('GunCO additive and multiplicative buckets', () => {
  const snap = api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2, slots: ['/M/GalvanizedAptitude'], arcaneId: 'none'});
  const additive = api.computeBuildStats(snap, {rampFrac: 1, activeStatusTypes: 2});
  const multiplicative = api.computeBuildStats({...snap, guncoMode: 'multiplicative'}, {rampFrac: 1, activeStatusTypes: 2});
  close(additive.guncoBonus, 1.6); close(additive.baseDmgBucket, 2.6);
  close(multiplicative.baseDmgBucket, 1); close(multiplicative.multGunCO, 2.6);
});

test('IPS distribution and multishot', () => {
  const base = api.computeBuildStats(api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2}), {rampFrac: 1});
  close(Object.values(base.resistWeightedShares).reduce((a, b) => a + b, 0), 1);
  close(Object.values(base.out).reduce((a, b) => a + b, 0), base.moddedBaseShot);
  const modded = api.computeBuildStats(api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2, slots: ['/M/SplitChamber']}), {rampFrac: 1});
  close(modded.msFinal, modded.baseMs * 1.9);
});

test('TTK layer order', () => {
  const tracker = api.createDefenseTracker({hp: 100, shield: 50, overguard: 20});
  tracker.add(30, {t: 1, type: 'direct', overguardAmount: 30});
  const result = tracker.result();
  close(result.ttkLayers.overguard.remaining, 0);
  close(result.ttkLayers.shield.remaining, 40);
  close(result.ttkLayers.health.remaining, 100);
});

test('Toxin bypass and weakpoint gate bypass', () => {
  const tracker = api.createDefenseTracker({hp: 100, shield: 50, overguard: 0}, {shieldGate: true});
  tracker.add(50, {t: 1, type: 'direct', overguardAmount: 50});
  tracker.add(20, {t: 1.05, type: 'toxin', overguardAmount: 20});
  tracker.add(10, {t: 1.06, type: 'direct', overguardAmount: 10});
  tracker.add(10, {t: 1.07, type: 'direct', weakpoint: true, overguardAmount: 10});
  close(tracker.result().ttkLayers.health.remaining, 88.5);
});

test('data bundle round trip', () => {
  const bundle = api.dataBundleForExport();
  const normalized = api.normalizeDataBundle(bundle);
  const diff = api.diffDataBundles(bundle, normalized);
  assert.equal(normalized.schemaVersion, 1);
  assert.equal(diff.weapons.added.length, 0);
  assert.ok(Object.hasOwn(diff, 'arcanes'));
});

test('number formatting carries into next unit', () => {
  assert.equal(api.fxShort(999.6), '1.0K');
  assert.equal(api.fxShort(999950), '1.00M');
});

test('Murmur OCR alias', () => {
  const parsed = api.parseRivenStatsFromText('Dmg vs Murmur +55%');
  assert.equal(parsed.pos.length, 1);
  assert.equal(parsed.pos[0].stat, 'fac_Murmur');
});

test('optimizer activation compatibility', () => {
  const sim = {totals: {toxin: 0, toxic_lash: 0}, finalCalc: {shares: {}}};
  assert.equal(api.optimizerActivationAllowed({requiresStatus: 'toxin'}, sim), false);
  sim.totals.toxin = 1;
  assert.equal(api.optimizerActivationAllowed({requiresStatus: 'toxin'}, sim), true);
});

test('weakpoint headcrit tiers and Vigilante through computeBuildStats', () => {
  const expected = [3.5, 6, 8, 10, 12, 14];
  [0.5, 1, 1.5, 2, 2.5, 3].forEach((cc, index) => {
    close(api.computeBuildStats(critSnapshot(cc), {rampFrac: 1}).weakpointAvgCrit, expected[index]);
  });
  close(api.computeBuildStats(critSnapshot(1, true), {rampFrac: 1}).weakpointAvgCrit, 6.2);
  const nonHeadcrit = [2, 3, 4, 5, 6, 7];
  [0.5, 1, 1.5, 2, 2.5, 3].forEach((cc, index) => {
    close(api.computeBuildStats(critSnapshot(cc, false, false), {rampFrac: 1}).weakpointAvgCrit, nonHeadcrit[index]);
  });
});

test('layer-neutral cascade and simulated viral Overguard state', () => {
  const tracker = api.createDefenseTracker({hp: 1000, shield: 30, overguard: 20});
  tracker.add(42.5, {t: 1, type: 'impact', healthAmount: 42.5, shieldAmount: 50, overguardAmount: 100});
  const layers = tracker.result().ttkLayers;
  close(layers.overguard.remaining, 0);
  close(layers.shield.remaining, 0);
  close(layers.health.remaining, 991.5);
  const sim = api.simulateBuild(api.selfTestSnapshot({
    wId: '/W/BratonPrime', modeIdx: 2, slots: [], enemyId: 'grineer_hg', enemyLvl: 9999,
    steelPath: false, overguard: true, prePrimed: true
  }));
  close(sim.peakViralStacks, 10);
  assert.ok(sim.ttkLayers.overguard.initial > 0);
  assert.ok(sim.hitSequence.some(hit => hit.layer === 'overguard'));
});

test('shield gate mitigates the next 0.1s tick only', () => {
  const tracker = api.createDefenseTracker({hp: 100, shield: 10, overguard: 0}, {shieldGate: true});
  for (const t of [1, 1.1, 1.2]) tracker.add(10, {t, type: 'direct', healthAmount: 10, shieldAmount: 10, overguardAmount: 10});
  const hits = tracker.result().hitSequence.filter(hit => hit.layer === 'health');
  assert.equal(hits.length, 2);
  close(hits[0].t, 1.1); close(hits[0].amount, 0.5);
  close(hits[1].t, 1.2); close(hits[1].amount, 10);
});

test('wrapped Public Export JSON hygiene and downgrade warning', () => {
  const mod = (name, extra = {}) => ({name, compat: 'Rifle', upgradeEntries: [{tag: 'Damage vs Sentients', upgradeValue: 0.55}], ...extra});
  const bundle = api.recordsToDataBundle({
    ExportWeapons: [
      {name: 'Braton Prime', gamePatch: '44.0.0', damagePerShot: {dt_impact: 999}, behaviours: [{name: 'Normal Attack', damagePerShot: {dt_impact: 10}, fireRate: 9.58}]},
      {name: 'Lex Prime', damagePerShot: {dt_impact: 999}, behaviours: []}
    ],
    ExportUpgrades: {
      valid: mod('Valid Rifle Mod'),
      starter: mod('Starter Mod', {isStarter: true}),
      frivolous: mod('Frivolous Mod', {isFrivilous: true}),
      codex: mod('Codex Excluded', {excludeFromCodex: true})
    }
  }, 'wrapped mock');
  assert.equal(bundle.catalogs.API_MODS.length, 1);
  close(bundle.catalogs.API_MODS[0].s.fac.Sentient, 0.55);
  const braton = bundle.catalogs.W.find(weapon => weapon.id === '/W/BratonPrime');
  close(braton.a.find(mode => mode.n === 'Normal Attack').d.impact, 10);
  const lex = bundle.catalogs.W.find(weapon => weapon.id === '/W/LexPrime');
  assert.notEqual(lex.a[0].d.impact, 999);
  assert.equal(bundle.gamePatch, '44.0.0');
  assert.ok(bundle.downgradeWarning);
});

test('beam M-squared DoT scaling on reference beam weapons', () => {
  for (const [wId, modeIdx, mods] of [['/W/Torid', 0, []], ['/W/KuvaNukor', 0, ['/M/PathogenRounds']]]) {
    const base = api.simulateBuild(beamSnapshot(wId, modeIdx, 1, false, mods));
    const linear = api.simulateBuild(beamSnapshot(wId, modeIdx, 2, false, mods));
    const squared = api.simulateBuild(beamSnapshot(wId, modeIdx, 2, true, mods));
    close(linear.totals.toxin / base.totals.toxin, 2, 1e-6);
    close(squared.totals.toxin / base.totals.toxin, 4, 1e-6);
  }
  const base = api.simulateBuild(beamSnapshot('/W/Ocucor', 0, 1, false, ['/M/PathogenRounds']));
  const linear = api.simulateBuild(beamSnapshot('/W/Ocucor', 0, 2, false, ['/M/PathogenRounds']));
  const squared = api.simulateBuild(beamSnapshot('/W/Ocucor', 0, 2, true, ['/M/PathogenRounds']));
  const linearRatio = linear.totals.toxin / base.totals.toxin;
  const squaredRatio = squared.totals.toxin / base.totals.toxin;
  assert.ok(linearRatio > 1.8 && squaredRatio > 3.5 && squaredRatio > linearRatio * 1.5);
});

test('optimizer ranks self-priming GunCO and checks candidate Toxin', () => {
  const base = api.selfTestSnapshot({wId: '/W/Ocucor', modeIdx: 0, slots: [], primerTypes: 0, arcaneId: 'none'});
  const galvanized = api.selfTestSnapshot({wId: '/W/Ocucor', modeIdx: 0, slots: ['/M/GalvanizedShot'], primerTypes: 0, arcaneId: 'none'});
  assert.ok(api.optimizerFastScore(galvanized, 'sus15') > api.optimizerFastScore(base, 'sus15'));
  const plain = api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2, slots: [], primerTypes: 0, arcaneId: 'none'});
  const toxin = api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2, slots: ['/M/InfectedClip'], primerTypes: 0, arcaneId: 'blight'});
  assert.equal(api.optimizerActivationAllowed({requiresStatus: 'toxin'}, null, plain), false);
  assert.equal(api.optimizerActivationAllowed({requiresStatus: 'toxin'}, null, toxin), true);
  assert.ok(!api.optimizerCandidates(plain, 'arcane', 0, 'sus15', null).includes('blight'));
  assert.ok(api.optimizerCandidates(toxin, 'arcane', 0, 'sus15', null).includes('blight'));
});

test('Overguard caps effective Cold stacks', () => {
  const sim = api.simulateBuild(api.selfTestSnapshot({
    wId: '/W/Ocucor', modeIdx: 0, slots: ['/M/DeepFreeze'], arcaneId: 'secondary_shiver',
    enemyId: 'grineer_hg', enemyLvl: 9999, steelPath: false, overguard: true, fullBuffs: true
  }));
  assert.ok(sim.peakColdStacks <= 4 + 1e-8);
});

test('offline shared-build hash round trip', async () => {
  const hash = await api.encodeSharedBuild();
  assert.ok(hash.startsWith('#b='));
  const build = await api.decodeSharedBuild(hash);
  assert.equal(typeof build.wId, 'string');
  assert.ok(Array.isArray(build.slots));
});

test('Riven calculation keeps one valid Riven and skips dangling entries', () => {
  const first = rivenFixture('unique-first', 100);
  const second = rivenFixture('unique-second', 300);
  const malformed = {id: 'unique-malformed', wId: '/W/BratonPrime', pos: null};
  const valid = api.validRivenSlotIds([first, second, malformed], '/W/BratonPrime');
  const sanitized = api.sanitizeRivenSlots(['rv:unique-malformed', 'rv:missing', 'rv:unique-first', 'rv:unique-second'], valid);
  assert.equal(JSON.stringify(sanitized), JSON.stringify([null, null, 'rv:unique-first', null]));
  const snapshot = slots => api.selfTestSnapshot({
    wId: '/W/BratonPrime', modeIdx: 2, slots, rivens: [first, second], arcaneId: 'none'
  });
  const base = api.computeBuildStats(snapshot([]), {rampFrac: 1});
  const one = api.computeBuildStats(snapshot(['rv:unique-first']), {rampFrac: 1});
  const both = api.computeBuildStats(snapshot(['rv:unique-first', 'rv:unique-second']), {rampFrac: 1});
  assert.notEqual(one.moddedBaseShot, base.moddedBaseShot);
  close(both.moddedBaseShot, one.moddedBaseShot);
  const secondOnly = api.computeBuildStats(snapshot(['rv:unique-second']), {rampFrac: 1});
  const recovered = api.computeBuildStats(snapshot(['rv:missing', 'rv:unique-second']), {rampFrac: 1});
  close(recovered.moddedBaseShot, secondOnly.moddedBaseShot);
});

test('saved and shared build restoration keeps only the first valid Riven', () => {
  const first = rivenFixture('restore-first', 100);
  const second = rivenFixture('restore-second', 300);
  api.state.rivens = [first, second];
  api.restoreWeaponBuild({
    wId: '/W/BratonPrime', modeIdx: 2,
    slots: ['rv:restore-first', 'rv:restore-second'], rivens: [first, second]
  });
  const captured = api.captureWeaponBuild();
  assert.equal(JSON.stringify(rivenIds(captured.slots)), JSON.stringify(['rv:restore-first']));
  assert.equal(JSON.stringify(captured.rivens.map(riven => riven.id)), JSON.stringify(['restore-first']));
  api.state.rivens = [second];
  api.restoreWeaponBuild({
    wId: '/W/BratonPrime', modeIdx: 2,
    slots: ['rv:restore-first', 'rv:restore-second'], rivens: [second]
  });
  const recovered = api.captureWeaponBuild();
  assert.equal(JSON.stringify(rivenIds(recovered.slots)), JSON.stringify(['rv:restore-second']));
  assert.equal(JSON.stringify(recovered.rivens.map(riven => riven.id)), JSON.stringify(['restore-second']));
});

test('optimizer candidates cannot add a second Riven', () => {
  const first = rivenFixture('optimizer-first', 100);
  const second = rivenFixture('optimizer-second', 300);
  api.state.rivens = [first, second];
  api.optimizerPool.include.clear();
  api.optimizerPool.include.add('rv:optimizer-first');
  api.optimizerPool.include.add('rv:optimizer-second');
  const slots = Array(8).fill(null);
  slots[1] = 'rv:optimizer-first';
  const snap = api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2, slots, rivens: [first, second]});
  const otherSlot = api.optimizerCandidates(snap, 'slot', 0, 'sus15', null);
  assert.ok(!otherSlot.includes('rv:optimizer-second'));
  const currentRivenSlot = api.optimizerCandidates(snap, 'slot', 1, 'sus15', null);
  assert.ok(currentRivenSlot.includes('rv:optimizer-second'));
  api.optimizerPool.include.clear();
});

test('serialized optimizer worker keeps Rivens unique', () => {
  const first = rivenFixture('worker-first', 100);
  const second = rivenFixture('worker-second', 300);
  const slots = Array(8).fill(null);
  slots[1] = 'rv:worker-first';
  const base = api.selfTestSnapshot({wId: '/W/BratonPrime', modeIdx: 2, slots, rivens: [first, second], arcaneId: 'none'});
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({textContent: scripts.at(-1)[1]});
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: {postMessage(message) { messages.push(message); }}, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, {filename: 'optimizer-worker.js'});
  workerContext.self.onmessage({data: {
    base, metric: 'sus15',
    locks: {slots: [false, false, true, true, true, true, true, true], arcane: true, exilus: true, compareRiven: false},
    pool: {include: ['rv:worker-first', 'rv:worker-second'], exclude: []}
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  for (const result of final.results) assert.ok(rivenIds(result.snap.slots).length <= 1);
});

test('optimizer pool tri-state cycling', () => {
  const id = '/M/GalvanizedAptitude';
  api.optimizerPool.include.clear();
  api.optimizerPool.exclude.clear();
  assert.equal(api.optimizerPoolState(id), 'default');
  assert.equal(api.cycleOptimizerPoolState(id), 'included');
  assert.equal(api.cycleOptimizerPoolState(id), 'excluded');
  assert.equal(api.cycleOptimizerPoolState(id), 'default');
  api.optimizerPool.include.add(id);
  api.optimizerPool.exclude.add(id);
  assert.equal(api.optimizerPoolState(id), 'excluded');
  api.optimizerPool.include.clear();
  api.optimizerPool.exclude.clear();
});

test('optimizer candidates never offer excluded mods', () => {
  const id = '/M/GalvanizedAptitude';
  api.optimizerPool.include.clear();
  api.optimizerPool.exclude.clear();
  const slots = Array(8).fill(null);
  slots[0] = id;
  const snap = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots, arcaneId: 'none' });
  api.optimizerPool.exclude.add(id);
  for (let index = 0; index < 8; index++) {
    assert.ok(!api.optimizerCandidates(snap, 'slot', index, 'sus15', null).includes(id), `excluded mod offered in slot ${index + 1}`);
  }
  api.optimizerPool.exclude.clear();
  assert.ok(api.optimizerCandidates(snap, 'slot', 0, 'sus15', null).includes(id));
});

test('serialized optimizer worker strips excluded mods from base and results', () => {
  const id = '/M/GalvanizedAptitude';
  const slots = Array(8).fill(null);
  slots[0] = id;
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots, arcaneId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15',
    locks: { slots: [true, true, true, true, true, true, true, true], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [id] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  for (const result of final.results) assert.ok(!result.snap.slots.includes(id), 'excluded mod present in worker result');
});

test('weapon catalog integrity and special weapon coverage', () => {
  const ids = new Set();
  const names = new Set();
  for (const w of api.W) {
    assert.ok(!ids.has(w.id), `duplicate weapon id ${w.id}`);
    ids.add(w.id);
    const norm = w.n.toLowerCase().replace(/[^a-z0-9]/g, '');
    assert.ok(!names.has(norm), `duplicate weapon name ${w.n}`);
    names.add(norm);
    assert.ok(Array.isArray(w.a) && w.a.length > 0, `${w.id} has no modes`);
    assert.ok(w.a[0].sp > 0, `${w.id} has invalid fire rate`);
    for (const mode of w.a) assert.ok(mode.d && Object.keys(mode.d).length > 0, `${w.id} mode ${mode.n} has no damage`);
  }
  assert.ok(api.W.length >= 400, `expected an expanded catalog, got ${api.W.length} weapons`);
  for (const id of Object.keys(api.INCARNON_EVOS)) {
    assert.ok(api.W.some(w => w.id === id), `Incarnon weapon ${id} missing from catalog`);
  }
  assert.ok(api.W.filter(w => /kuva/i.test(w.n)).length >= 20, 'expected at least 20 Kuva weapons');
});

test('progenitor bonus adds a non-combining elemental share', () => {
  const base = api.selfTestSnapshot({ wId: '/W/TenetArcaPlasmor', modeIdx: 0, slots: [], arcaneId: 'none', progenitorElement: 'viral', progenitorPct: 0 });
  const boosted = api.selfTestSnapshot({ wId: '/W/TenetArcaPlasmor', modeIdx: 0, slots: [], arcaneId: 'none', progenitorElement: 'viral', progenitorPct: 25 });
  const baseCalc = api.computeBuildStats(base, { rampFrac: 1 });
  const boostCalc = api.computeBuildStats(boosted, { rampFrac: 1 });
  const sum = calc => Object.values(calc.out).reduce((a, b) => a + b, 0);
  close(boostCalc.out.viral - (baseCalc.out.viral || 0), sum(baseCalc) * 0.25, 1e-6);
  close(sum(boostCalc), sum(baseCalc) * 1.25, 1e-6);
  assert.ok(boostCalc.out.radiation > 0, 'innate radiation missing');
  const newKeys = Object.keys(boostCalc.out).filter(k => !(k in baseCalc.out));
  assert.deepEqual(newKeys, ['viral'], 'progenitor element combined with innate damage instead of staying separate');
  const nonProgenitor = api.computeBuildStats(api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: [], arcaneId: 'none', progenitorElement: 'viral', progenitorPct: 50 }), { rampFrac: 1 });
  assert.ok(!nonProgenitor.out.viral, 'non-Progenitor weapon gained progenitor damage');
});

test('tau combinations also trigger from negative riven Tau down to -100%', () => {
  const tauRiven = value => ({ id: 'tau-riven', wId: '/W/BratonPrime', name: 'tau-riven', pos: [{ stat: 'tau', val: value }] });
  const snapshot = (slots, rivens) => api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots, rivens, arcaneId: 'none' });
  const positive = api.computeBuildStats(snapshot(['/M/CrashCourse', '/M/SensateRounds'], []), { rampFrac: 1 });
  assert.ok(positive.out.bind > 0, 'positive Tau + Impact did not produce Bind');
  assert.ok(!positive.out.tau, 'Tau bucket not consumed by Bind');
  const negative = api.computeBuildStats(snapshot(['/M/FangedFusillade', 'rv:tau-riven'], [tauRiven(-50)]), { rampFrac: 1 });
  assert.ok(negative.out.rend > 0, 'negative Riven Tau (-50%) did not produce Rend');
  assert.ok(!negative.out.tau, 'Tau bucket not consumed by Rend');
  const atLimit = api.computeBuildStats(snapshot(['/M/FangedFusillade', 'rv:tau-riven'], [tauRiven(-100)]), { rampFrac: 1 });
  assert.ok(!atLimit.out.rend, 'Riven Tau at -100% still produced Rend');
  assert.ok(atLimit.out.tau < 0, 'Tau bucket missing at -100% limit');
  const beyondLimit = api.computeBuildStats(snapshot(['/M/FangedFusillade', 'rv:tau-riven'], [tauRiven(-150)]), { rampFrac: 1 });
  assert.ok(!beyondLimit.out.rend, 'Riven Tau below -100% still produced Rend');
});

test('weapon lookup caches invalidate when a data bundle is applied', () => {
  const original = api.dataBundleForExport();
  const previousWId = api.state.wId;
  const minimal = {
    catalogs: {
      W: [{ id: '/W/CacheTest', n: 'Cache Test', c: 'Primary', t: 'Rifle', k: ['Rifle', 'PRIMARY'], tr: 'Auto', mag: 1, rl: 1, ms: 1, a: [{ n: 'Normal Attack', sp: 1, cc: 0.1, cm: 2, sc: 0.1, d: { impact: 1 } }] }],
      M: [], ARCANES: [], DEFAULT_BUFFS: [], INCARNON_EVOS: {}, API_MODS: []
    }
  };
  api.applyDataBundle(minimal, { persist: false, silent: true });
  assert.equal(api.getWeapon('/W/CacheTest').n, 'Cache Test');
  assert.equal(api.getWeapon('/W/BratonPrime').id, '/W/CacheTest', 'stale cached weapon returned after catalog replacement');
  api.applyDataBundle(original, { persist: false, silent: true });
  api.state.wId = previousWId;
  assert.equal(api.getWeapon('/W/BratonPrime').n, 'Braton Prime');
});

test('optimizer pool forbids mods by stat effect', () => {
  assert.ok(api.modViolatesForbiddenStats({ s: { fr: -0.2 } }, ['fr']));
  assert.ok(api.modViolatesForbiddenStats({ s: { fac: { Grineer: 0.3 } } }, ['fac']));
  assert.ok(api.modViolatesForbiddenStats({ s: { heat: 0.2 } }, ['element']));
  assert.ok(api.modViolatesForbiddenStats({ s: { slash: 1.8 } }, ['physical']));
  assert.ok(api.modViolatesForbiddenStats({ s: { dmg: 0.6 } }, ['dmg']));
  assert.ok(api.modViolatesForbiddenStats({ s: { flatDmg: 10 } }, ['dmg']));
  assert.ok(!api.modViolatesForbiddenStats({ s: { sc: 0.2 } }, ['fr']));
  assert.ok(!api.modViolatesForbiddenStats({ s: {} }, ['fr']));
  assert.ok(!api.modViolatesForbiddenStats(null, ['fr']));
  api.optimizerPool.include.clear();
  api.optimizerPool.exclude.clear();
  api.optimizerPool.forbidStats.length = 0;
  assert.ok(api.optimizerPoolAllows('/M/CriticalDelay'));
  api.optimizerPool.forbidStats.push('fr');
  assert.ok(!api.optimizerPoolAllows('/M/CriticalDelay'), 'fire-rate mod allowed while fr forbidden');
  assert.ok(api.optimizerPoolAllows('/M/BaneGrineer'), 'faction mod wrongly barred by fr');
  api.optimizerPool.forbidStats.length = 0;
  api.optimizerPool.forbidStats.push('fac');
  assert.ok(!api.optimizerPoolAllows('/M/BaneGrineer'), 'faction mod allowed while fac forbidden');
  assert.ok(api.optimizerPoolAllows('/M/CriticalDelay'), 'Critical Delay wrongly barred by fac');
  api.optimizerPool.forbidStats.length = 0;
});

test('serialized optimizer worker forbids mods with forbidden stats', () => {
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: Array(8).fill(null), arcaneId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15',
    locks: { slots: [false, false, false, false, false, false, false, false], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [], forbidStats: ['fr'] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  assert.ok(final.results.some(result => result.snap.slots.some(id => id)), 'worker results contain no mods at all');
  for (const result of final.results) {
    for (const id of result.snap.slots) {
      if (!id || id.startsWith('rv:')) continue;
      const mod = api.getModOrRiven(id);
      assert.ok(mod && !api.modViolatesForbiddenStats(mod, ['fr']), `result contains fire-rate mod ${id}`);
    }
  }
});

test('optimizer weapon base resets slots and keeps class-eligible exilus', () => {
  const base = api.selfTestSnapshot({
    wId: '/W/BratonPrime', modeIdx: 2,
    slots: ['/M/CriticalDelay', null, null, null, null, null, null, null],
    exilusId: 'vigilante_supplies', arcaneId: 'none'
  });
  const otherPrimary = api.W.find(w => w.c === 'Primary' && w.id !== '/W/BratonPrime');
  const kept = api.optimizerWeaponBase(base, otherPrimary);
  assert.equal(kept.wId, otherPrimary.id);
  assert.equal(kept.modeIdx, 0);
  assert.equal(JSON.stringify(kept.slots), JSON.stringify(Array(8).fill(null)));
  assert.equal(kept.exilusId, 'vigilante_supplies', 'Primary-eligible exilus dropped on a Primary weapon');
  const secondary = api.W.find(w => w.c === 'Secondary');
  const swapped = api.optimizerWeaponBase(base, secondary);
  assert.equal(swapped.wId, secondary.id);
  assert.equal(swapped.exilusId, 'none', 'Primary-only exilus kept on a Secondary weapon');
  assert.equal(base.wId, '/W/BratonPrime', 'helper mutated the input snapshot');
  assert.equal(base.exilusId, 'vigilante_supplies');
});

test('optimizer weapon base resets ineligible arcane for the new weapon class', () => {
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: Array(8).fill(null), arcaneId: 'deadhead', exilusId: 'none' });
  const otherPrimary = api.W.find(w => w.c === 'Primary' && w.id !== '/W/BratonPrime');
  assert.equal(api.optimizerWeaponBase(base, otherPrimary).arcaneId, 'deadhead', 'eligible Primary arcane dropped on a Primary weapon');
  const secondary = api.W.find(w => w.c === 'Secondary');
  assert.equal(api.optimizerWeaponBase(base, secondary).arcaneId, 'none', 'Primary arcane carried onto a Secondary weapon');
  const secondaryBase = api.selfTestSnapshot({ wId: '/W/LexPrime', modeIdx: 0, slots: Array(8).fill(null), arcaneId: 'secondary_deadhead', exilusId: 'none' });
  assert.equal(api.optimizerWeaponBase(secondaryBase, otherPrimary).arcaneId, 'none', 'Secondary arcane carried onto a Primary weapon');
  const otherSecondary = api.W.find(w => w.c === 'Secondary' && w.id !== '/W/LexPrime');
  assert.equal(api.optimizerWeaponBase(secondaryBase, otherSecondary).arcaneId, 'secondary_deadhead', 'eligible Secondary arcane dropped on a Secondary weapon');
});

test('weapon search picks a class-eligible best arcane per weapon even when arcane is locked', () => {
  const base = api.selfTestSnapshot({ wId: '/W/LexPrime', modeIdx: 0, slots: Array(8).fill(null), arcaneId: 'secondary_deadhead', exilusId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15', weaponScope: 'Primary',
    locks: { slots: [true, true, true, true, true, true, true, true], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  for (const result of final.results) {
    const w = api.getWeapon(result.snap.wId);
    assert.equal(w.c, 'Primary', `result weapon ${w.n} is not Primary`);
    assert.ok(api.eligibleWeaponArcanes(w).some(a => a.id === result.snap.arcaneId), `result arcane ${result.snap.arcaneId} is not eligible for ${w.n}`);
  }
  assert.ok(final.results.some(result => result.snap.arcaneId !== 'none' && result.snap.arcaneId !== 'secondary_deadhead'), 'no result received a proper Primary arcane despite the arcane lock');
});

test('optimizer weapon base assumes max progenitor and fully evolved Incarnon evos', () => {
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: Array(8).fill(null), arcaneId: 'none', progenitorElement: 'heat', progenitorPct: 0 });
  const kuva = api.W.find(w => /kuva/i.test(w.n));
  assert.equal(api.optimizerWeaponBase(base, kuva).progenitorPct, 60, 'Kuva weapon not assumed at max progenitor (60%)');
  const normal = api.W.find(w => w.c === 'Primary' && !/kuva|tenet|coda/i.test(w.n));
  assert.equal(api.optimizerWeaponBase(base, normal).progenitorPct, 0, 'non-Progenitor weapon gained progenitor pct');
  const incId = Object.keys(api.INCARNON_EVOS)[0];
  const iv = api.optimizerWeaponBase(base, api.getWeapon(incId));
  for (const tier of ['evo2', 'evo3', 'evo4', 'evo5']) {
    const rows = api.INCARNON_EVOS[incId][tier] || [];
    assert.equal(iv[tier + 'Idx'], Math.max(0, rows.length - 1), `${tier} not fully evolved for ${incId}`);
  }
});

test('optimizer strip rivens clears riven slots and entries only', () => {
  const riven = rivenFixture('strip-riven', 100);
  const base = api.selfTestSnapshot({
    wId: '/W/BratonPrime', modeIdx: 2,
    slots: ['/M/CriticalDelay', 'rv:strip-riven', null, null, null, null, null, null],
    rivens: [riven], arcaneId: 'none'
  });
  const stripped = api.optimizerStripRivens(base);
  assert.equal(stripped.slots[0], '/M/CriticalDelay');
  assert.equal(stripped.slots[1], null);
  assert.equal(stripped.rivens.length, 0);
  assert.equal(base.slots[1], 'rv:strip-riven', 'strip mutated the input slots');
  assert.equal(base.rivens.length, 1, 'strip mutated the input rivens');
});

test('serialized optimizer worker searches one weapon category without rivens', () => {
  const riven = rivenFixture('search-riven', 100);
  const slots = Array(8).fill(null);
  slots[1] = 'rv:search-riven';
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots, rivens: [riven], arcaneId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15', weaponScope: 'Secondary', ignoreRivens: true, maxSearchWeapons: 3,
    locks: { slots: [false, false, false, false, false, false, false, false], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  for (let index = 1; index < final.results.length; index++) {
    assert.ok(final.results[index - 1].score >= final.results[index].score, 'weapon search results not sorted by full-sim score');
  }
  for (const result of final.results) {
    assert.equal(api.getWeapon(result.snap.wId).c, 'Secondary', `result weapon ${result.snap.wId} is not Secondary`);
    assert.ok(!result.snap.slots.some(id => typeof id === 'string' && id.startsWith('rv:')), 'riven slot present despite ignoreRivens');
    const expected = Number(api.simulateBuild(result.snap).sus15) || 0;
    assert.ok(Math.abs(result.score - expected) <= 1e-6 * Math.max(1, Math.abs(expected)), `result score ${result.score} does not match full simulation ${expected}`);
  }
});

test('weapon search ranks by full simulation instead of the surrogate score', () => {
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: Array(8).fill(null), arcaneId: 'none', exilusId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15', weaponScope: 'Primary',
    locks: { slots: [false, false, false, false, false, false, false, false], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  for (let index = 1; index < final.results.length; index++) {
    assert.ok(final.results[index - 1].score >= final.results[index].score, 'weapon search results not sorted by full-sim score');
  }
  for (const result of final.results) {
    const expected = Number(api.simulateBuild(result.snap).sus15) || 0;
    assert.ok(Math.abs(result.score - expected) <= 1e-6 * Math.max(1, Math.abs(expected)), `result score ${result.score} does not match full simulation ${expected}`);
    const w = api.getWeapon(result.snap.wId);
    if (/kuva|tenet|coda/i.test(w.n)) {
      assert.equal(result.snap.progenitorPct, 60, `${w.n} result not at max progenitor`);
      assert.ok(['impact','puncture','slash','heat','cold','electricity','toxin','blast','radiation','gas','viral','corrosive','magnetic'].includes(result.snap.progenitorElement), `${w.n} result has invalid progenitor element`);
    }
    const evos = api.INCARNON_EVOS[w.id];
    if (evos) for (const tier of ['evo2', 'evo3', 'evo4', 'evo5']) {
      const rows = evos[tier] || [];
      assert.equal(result.snap[tier + 'Idx'], Math.max(0, rows.length - 1), `${w.n} ${tier} not fully evolved`);
    }
  }
  assert.notEqual(final.results[0].snap.wId, '/W/KuvaTonkor', 'Kuva Tonkor topped the results through surrogate inflation');
  assert.ok(final.results.some(result => result.snap.wId === '/W/Felarx'), 'Felarx missing from Primary weapon search results');
});

test('weapon search honors the requested result count', () => {
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: Array(8).fill(null), arcaneId: 'none', exilusId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15', weaponScope: 'Secondary', resultCount: 10, maxSearchWeapons: 3,
    locks: { slots: [false, false, false, false, false, false, false, false], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  assert.equal(final.results.length, 10, `expected 10 results, got ${final.results.length}`);
  for (let index = 1; index < final.results.length; index++) {
    assert.ok(final.results[index - 1].score >= final.results[index].score, 'results not sorted by full-sim score');
  }
  for (const result of final.results) {
    const expected = Number(api.simulateBuild(result.snap).sus15) || 0;
    assert.ok(Math.abs(result.score - expected) <= 1e-6 * Math.max(1, Math.abs(expected)), `result score ${result.score} does not match full simulation ${expected}`);
  }
});

test('synthetic riven values follow the community range formula', () => {
  const rifle = api.getWeapon('/W/BratonPrime');
  assert.equal(api.synthRivenClassIndex(rifle), 0, 'Braton Prime should map to the rifle class');
  const records = api.syntheticRivensForWeapon(rifle, { configs: ['2p1n', '3p1n'], cases: ['best', 'worst'] }, null);
  const pick = (key, cfg, cs) => records.find(record => record.id.includes(`:${key}:${cfg}:${cs}`));
  const best = pick('dmg_cc', '2p1n', 'best');
  const worst = pick('dmg_cc', '2p1n', 'worst');
  const best3 = pick('dmg_cc', '3p1n', 'best');
  assert.ok(best && worst && best3, 'expected synthetic riven records missing');
  close(best.pos[0].val, 165 * 1.2 * 1.2375 * 1.1, 0.05);
  close(best.pos[1].val, 149.99 * 1.2 * 1.2375 * 1.1, 0.05);
  close(best.neg.val, 49.995 * 1.2 * 0.495 * 0.9, 0.05);
  close(worst.pos[0].val, 165 * 1.2 * 1.2375 * 0.9, 0.05);
  close(worst.neg.val, 49.995 * 1.2 * 0.495 * 1.1, 0.05);
  close(best3.pos[0].val, 165 * 1.2 * 0.9375 * 1.1, 0.05);
  assert.equal(best3.pos.length, 3, '3p1n should roll three positive stats');
  assert.equal(best.pos.length, 2, '2p1n should roll two positive stats');
  const withFaction = api.syntheticRivensForWeapon(rifle, { configs: ['2p1n'], cases: ['best'] }, 'Grineer');
  assert.ok(withFaction.some(record => record.pos.some(part => part.stat === 'fac_Grineer')), 'faction archetype missing for Grineer enemy');
  const withoutFaction = api.syntheticRivensForWeapon(rifle, { configs: ['2p1n'], cases: ['best'] }, null);
  assert.ok(!withoutFaction.some(record => record.pos.some(part => String(part.stat).startsWith('fac_'))), 'faction archetype should not be generated without a matching enemy faction');
  const msRiven = pick('dmg_ms', '2p1n', 'best');
  assert.equal(msRiven.neg.stat, 'cc', 'negative stat should prefer Crit Chance when it is not already a positive');
  assert.equal(best.neg.stat, 'mag', 'negative stat should fall back to Magazine Capacity when Crit Chance is already positive');
});

test('synthetic rivens respect weapon class restrictions', () => {
  const melee = api.W.find(weapon => weapon.c === 'Melee');
  assert.equal(api.synthRivenClassIndex(melee), 4, 'melee weapon should map to the melee class');
  const records = api.syntheticRivensForWeapon(melee, { configs: ['2p1n', '3p1n'], cases: ['best'] }, null);
  assert.ok(records.length > 0, 'melee synthetic rivens missing');
  for (const record of records) {
    for (const part of record.pos) {
      assert.ok(!['ms', 'wpd', 'wpcc', 'mag', 'rel', 'ammoEfficiency'].includes(part.stat), `melee riven ${record.id} contains gun-only stat ${part.stat}`);
    }
  }
  const critRiven = records.find(record => record.id.includes(':dmg_cc:2p1n:best'));
  assert.ok(critRiven, 'melee crit riven missing');
  close(critRiven.pos[1].val, 180 * 1.2 * 1.2375 * 1.1, 0.05);
  const archgun = api.W.find(weapon => weapon.c === 'Arch-Gun');
  assert.equal(api.synthRivenClassIndex(archgun), 3, 'arch-gun should map to the archgun class');
});

test('parseSyntheticRivenSelect parses the optimizer option values', () => {
  assert.equal(api.parseSyntheticRivenSelect(''), null);
  assert.equal(JSON.stringify(api.parseSyntheticRivenSelect('best|2p1n')), JSON.stringify({ configs: ['2p1n'], cases: ['best'] }));
  assert.equal(JSON.stringify(api.parseSyntheticRivenSelect('best,worst|2p1n,3p1n')), JSON.stringify({ configs: ['2p1n', '3p1n'], cases: ['best', 'worst'] }));
  assert.equal(api.parseSyntheticRivenSelect('nonsense'), null);
});

test('serialized optimizer worker offers synthetic riven candidates', () => {
  const base = api.selfTestSnapshot({ wId: '/W/BratonPrime', modeIdx: 2, slots: Array(8).fill(null), arcaneId: 'none', exilusId: 'none' });
  const originalQuerySelector = document.querySelector;
  document.querySelector = () => ({ textContent: scripts.at(-1)[1] });
  const source = api.optimizerWorkerSource();
  document.querySelector = originalQuerySelector;
  const messages = [];
  const workerContext = {
    self: { postMessage(message) { messages.push(message); } }, console, URL, Blob,
    TextEncoder, TextDecoder, setTimeout, clearTimeout
  };
  workerContext.globalThis = workerContext;
  vm.createContext(workerContext);
  vm.runInContext(source, workerContext, { filename: 'optimizer-worker.js' });
  workerContext.self.onmessage({ data: {
    base, metric: 'sus15', weaponScope: 'Primary', maxSearchWeapons: 2, resultCount: 5,
    syntheticRiven: { configs: ['2p1n', '3p1n'], cases: ['best', 'worst'] },
    locks: { slots: [false, false, false, false, false, false, false, false], arcane: true, exilus: true, compareRiven: false },
    pool: { include: [], exclude: [], forbidStats: [] }
  }});
  const final = messages.find(message => message.ok);
  assert.ok(final && final.results.length > 0, 'optimizer worker did not return results');
  for (const record of final.synthRecords || []) api.SYNTH_RIVEN_RECORDS.set(record.id, record);
  let syntheticResults = 0;
  for (const result of final.results) {
    const rivenSlots = result.snap.slots.filter(id => typeof id === 'string' && id.startsWith('rv:'));
    assert.ok(rivenSlots.length <= 1, `result ${result.snap.wId} has multiple rivens`);
    const synthetic = rivenSlots.filter(id => id.startsWith('rv:synth:'));
    if (!synthetic.length) continue;
    syntheticResults++;
    const record = api.SYNTH_RIVEN_RECORDS.get(synthetic[0].slice(3));
    assert.ok(record, `synthetic riven ${synthetic[0]} not registered or sent with the results`);
    assert.ok(result.snap.rivens.some(entry => entry.id === record.id), 'snapshot is missing the synthetic riven record');
    const expected = Number(api.simulateBuild(result.snap).sus15) || 0;
    assert.ok(Math.abs(result.score - expected) <= 1e-6 * Math.max(1, Math.abs(expected)), `result score ${result.score} does not match full simulation ${expected}`);
  }
  assert.ok(syntheticResults > 0, 'no result received a synthetic riven despite the option being enabled');
});

test('optimizerMaxEvos fully evolves Incarnon weapons in the optimizer base', () => {
  const incId = Object.keys(api.INCARNON_EVOS)[0];
  const base = api.selfTestSnapshot({ wId: incId, modeIdx: 0, slots: Array(8).fill(null), arcaneId: 'none', evo2Idx: 0, evo3Idx: 0, evo4Idx: 0, evo5Idx: 0 });
  const maxed = api.optimizerMaxEvos(base);
  const evos = api.INCARNON_EVOS[incId];
  for (const tier of ['evo2', 'evo3', 'evo4', 'evo5']) {
    const rows = evos[tier] || [];
    assert.equal(maxed[tier + 'Idx'], Math.max(0, rows.length - 1), `${tier} not maxed for ${incId}`);
  }
  assert.equal(base.evo2Idx, 0, 'optimizerMaxEvos mutated its input');
  const plainWeapon = api.W.find(weapon => !api.INCARNON_EVOS[weapon.id] && weapon.c === 'Primary');
  const normal = api.selfTestSnapshot({ wId: plainWeapon.id, modeIdx: 0, slots: Array(8).fill(null), arcaneId: 'none' });
  assert.equal(api.optimizerMaxEvos(normal), normal, 'non-Incarnon weapon should be returned unchanged');
});

test('complete in-app self-test suite', () => {
  const results = api.runSelfTests();
  assert.ok(results.length >= 15);
  assert.equal(results.filter(result => !result.pass).length, 0);
});
