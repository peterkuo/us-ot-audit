// Deterministic state-machine, URL hash round-trip, and invariant verification (zero external deps).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const {
  US_OT_JURISDICTIONS,
  US_OT_SAMPLES,
  auditTimecard,
  formatAuditText
} = require('../audit-engine.js');

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// 1. Fixed-seed fuzz invariants across all 7 jurisdictions (60 scenarios)
const rand = mulberry32(20261226);
const jKeys = Object.keys(US_OT_JURISDICTIONS);
for (let i = 0; i < 60; i++) {
  const j = jKeys[i % jKeys.length];
  const tipped = rand() > 0.5;
  const baseRate = Number((rand() * 35).toFixed(2));
  const tips = Number((rand() * 600).toFixed(2));
  const bonus = rand() > 0.7 ? Number((rand() * 250).toFixed(2)) : 0;
  const paidGross = rand() > 0.4 ? Number((rand() * 1500).toFixed(2)) : null;
  const hours = Array.from({ length: 7 }, () => (rand() > 0.25 ? Number((rand() * 16).toFixed(2)) : 0));
  const meals = Array.from({ length: 7 }, () => Math.floor(rand() * 3));

  const res = auditTimecard({ jurisdiction: j, baseRate, tipped, tips, bonus, paidGross, hours, meals });

  for (const field of ['totalHours', 'straightHours', 'ot15Hours', 'ot20Hours', 'regularRate', 'lawfulGrossDue', 'tipMakeUpDue', 'mealPenaltyPay']) {
    assert.ok(Number.isFinite(res[field]) && res[field] >= 0, `Invalid ${field} in iter ${i}: ${res[field]}`);
  }
  const sumHours = Math.round((res.straightHours + res.ot15Hours + res.ot20Hours) * 100) / 100;
  assert.ok(Math.abs(sumHours - res.totalHours) <= 0.05, `Hours conservation mismatch: ${sumHours} vs ${res.totalHours}`);
  assert.ok(formatAuditText(res).toLowerCase().includes('local estimate only'), 'Missing disclaimer in export text');
}

// 2. App state transitions, clear+undo, URL hash round-trip, and corrupt storage self-heal
function makeDomHarness(initialHash = '', initialStorage = {}) {
  const storage = new Map(Object.entries(initialStorage));
  const elements = new Map();
  const makeNode = (id, tag = 'div') => ({
    id, tagName: tag.toUpperCase(), value: '', checked: false, hidden: false,
    textContent: '', dataset: {}, style: {}, classList: new Set(),
    listeners: {},
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] ?? null; },
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    dispatch(type) { for (const fn of this.listeners[type] || []) fn({ target: this }); },
    click() { this.dispatch('click'); if (typeof this.onclick === 'function') this.onclick(); },
    replaceChildren(...nodes) { this.children = nodes; },
    append(...nodes) { (this.children ||= []).push(...nodes); },
    showModal() { this.open = true; },
    close() { this.open = false; },
    showPopover() { this._popOpen = true; },
    hidePopover() { this._popOpen = false; },
    matches(sel) { return sel === ':popover-open' ? Boolean(this._popOpen) : false; }
  });
  elements.get('toast')?.classList;
  for (const id of [
    'releaseTag', 'activeVersion', 'feedback', 'jurisdiction', 'baseRate', 'tippedToggle',
    'tipsInput', 'bonusInput', 'paidInput', 'ruleMinHint', 'rateLabel', 'tippedFields',
    'tipRuleHint', 'totalHoursHead', 'lawfulDue', 'auditStatus', 'deltaRow', 'deltaLabel',
    'auditDelta', 'outHours', 'outRegRate', 'outOtPay', 'extraLabel', 'outExtras',
    'flagsList', 'sampleCaMeal', 'sampleTipped', 'sampleCaSeventh', 'fillStandard',
    'clearCard', 'copyAudit', 'shareLink', 'help', 'toast', 'toastText', 'undoClear'
  ]) {
    elements.set(id, makeNode(id));
  }
  for (let i = 0; i < 7; i++) {
    elements.set('dayHours' + i, makeNode('dayHours' + i, 'input'));
    elements.set('mealBtn' + i, makeNode('mealBtn' + i, 'button'));
  }
  const dialog = makeNode('dialog', 'dialog');
  elements.get('toast').classList = { add() {}, remove() {} };

  const location = { protocol: 'https:', origin: 'https://peterkuo.github.io', pathname: '/us-ot-audit/', hash: initialHash };
  const ctx = {
    RELEASE: 'v001',
    ...require('../locales.js'),
    ...require('../audit-engine.js'),
    URLSearchParams,
    location,
    history: { replaceState(_s, _t, url) { if (String(url).startsWith('#')) location.hash = url; } },
    localStorage: {
      getItem: k => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k)
    },
    navigator: { clipboard: { writeText: async () => {} } },
    document: {
      activeElement: null,
      body: makeNode('body'),
      getElementById: id => elements.get(id) || null,
      querySelector: sel => sel === 'dialog' ? dialog : null,
      querySelectorAll: () => [],
      createElement: tag => makeNode('dyn', tag),
      addEventListener() {}
    },
    window: { addEventListener() {} },
    setTimeout: () => 1,
    clearTimeout() {}
  };
  runInNewContext(read('app.js'), ctx);
  return { elements, storage, location };
}

// Corrupt localStorage self-heal -> boots cleanly to default 40h CA estimate ($800.00)
const corrupt = makeDomHarness('', { 'us-ot-audit.state.v1': '{broken-json' });
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$800.00');

// Transition through samples -> meal cycle -> clear -> undo -> share hash round-trip
corrupt.elements.get('sampleTipped').click();
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$175.25');

corrupt.elements.get('sampleCaMeal').click();
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$1,120.00');
// Cycle Tue meal button twice (0 -> 1 -> 2)
corrupt.elements.get('mealBtn1').click();
corrupt.elements.get('mealBtn1').click();
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$1,160.00');

// Clear then Undo restores exact $1,160.00 state
corrupt.elements.get('clearCard').click();
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$0.00');
assert.equal(corrupt.elements.get('undoClear').hidden, false);
corrupt.elements.get('undoClear').click();
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$1,160.00');

// Rapid 6x clicks on mealBtn0 stay deterministic and leak-free
for (let c = 0; c < 6; c++) corrupt.elements.get('mealBtn0').click();
assert.equal(corrupt.elements.get('lawfulDue').textContent, '$1,160.00');

// Encode hash via shareLink and reload in fresh harness
corrupt.elements.get('shareLink').click();
assert.ok(corrupt.location.hash.includes('j=ca'));
const reloaded = makeDomHarness(corrupt.location.hash);
assert.equal(reloaded.elements.get('lawfulDue').textContent, '$1,160.00');

console.log('PASS state-test: 60 fuzz invariants, corrupt-storage heal, sample/clear/undo, rapid-click & hash round-trip ok');
