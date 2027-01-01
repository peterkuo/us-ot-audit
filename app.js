'use strict';

(() => {
  const calc = globalThis.usOtAuditCalc;
  const shell = globalThis.calcKitShell;
  const desc = globalThis.CalculatorDescriptor;
  if (!calc || !shell || !desc) return;

  const { STORAGE_KEYS, PRESETS } = calc;
  const FIELD_IDS = (desc.inputs || []).map(f => f.id);
  const DEFAULT_STATE = Object.freeze(
    Object.fromEntries((desc.inputs || []).map(f => [f.id, String(f.default)]))
  );

  function createDefaultState() {
    return { ...DEFAULT_STATE };
  }

  const stateSchema = {
    isValidV2: raw => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
      for (const k of FIELD_IDS) {
        if (!Object.prototype.hasOwnProperty.call(raw, k)) return false;
        if (typeof raw[k] !== 'string') return false;
      }
      return calc.compute(raw).ok === true;
    },
    runtimeToV2: rt => Object.fromEntries(FIELD_IDS.map(k => [k, String(rt[k] ?? '')])),
    v2ToRuntime: v2 => Object.fromEntries(FIELD_IDS.map(k => [k, String(v2[k] ?? '')]))
  };

  const storage = shell.createStorageAdapter(STORAGE_KEYS, stateSchema);
  let currentLang = 'en';
  let runtime = createDefaultState();
  let drafts = {};
  let undoSnapshot = null;
  let undoTimer = null;
  let lastResult = null;

  function getDict() {
    const m = typeof messages !== 'undefined' ? messages : {};
    return m[currentLang] || m.en || {};
  }

  function formatUsdCents(cents) {
    const n = Number(cents);
    if (!Number.isFinite(n)) return '—';
    const neg = n < 0;
    const abs = Math.round(Math.abs(n));
    const whole = Math.floor(abs / 100);
    const rem = String(abs % 100).padStart(2, '0');
    const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-$' : '$') + grouped + '.' + rem;
  }

  function formatHundredthsHrs(h100) {
    const n = Number(h100);
    if (!Number.isFinite(n)) return '—';
    return (n / 100).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') + 'h';
  }

  function setLang(lang, persist = true) {
    currentLang = (lang === 'es' || lang === 'zh-TW') ? lang : 'en';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = 'ltr';
    const sel = document.getElementById('langSelect');
    if (sel) sel.value = currentLang;
    if (persist) storage.safeSet(STORAGE_KEYS.lang, currentLang);
    const d = getDict();
    if (d.title) document.title = d.title;
    document.querySelectorAll('[data-text]').forEach(el => {
      const k = el.dataset.text;
      if (k && d[k]) el.textContent = d[k];
    });
    document.querySelectorAll('[data-title]').forEach(el => {
      const k = el.dataset.title;
      if (k && d[k]) el.title = d[k];
    });
    render();
  }

  function armUndo(prevRuntime, prevDrafts) {
    undoSnapshot = { runtime: { ...prevRuntime }, drafts: { ...prevDrafts } };
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => { undoSnapshot = null; renderAlerts(); }, 8000);
  }

  function syncInputsToDom() {
    const st = storage.getState();
    FIELD_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const val = Object.prototype.hasOwnProperty.call(drafts, id) ? drafts[id] : runtime[id];
      if (el.value !== String(val)) el.value = String(val);
      el.setAttribute('aria-invalid', Object.prototype.hasOwnProperty.call(drafts, id) ? 'true' : 'false');
    });

    const toggle = document.getElementById('saveToggle');
    if (toggle) toggle.checked = st.storageOptIn;
    const hasSavedControls = st.storageOptIn || st.storageCorruptError || st.conflictPending || st.clearFailedError;
    const clearBtn = document.getElementById('clearSavedBtn');
    const confirmBtn = document.getElementById('confirmClearBtn');
    const cancelBtn = document.getElementById('cancelClearBtn');
    if (clearBtn) clearBtn.hidden = !hasSavedControls || st.pendingClearConfirm;
    if (confirmBtn) confirmBtn.hidden = !hasSavedControls || !st.pendingClearConfirm;
    if (cancelBtn) cancelBtn.hidden = !hasSavedControls || !st.pendingClearConfirm;
  }

  function renderAlerts() {
    const host = document.getElementById('alertHost');
    if (!host) return;
    host.textContent = '';
    const d = getDict();
    const st = storage.getState();

    if (undoSnapshot) {
      const box = document.createElement('div');
      box.className = 'alert alert-warn';
      const p = document.createElement('span');
      p.textContent = d.undoNotice;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-sm';
      btn.textContent = d.undoBtn;
      btn.onclick = () => {
        if (!undoSnapshot) return;
        runtime = { ...undoSnapshot.runtime };
        drafts = { ...undoSnapshot.drafts };
        undoSnapshot = null;
        clearTimeout(undoTimer);
        if (storage.getState().storageOptIn && Object.keys(drafts).length === 0) {
          storage.writeStateV2(runtime, false);
        }
        render();
      };
      box.append(p, btn);
      host.appendChild(box);
    }

    if (st.clearFailedError) {
      const box = document.createElement('div');
      box.className = 'alert alert-danger';
      const p = document.createElement('span');
      p.textContent = d.clearFailedNotice;
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn-sm btn-danger';
      retryBtn.textContent = d.retryClear;
      retryBtn.onclick = () => { storage.clearAllAppStorage(); render(); };
      box.append(p, retryBtn);
      host.appendChild(box);
    }

    if (st.storageCorruptError) {
      const box = document.createElement('div');
      box.className = 'alert alert-danger';
      const p = document.createElement('span');
      p.textContent = d.corruptNotice;
      if (!st.pendingRecoverConfirm) {
        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'btn-sm';
        startBtn.textContent = d.recoverDefaults;
        startBtn.onclick = () => { storage.setPendingRecoverConfirm(true); renderAlerts(); };
        box.append(p, startBtn);
      } else {
        const clearOnlyBtn = document.createElement('button');
        clearOnlyBtn.type = 'button';
        clearOnlyBtn.className = 'btn-sm btn-danger';
        clearOnlyBtn.textContent = d.clearCorruptOnly;
        clearOnlyBtn.onclick = () => { storage.clearAllAppStorage(); render(); };
        const clearResetBtn = document.createElement('button');
        clearResetBtn.type = 'button';
        clearResetBtn.className = 'btn-sm btn-danger';
        clearResetBtn.textContent = d.resetInputsToo;
        clearResetBtn.onclick = () => {
          armUndo(runtime, drafts);
          if (storage.clearAllAppStorage()) {
            runtime = createDefaultState();
            drafts = {};
          }
          render();
        };
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-sm';
        cancelBtn.textContent = d.cancelBtn;
        cancelBtn.onclick = () => { storage.setPendingRecoverConfirm(false); renderAlerts(); };
        box.append(p, clearOnlyBtn, clearResetBtn, cancelBtn);
      }
      host.appendChild(box);
    }

    if (st.conflictPending) {
      const box = document.createElement('div');
      box.className = 'alert alert-warn';
      const p = document.createElement('span');
      p.textContent = d.conflictNotice;
      const reloadBtn = document.createElement('button');
      reloadBtn.type = 'button';
      reloadBtn.className = 'btn-sm';
      reloadBtn.textContent = d.reloadLatest;
      reloadBtn.onclick = () => {
        const loaded = storage.reloadLatestFromStorage();
        if (loaded.ok) { runtime = loaded.runtime; drafts = {}; }
        render();
      };
      const overwriteBtn = document.createElement('button');
      overwriteBtn.type = 'button';
      overwriteBtn.className = 'btn-sm';
      overwriteBtn.textContent = d.overwriteSaved;
      overwriteBtn.onclick = () => {
        storage.clearConflict();
        storage.writeStateV2(runtime, true, true);
        render();
      };
      box.append(p, reloadBtn, overwriteBtn);
      host.appendChild(box);
    }
  }

  function render() {
    const mBox = document.getElementById('manualCopyBox');
    const mArea = document.getElementById('manualCopyArea');
    if (mBox) mBox.hidden = true;
    if (mArea) mArea.value = '';

    syncInputsToDom();
    renderAlerts();

    const d = getDict();
    const res = calc.evaluateRuntimeWithDrafts(runtime, drafts);
    lastResult = res;

    const statusEl = document.getElementById('statusBanner');
    const actionBtns = ['copyBtn', 'csvBtn', 'printBtn'].map(id => document.getElementById(id));
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const OUTPUT_IDS = [
      'msPayDueVal', 'msOtPayVal', 'msExemptVal',
      'kpiPayDueVal', 'kpiOtPayVal', 'kpiFedExemptVal', 'kpiUnderpayVal',
      'rowFedRegVal', 'rowFedOtVal', 'rowFedTotalVal',
      'rowCaRegVal', 'rowCaOt15Val', 'rowCaOt20Val', 'rowCaTotalVal',
      'rowFedEapVal', 'rowFedShortfallVal', 'rowCaEapVal', 'rowAnnualSalaryVal',
      'rowMinWageVal', 'rowPaystubDiffVal'
    ];

    if (!res.ok) {
      if (res.errorField) {
        const badEl = document.getElementById(res.errorField);
        if (badEl) badEl.setAttribute('aria-invalid', 'true');
      }
      if (statusEl) {
        statusEl.className = 'status-banner status-danger';
        statusEl.textContent = d.errInvalidInput + (res.errorField ? ' (' + res.errorField + ')' : '');
      }
      OUTPUT_IDS.forEach(id => setText(id, '—'));
      actionBtns.forEach(b => { if (b) b.disabled = true; });
      return;
    }
    actionBtns.forEach(b => { if (b) b.disabled = false; });

    const isCA = runtime.jurisdiction === 'CA';
    setText('msPayDueVal', formatUsdCents(res.auditedPayDueUsd));
    setText('msOtPayVal', formatUsdCents(res.auditedOtPayUsd));
    setText('msExemptVal', res.fedExemptSalaryMet ? d.msMet : d.msNonExempt);

    setText('kpiPayDueVal', formatUsdCents(res.auditedPayDueUsd));
    setText('kpiOtPayVal', formatUsdCents(res.auditedOtPayUsd));
    setText('kpiFedExemptVal', res.fedExemptSalaryMet ? d.kpiMetFed : d.kpiNonExemptFed);
    setText('kpiUnderpayVal', formatUsdCents(res.underpaymentUsd));

    setText('rowFedRegVal', `${formatUsdCents(res.fedRegularPayUsd)} (${formatHundredthsHrs(res.fedRegularHours)})`);
    setText('rowFedOtVal', `${formatUsdCents(res.fedOt15PayUsd)} (${formatHundredthsHrs(res.fedOt15Hours)})`);
    setText('rowFedTotalVal', formatUsdCents(res.fedWeeklyPayUsd));
    setText('rowCaRegVal', `${formatUsdCents(res.caRegularPayUsd)} (${formatHundredthsHrs(res.caRegularHours)})`);
    setText('rowCaOt15Val', `${formatUsdCents(res.caOt15PayUsd)} (${formatHundredthsHrs(res.caOt15Hours)})`);
    setText('rowCaOt20Val', `${formatUsdCents(res.caOt20PayUsd)} (${formatHundredthsHrs(res.caOt20Hours)})`);
    setText('rowCaTotalVal', formatUsdCents(res.caDailyPayUsd));
    setText('rowFedEapVal', res.fedExemptSalaryMet ? d.valMet : d.valNonExempt);
    setText('rowFedShortfallVal', formatUsdCents(res.fedExemptShortfallWeeklyUsd));
    setText('rowCaEapVal', res.caExemptSalaryMet ? d.valMet : d.valNonExempt);
    setText('rowAnnualSalaryVal', formatUsdCents(res.annualizedSalaryUsd));
    setText('rowMinWageVal', (res.belowMinWage ? d.valMinWageLow : d.valMinWageOk) + ` (${formatUsdCents(res.minWageFloorUsd)}/hr)`);

    const paidNum = Number(runtime.paystubPaidUsd);
    if (!Number.isFinite(paidNum) || paidNum <= 0) {
      setText('rowPaystubDiffVal', d.valNoPaystub);
    } else if (Number(res.underpaymentUsd) > 0) {
      setText('rowPaystubDiffVal', d.valUnderpaidPrefix + formatUsdCents(res.underpaymentUsd));
    } else if (Number(res.overpaymentUsd) > 0) {
      setText('rowPaystubDiffVal', d.valOverpaidPrefix + formatUsdCents(res.overpaymentUsd));
    } else {
      setText('rowPaystubDiffVal', d.valCompliant);
    }

    let bannerCls = 'status-ok';
    let bannerMsg = isCA ? d.stStandardCa : d.stStandardFed;
    if (!res.fedExemptSalaryMet) {
      bannerCls = 'status-warn';
      bannerMsg = d.stNonExemptFed;
    } else if (isCA && !res.caExemptSalaryMet) {
      bannerCls = 'status-warn';
      bannerMsg = d.stNonExemptCa;
    }
    if (res.isCa7thActive) bannerMsg += d.stCa7thSuffix;
    if (res.belowMinWage) {
      bannerCls = 'status-danger';
      bannerMsg += d.stMinWageSuffix;
    }
    if (Number(res.underpaymentUsd) > 0) {
      bannerCls = 'status-warn';
      bannerMsg += d.stUnderpaidSuffix;
    }
    if (statusEl) {
      statusEl.className = 'status-banner ' + bannerCls;
      statusEl.textContent = bannerMsg;
    }
  }

  function showToast(text) {
    const el = document.getElementById('toastStatus');
    if (!el) return;
    el.textContent = text;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.textContent = ''; }, 3000);
  }

  function onFieldInput(id, raw) {
    const trimmed = String(raw).trim();
    const candidate = { ...runtime, ...drafts, [id]: trimmed };
    const check = calc.compute(candidate);
    if (check.ok) {
      drafts = {};
      runtime = candidate;
      storage.setDirty(true);
      if (storage.getState().storageOptIn) {
        storage.writeStateV2(runtime, false);
      }
    } else {
      drafts = { ...drafts, [id]: raw };
    }
    render();
  }

  function buildSummaryText() {
    if (!lastResult || !lastResult.ok) return '';
    const r = lastResult;
    const d = getDict();
    return [
      d.title,
      `${d.lblJurisdiction}: ${runtime.jurisdiction} | ${d.lblHourlyRate}: $${runtime.hourlyRateUsd}/hr | ${d.lblWeeklySalary}: $${runtime.weeklySalaryUsd}/wk`,
      `${d.kpiPayDue}: ${formatUsdCents(r.auditedPayDueUsd)} | ${d.kpiOtPay}: ${formatUsdCents(r.auditedOtPayUsd)} | ${d.kpiFedExempt}: ${r.fedExemptSalaryMet ? d.kpiMetFed : d.kpiNonExemptFed} | ${d.kpiUnderpay}: ${formatUsdCents(r.underpaymentUsd)}`
    ].join('\n');
  }

  function exportCsv() {
    if (!lastResult || !lastResult.ok) return;
    const r = lastResult;
    const d = getDict();
    const colItem = currentLang === 'zh-TW' ? '項目' : (currentLang === 'es' ? 'Concepto' : 'Metric');
    const colVal = currentLang === 'zh-TW' ? '數值' : (currentLang === 'es' ? 'Valor' : 'Value');
    const rows = [
      [colItem, colVal],
      ['Rule Set', calc.LAW_META.ruleSetId],
      [d.lblJurisdiction, runtime.jurisdiction],
      [d.lblHourlyRate, runtime.hourlyRateUsd],
      [d.lblWeeklyHours, runtime.weeklyHours],
      [d.lblSingleDayHours, runtime.singleDayHours],
      [d.lblSeventhDay, runtime.seventhDayWorked],
      [d.lblWeeklySalary, runtime.weeklySalaryUsd],
      [d.lblPaystubPaid, runtime.paystubPaidUsd],
      [d.kpiPayDue, formatUsdCents(r.auditedPayDueUsd)],
      [d.kpiOtPay, formatUsdCents(r.auditedOtPayUsd)],
      [d.rowFedReg, formatUsdCents(r.fedRegularPayUsd)],
      [d.rowFedOt, formatUsdCents(r.fedOt15PayUsd)],
      [d.rowFedTotal, formatUsdCents(r.fedWeeklyPayUsd)],
      [d.rowCaReg, formatUsdCents(r.caRegularPayUsd)],
      [d.rowCaOt15, formatUsdCents(r.caOt15PayUsd)],
      [d.rowCaOt20, formatUsdCents(r.caOt20PayUsd)],
      [d.rowCaTotal, formatUsdCents(r.caDailyPayUsd)],
      [d.rowFedEap, r.fedExemptSalaryMet ? 'MET' : 'NON_EXEMPT'],
      [d.rowFedShortfall, formatUsdCents(r.fedExemptShortfallWeeklyUsd)],
      [d.rowCaEap, r.caExemptSalaryMet ? 'MET' : 'NON_EXEMPT'],
      [d.rowAnnualSalary, formatUsdCents(r.annualizedSalaryUsd)],
      [d.kpiUnderpay, formatUsdCents(r.underpaymentUsd)]
    ];
    shell.exportCsvFile('us-ot-audit-2026.csv', rows);
    showToast(d.csvDone);
  }

  function boot() {
    const relEl = document.getElementById('activeVersion');
    if (relEl && typeof RELEASE === 'string') relEl.textContent = RELEASE;

    const savedLang = storage.safeGet(STORAGE_KEYS.lang);
    const initialLang = (savedLang.ok && (savedLang.value === 'en' || savedLang.value === 'es' || savedLang.value === 'zh-TW'))
      ? savedLang.value
      : 'en';

    const booted = storage.bootFromStorage();
    if (booted.restored && booted.runtime) runtime = booted.runtime;

    FIELD_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', e => onFieldInput(id, e.target.value));
        el.addEventListener('change', e => onFieldInput(id, e.target.value));
      }
    });

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        if (!PRESETS[key]) return;
        armUndo(runtime, drafts);
        runtime = { ...createDefaultState(), ...PRESETS[key] };
        drafts = {};
        if (storage.getState().storageOptIn) storage.writeStateV2(runtime, false);
        render();
      });
    });

    document.getElementById('resetBtn')?.addEventListener('click', () => {
      armUndo(runtime, drafts);
      runtime = createDefaultState();
      drafts = {};
      if (storage.getState().storageOptIn) storage.writeStateV2(runtime, false);
      render();
    });

    document.getElementById('langSelect')?.addEventListener('change', e => setLang(e.target.value, true));

    document.getElementById('saveToggle')?.addEventListener('change', e => {
      if (e.target.checked) {
        if (storage.getState().storageCorruptError) { e.target.checked = false; render(); return; }
        storage.setPendingClearConfirm(false);
        storage.writeStateV2(runtime, true);
      } else {
        e.target.checked = true;
        storage.setPendingClearConfirm(true);
      }
      render();
    });

    document.getElementById('clearSavedBtn')?.addEventListener('click', () => {
      storage.setPendingClearConfirm(true);
      render();
    });
    document.getElementById('confirmClearBtn')?.addEventListener('click', () => {
      storage.clearAllAppStorage();
      render();
    });
    document.getElementById('cancelClearBtn')?.addEventListener('click', () => {
      storage.setPendingClearConfirm(false);
      render();
    });

    const mBox = document.getElementById('manualCopyBox');
    const mArea = document.getElementById('manualCopyArea');
    document.getElementById('closeManualCopyBtn')?.addEventListener('click', () => {
      if (mBox) mBox.hidden = true;
      if (mArea) mArea.value = '';
    });

    document.getElementById('copyBtn')?.addEventListener('click', async () => {
      const text = buildSummaryText();
      if (!text) return;
      const ok = await shell.copyTextWithFallback(text, mBox, mArea);
      showToast(ok ? getDict().copied : getDict().copyFailed);
    });

    document.getElementById('csvBtn')?.addEventListener('click', exportCsv);

    document.getElementById('shareBtn')?.addEventListener('click', async () => {
      const url = shell.getCleanShareUrl('us-ot-audit', location);
      const ok = await shell.copyTextWithFallback(url, mBox, mArea);
      showToast(ok ? getDict().shared : getDict().copyFailed);
    });

    document.getElementById('printBtn')?.addEventListener('click', () => window.print());

    const dialog = document.getElementById('aboutDialog');
    document.getElementById('aboutBtn')?.addEventListener('click', () => dialog?.showModal?.());
    document.getElementById('closeAboutBtn')?.addEventListener('click', () => dialog?.close?.());

    window.addEventListener('storage', e => {
      if (storage.handleCrossTabStorageEvent(e)) render();
    });

    globalThis.webAppCanReload = () => {
      const st = storage.getState();
      return !st.dirtyUnsaved && !st.conflictPending && Object.keys(drafts).length === 0;
    };
    setLang(initialLang, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
