'use strict';

const el = id => document.getElementById(id);
const STORAGE_KEY = 'us-ot-audit.state.v1';
const DAY_HOUR_IDS = ['dayHours0', 'dayHours1', 'dayHours2', 'dayHours3', 'dayHours4', 'dayHours5', 'dayHours6'];
const MEAL_BTN_IDS = ['mealBtn0', 'mealBtn1', 'mealBtn2', 'mealBtn3', 'mealBtn4', 'mealBtn5', 'mealBtn6'];
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoClearBtn = el('undoClear');

let toastTimer = 0;
let undoSnapshot = null;
let lastResult = null;
let dirtyState = false;

function hasPendingEdits() {
  return dirtyState;
}

function showToast(message, durationMs = 1800, onUndo = null) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (undoClearBtn) {
    if (typeof onUndo === 'function') {
      undoClearBtn.hidden = false;
      undoClearBtn.onclick = () => {
        clearTimeout(toastTimer);
        hideToast();
        onUndo();
      };
    } else {
      undoClearBtn.hidden = true;
      undoClearBtn.onclick = null;
    }
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  if (!toast) return;
  toast.classList.remove('show');
  if (undoClearBtn) {
    undoClearBtn.hidden = true;
    undoClearBtn.onclick = null;
  }
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function defaultState() {
  return {
    schemaVersion: 1,
    jurisdiction: 'ca',
    baseRate: '20',
    tipped: false,
    tips: '0',
    bonus: '0',
    paidGross: '',
    hours: ['8', '8', '8', '8', '8', '0', '0'],
    meals: [0, 0, 0, 0, 0, 0, 0]
  };
}

function parseHashState() {
  if (!location.hash || location.hash.length < 2) return null;
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('j') && !params.has('h')) return null;
  const j = params.get('j');
  const rule = US_OT_JURISDICTIONS[j] ? j : 'ca';
  const rawHours = (params.get('h') || '').split(',');
  const rawMeals = (params.get('m') || '').split(',');
  const hours = Array.from({ length: 7 }, (_, i) => {
    const n = Number(rawHours[i]);
    return Number.isFinite(n) && n >= 0 && n <= 24 ? String(n) : '0';
  });
  const meals = Array.from({ length: 7 }, (_, i) => {
    const n = Math.trunc(Number(rawMeals[i]));
    return Number.isFinite(n) && n >= 0 && n <= 2 ? n : 0;
  });
  return {
    schemaVersion: 1,
    jurisdiction: rule,
    baseRate: params.has('r') && Number.isFinite(Number(params.get('r'))) ? params.get('r') : String(US_OT_JURISDICTIONS[rule].minWage),
    tipped: params.get('t') === '1',
    tips: params.has('tp') && Number.isFinite(Number(params.get('tp'))) ? params.get('tp') : '0',
    bonus: params.has('b') && Number.isFinite(Number(params.get('b'))) ? params.get('b') : '0',
    paidGross: params.has('p') && params.get('p') !== '' && Number.isFinite(Number(params.get('p'))) ? params.get('p') : '',
    hours,
    meals
  };
}

function encodeHashState(state) {
  const params = new URLSearchParams();
  params.set('j', state.jurisdiction);
  params.set('r', String(state.baseRate || '0'));
  if (state.tipped) {
    params.set('t', '1');
    params.set('tp', String(state.tips || '0'));
  }
  if (Number(state.bonus) > 0) params.set('b', String(state.bonus));
  if (state.paidGross !== '' && Number.isFinite(Number(state.paidGross))) params.set('p', String(state.paidGross));
  params.set('h', state.hours.map(v => String(Number(v) || 0)).join(','));
  if (state.jurisdiction === 'ca' && state.meals.some(m => m > 0)) {
    params.set('m', state.meals.join(','));
  }
  return '#' + params.toString();
}

function loadSavedState() {
  const hashState = parseHashState();
  if (hashState) return hashState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaultState();
    const base = defaultState();
    const j = US_OT_JURISDICTIONS[parsed.jurisdiction] ? parsed.jurisdiction : base.jurisdiction;
    return {
      schemaVersion: 1,
      jurisdiction: j,
      baseRate: typeof parsed.baseRate === 'string' || typeof parsed.baseRate === 'number' ? String(parsed.baseRate) : base.baseRate,
      tipped: Boolean(parsed.tipped),
      tips: typeof parsed.tips === 'string' || typeof parsed.tips === 'number' ? String(parsed.tips) : base.tips,
      bonus: typeof parsed.bonus === 'string' || typeof parsed.bonus === 'number' ? String(parsed.bonus) : base.bonus,
      paidGross: typeof parsed.paidGross === 'string' || typeof parsed.paidGross === 'number' ? String(parsed.paidGross) : '',
      hours: Array.isArray(parsed.hours) && parsed.hours.length === 7 ? parsed.hours.map(v => String(v ?? '0')) : base.hours,
      meals: Array.isArray(parsed.meals) && parsed.meals.length === 7 ? parsed.meals.map(v => Math.max(0, Math.min(2, Math.trunc(Number(v) || 0)))) : base.meals
    };
  } catch {
    return defaultState();
  }
}

let state = loadSavedState();

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore storage quota or private mode blocks */ }
}

function applyStateToInputs() {
  el('jurisdiction').value = state.jurisdiction;
  el('baseRate').value = state.baseRate;
  el('tippedToggle').checked = Boolean(state.tipped);
  el('tipsInput').value = state.tips;
  el('bonusInput').value = state.bonus;
  el('paidInput').value = state.paidGross;
  for (let i = 0; i < 7; i++) {
    el(DAY_HOUR_IDS[i]).value = state.hours[i];
  }
}

function readInputsIntoState() {
  state.jurisdiction = el('jurisdiction').value;
  state.baseRate = el('baseRate').value;
  state.tipped = el('tippedToggle').checked;
  state.tips = el('tipsInput').value;
  state.bonus = el('bonusInput').value;
  state.paidGross = el('paidInput').value;
  for (let i = 0; i < 7; i++) {
    state.hours[i] = el(DAY_HOUR_IDS[i]).value;
  }
}

function renderAudit() {
  const result = auditTimecard({
    jurisdiction: state.jurisdiction,
    baseRate: state.baseRate,
    tipped: state.tipped,
    tips: state.tips,
    bonus: state.bonus,
    paidGross: state.paidGross,
    hours: state.hours,
    meals: state.meals
  });
  lastResult = result;
  const rule = result.rule;

  // Dynamic input labels & CA meal buttons
  el('ruleMinHint').textContent = `${formatMoney(rule.minWage)}/hr floor`;
  el('rateLabel').textContent = state.tipped ? 'Direct Cash Wage ($/hr)' : 'Base Hourly Rate ($/hr)';
  el('tippedFields').hidden = !state.tipped;
  if (state.tipped) {
    el('tipRuleHint').textContent = rule.maxTipCredit > 0
      ? `Min cash ${formatMoney(rule.minCashTipped)}/hr · Max tip credit ${formatMoney(rule.maxTipCredit)}/hr · 29 CFR § 531.60 OT uses full regular rate.`
      : `${rule.shortName} prohibits tip credits ($0.00 max). Employer must pay full ${formatMoney(rule.minWage)}/hr cash.`;
  }

  for (let i = 0; i < 7; i++) {
    const btn = el(MEAL_BTN_IDS[i]);
    const count = state.meals[i] || 0;
    btn.hidden = !rule.mealPenalty;
    btn.textContent = count === 0 ? '0 meals' : count === 1 ? '1 meal' : '2 meals';
    btn.dataset.active = count > 0 ? 'true' : 'false';
  }

  el('totalHoursHead').textContent = `${formatHours(result.totalHours)}h total`;
  el('lawfulDue').textContent = formatMoney(result.lawfulGrossDue);

  const statusPill = el('auditStatus');
  statusPill.dataset.status = result.status;
  statusPill.textContent = result.status === 'underpaid'
    ? 'Underpayment Flagged'
    : result.status === 'compliant'
      ? 'Compliant'
      : result.status === 'warning'
        ? 'Rule Alert'
        : 'Estimate';

  const deltaRow = el('deltaRow');
  if (result.delta !== null) {
    deltaRow.hidden = false;
    if (result.delta > 0.01) {
      deltaRow.dataset.status = 'underpaid';
      el('deltaLabel').textContent = 'Potential Underpayment Owed';
      el('auditDelta').textContent = formatMoney(result.delta);
    } else if (result.delta < -0.01) {
      deltaRow.dataset.status = 'compliant';
      el('deltaLabel').textContent = 'Above Statutory Floor By';
      el('auditDelta').textContent = formatMoney(Math.abs(result.delta));
    } else {
      deltaRow.dataset.status = 'compliant';
      el('deltaLabel').textContent = 'Audit Difference';
      el('auditDelta').textContent = '$0.00';
    }
  } else {
    deltaRow.hidden = true;
    deltaRow.dataset.status = '';
  }

  const otSum = result.ot15Hours + result.ot20Hours;
  el('outHours').textContent = `${formatHours(result.straightHours)}h / ${formatHours(otSum)}h` +
    (result.ot20Hours > 0 ? ` (${formatHours(result.ot20Hours)}h 2×)` : '');
  el('outRegRate').textContent = `${formatMoney(result.regularRate)}/hr`;
  el('outOtPay').textContent = formatMoney(result.ot15Premium + result.ot20Premium);

  const extraSum = result.mealPenaltyPay + result.tipMakeUpDue;
  if (rule.mealPenalty && !state.tipped) {
    el('extraLabel').textContent = `Meal Penalties (${result.mealPenaltyCount})`;
  } else if (state.tipped && !rule.mealPenalty) {
    el('extraLabel').textContent = 'Tip Make-Up Due';
  } else {
    el('extraLabel').textContent = 'Penalties / Make-Up';
  }
  el('outExtras').textContent = formatMoney(extraSum);

  const list = el('flagsList');
  list.replaceChildren();
  const items = result.flags.length ? result.flags : [{
    severity: 'info',
    text: `Standard ${rule.shortName} rate applied (${formatHours(result.totalHours)}h straight time, no overtime triggered).`
  }];
  for (const item of items) {
    const li = document.createElement('li');
    li.dataset.severity = item.severity || 'info';
    li.textContent = item.text;
    list.append(li);
  }
}

function updateAndSave() {
  dirtyState = true;
  readInputsIntoState();
  persistState();
  renderAudit();
}

function applyPreset(sample) {
  dirtyState = true;
  state = {
    schemaVersion: 1,
    jurisdiction: sample.jurisdiction,
    baseRate: String(sample.baseRate),
    tipped: Boolean(sample.tipped),
    tips: String(sample.tips),
    bonus: String(sample.bonus),
    paidGross: sample.paidGross === null || sample.paidGross === undefined ? '' : String(sample.paidGross),
    hours: sample.hours.map(String),
    meals: [...sample.meals]
  };
  applyStateToInputs();
  persistState();
  renderAudit();
  showToast(`Loaded sample: ${sample.label}`);
}

async function copyTextSafe(text, okMessage) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(okMessage);
      return true;
    }
  } catch { /* fallback below */ }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (ok) {
      showToast(okMessage);
      return true;
    }
  } catch { /* ignore */ }
  showToast('Clipboard unavailable — select and copy text manually.');
  return false;
}

function wireEvents() {
  el('releaseTag').textContent = (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';
  const activeVer = el('activeVersion');
  if (activeVer) activeVer.textContent = typeof RELEASE === 'string' ? RELEASE : 'v001';

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    const params = new URLSearchParams({ app: 'us-ot-audit', v: ver, lang: 'en' });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  for (const [key, field] of Object.entries(messages.en)) {
    for (const node of document.querySelectorAll(`[data-text="${key}"]`)) {
      node.textContent = field;
    }
  }

  el('jurisdiction').addEventListener('change', () => {
    const nextRule = US_OT_JURISDICTIONS[el('jurisdiction').value];
    if (nextRule && state.tipped) {
      state.baseRate = String(nextRule.minCashTipped);
      el('baseRate').value = state.baseRate;
    }
    updateAndSave();
  });

  el('tippedToggle').addEventListener('change', () => {
    const rule = US_OT_JURISDICTIONS[el('jurisdiction').value] || US_OT_JURISDICTIONS.ca;
    const isTipped = el('tippedToggle').checked;
    if (isTipped && Number(el('baseRate').value) >= rule.minWage) {
      el('baseRate').value = String(rule.minCashTipped);
    } else if (!isTipped && Number(el('baseRate').value) < rule.minWage) {
      el('baseRate').value = String(Math.max(20, rule.minWage));
    }
    updateAndSave();
  });

  for (const id of ['baseRate', 'tipsInput', 'bonusInput', 'paidInput']) {
    el(id).addEventListener('input', updateAndSave);
  }
  for (let i = 0; i < 7; i++) {
    el(DAY_HOUR_IDS[i]).addEventListener('input', updateAndSave);
    el(MEAL_BTN_IDS[i]).addEventListener('click', () => {
      dirtyState = true;
      state.meals[i] = ((state.meals[i] || 0) + 1) % 3;
      persistState();
      renderAudit();
    });
  }

  el('sampleCaMeal').addEventListener('click', () => applyPreset(US_OT_SAMPLES.ca_meal));
  el('sampleTipped').addEventListener('click', () => applyPreset(US_OT_SAMPLES.tipped_trap));
  el('sampleCaSeventh').addEventListener('click', () => applyPreset(US_OT_SAMPLES.ca_seventh_bonus));

  el('fillStandard').addEventListener('click', () => {
    dirtyState = true;
    state.hours = ['8', '8', '8', '8', '8', '0', '0'];
    state.meals = [0, 0, 0, 0, 0, 0, 0];
    applyStateToInputs();
    persistState();
    renderAudit();
    showToast('Filled Mon–Fri 8h (40h week)');
  });

  el('clearCard').addEventListener('click', () => {
    undoSnapshot = JSON.parse(JSON.stringify(state));
    state.hours = ['0', '0', '0', '0', '0', '0', '0'];
    state.meals = [0, 0, 0, 0, 0, 0, 0];
    state.bonus = '0';
    state.tips = '0';
    state.paidGross = '';
    applyStateToInputs();
    persistState();
    renderAudit();
    showToast('Timecard cleared', 4200, () => {
      if (!undoSnapshot) return;
      state = undoSnapshot;
      undoSnapshot = null;
      applyStateToInputs();
      persistState();
      renderAudit();
      showToast('Timecard restored');
    });
  });

  el('copyAudit').addEventListener('click', () => {
    if (!lastResult) return;
    copyTextSafe(formatAuditText(lastResult), 'Audit summary copied');
  });

  el('shareLink').addEventListener('click', async () => {
    if (!lastResult) return;
    const hash = encodeHashState(state);
    if (location.protocol !== 'file:') {
      try { history.replaceState(null, '', hash); } catch {}
    }
    const shareUrl = location.protocol === 'file:'
      ? hash
      : location.origin + location.pathname + hash;
    const shareText = `${formatAuditText(lastResult)}\n\nScenario: ${shareUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FLSA & State Overtime Audit',
          text: formatAuditText(lastResult),
          url: location.protocol === 'file:' ? undefined : shareUrl
        });
        showToast('Scenario shared');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyTextSafe(shareText, 'Scenario link & summary copied');
  });

  el('help').addEventListener('click', () => dialog.showModal());
  document.addEventListener('keydown', event => {
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !dialog.open) {
        dialog.showModal();
      }
    }
  });
}

window.addEventListener('error', () => {
  showToast('Unexpected error — tap Clear or reload if needed.', 3500);
});

applyStateToInputs();
wireEvents();
renderAudit();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
