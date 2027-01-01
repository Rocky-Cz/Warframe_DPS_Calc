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
  diffDataBundles, fxShort, parseRivenStatsFromText, optimizerActivationAllowed, runSelfTests
};`, context);
const api = context.__testApi;
const close = (actual, expected, epsilon = 1e-8) => assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected}`);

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
  close(api.enemyArmorDamageReduction(3000), 3000 / 3300);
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

test('complete in-app self-test suite', () => {
  const results = api.runSelfTests();
  assert.ok(results.length >= 15);
  assert.equal(results.filter(result => !result.pass).length, 0);
});
