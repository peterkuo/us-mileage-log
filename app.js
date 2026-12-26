'use strict';

const STORAGE_KEY = 'us-mileage-log.data';
const SCHEMA_VERSION = 1;

// Official US IRS Standard Mileage Rates (dollars per mile).
// Includes 2026 mid-year increase effective July 1, 2026.
const IRS_RATE_SCHEDULE = [
  { start: '2026-07-01', end: '2026-12-31', label: 'Jul–Dec 2026', business: 0.76, medical: 0.235, moving: 0.235, charity: 0.14 },
  { start: '2026-01-01', end: '2026-06-30', label: 'Jan–Jun 2026', business: 0.725, medical: 0.205, moving: 0.205, charity: 0.14 },
  { start: '2025-01-01', end: '2025-12-31', label: '2025', business: 0.70, medical: 0.21, moving: 0.21, charity: 0.14 },
  { start: '2024-01-01', end: '2024-12-31', label: '2024', business: 0.67, medical: 0.21, moving: 0.21, charity: 0.14 },
  { start: '2023-01-01', end: '2023-12-31', label: '2023', business: 0.655, medical: 0.22, moving: 0.22, charity: 0.14 }
];

const CATEGORIES = ['business', 'medical', 'moving', 'charity'];
const CATEGORY_LABELS = {
  business: 'Business',
  medical: 'Medical',
  moving: 'Moving',
  charity: 'Charity'
};

function todayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getIrsRateInfo(dateStr, category) {
  const cat = CATEGORIES.includes(category) ? category : 'business';
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || '')) ? String(dateStr) : todayLocalISO();
  const bracket = IRS_RATE_SCHEDULE.find(r => cleanDate >= r.start && cleanDate <= r.end);
  if (bracket) {
    return { rate: bracket[cat], label: bracket.label, estimated: false };
  }
  const fallback = cleanDate > '2026-12-31' ? IRS_RATE_SCHEDULE[0] : IRS_RATE_SCHEDULE[IRS_RATE_SCHEDULE.length - 1];
  return { rate: fallback[cat], label: `${fallback.label} ref`, estimated: true };
}

function roundCents(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function roundMiles(n) {
  return Math.round((n + Number.EPSILON) * 10) / 10;
}

function computeTripDeduction(miles, dateStr, category) {
  const safeMiles = Number.isFinite(miles) && miles > 0 ? roundMiles(miles) : 0;
  const info = getIrsRateInfo(dateStr, category);
  const amount = roundCents(safeMiles * info.rate);
  return { miles: safeMiles, rate: info.rate, amount, period: info.label, estimated: info.estimated };
}

function formatUsd(amount) {
  const n = Number.isFinite(amount) ? amount : 0;
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatRate(rate) {
  return '$' + Number(rate || 0).toFixed(3) + '/mi';
}

function csvSafeCell(val) {
  const raw = String(val ?? '');
  const guarded = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
  return '"' + guarded.replaceAll('"', '""') + '"';
}

function buildCsv(trips, vehicleLabel) {
  const header = [
    'Date', 'Category', 'Route', 'Business Purpose',
    'Start Odometer', 'End Odometer', 'Miles', 'IRS Rate ($/mi)', 'Deduction (USD)', 'Vehicle'
  ].map(csvSafeCell).join(',');

  let totalMiles = 0;
  let totalDeduction = 0;
  const rows = trips.map(trip => {
    const calc = computeTripDeduction(trip.miles, trip.date, trip.category);
    totalMiles = roundMiles(totalMiles + calc.miles);
    totalDeduction = roundCents(totalDeduction + calc.amount);
    return [
      trip.date,
      CATEGORY_LABELS[trip.category] || trip.category,
      trip.route,
      trip.purpose,
      trip.odoStart !== null && trip.odoStart !== undefined ? trip.odoStart : '',
      trip.odoEnd !== null && trip.odoEnd !== undefined ? trip.odoEnd : '',
      calc.miles.toFixed(1),
      calc.rate.toFixed(3),
      calc.amount.toFixed(2),
      vehicleLabel || ''
    ].map(csvSafeCell).join(',');
  });

  const summary = [
    'TOTAL', '', `${trips.length} trip(s)`, '', '', '',
    totalMiles.toFixed(1), '', totalDeduction.toFixed(2), vehicleLabel || ''
  ].map(csvSafeCell).join(',');

  return [header, ...rows, summary].join('\r\n');
}

function sanitizeTrip(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : null;
  const category = CATEGORIES.includes(raw.category) ? raw.category : 'business';
  const miles = Number(raw.miles);
  if (!date || !Number.isFinite(miles) || miles <= 0 || miles > 99999) return null;
  const odoStart = Number.isFinite(Number(raw.odoStart)) && raw.odoStart !== null && raw.odoStart !== ''
    ? roundMiles(Number(raw.odoStart)) : null;
  const odoEnd = Number.isFinite(Number(raw.odoEnd)) && raw.odoEnd !== null && raw.odoEnd !== ''
    ? roundMiles(Number(raw.odoEnd)) : null;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 48) : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date,
    category,
    miles: roundMiles(miles),
    odoStart,
    odoEnd,
    route: String(raw.route ?? '').trim().slice(0, 120),
    purpose: String(raw.purpose ?? '').trim().slice(0, 140),
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now()
  };
}

function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    vehicle: '',
    entryMode: 'miles',
    trips: []
  };
}

function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  if (typeof raw.vehicle === 'string') base.vehicle = raw.vehicle.trim().slice(0, 60);
  if (raw.entryMode === 'odo' || raw.entryMode === 'miles') base.entryMode = raw.entryMode;
  if (Array.isArray(raw.trips)) {
    base.trips = raw.trips.map(sanitizeTrip).filter(Boolean);
    base.trips.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }
  return base;
}

function makeSampleTrips() {
  const year = todayLocalISO().slice(0, 4);
  const y = Number(year) >= 2023 && Number(year) <= 2026 ? year : '2026';
  return [
    {
      id: 'sample-1',
      date: `${y}-08-14`,
      category: 'business',
      miles: 24.8,
      odoStart: 45120.0,
      odoEnd: 45144.8,
      route: 'Home Office → Downtown Client HQ (RT)',
      purpose: 'Quarterly architecture & tax review meeting',
      createdAt: 1786665600000
    },
    {
      id: 'sample-2',
      date: `${y}-05-22`,
      category: 'business',
      miles: 18.4,
      odoStart: null,
      odoEnd: null,
      route: 'Studio → North County Supplier',
      purpose: 'Pick up hardware prototypes',
      createdAt: 1779408000000
    },
    {
      id: 'sample-3',
      date: `${y}-04-10`,
      category: 'medical',
      miles: 11.2,
      odoStart: null,
      odoEnd: null,
      route: 'Home → Regional Medical Center',
      purpose: 'Specialist dental/medical appointment',
      createdAt: 1775779200000
    },
    {
      id: 'sample-4',
      date: `${y}-03-02`,
      category: 'charity',
      miles: 9.6,
      odoStart: null,
      odoEnd: null,
      route: 'Home → Community Food Bank',
      purpose: 'Volunteer supply delivery',
      createdAt: 1772409600000
    }
  ];
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndoBtn = el('toastUndoBtn');
  let toastTimer = 0;
  let undoCallback = null;

  function hideToast() {
    clearTimeout(toastTimer);
    undoCallback = null;
    if (!toast) return;
    toast.classList.remove('show', 'has-undo');
    if (toastUndoBtn) toastUndoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  function showToast(message, durationMs = 1800, onUndo = null) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    undoCallback = typeof onUndo === 'function' ? onUndo : null;
    toastText.textContent = String(message ?? '');
    if (toastUndoBtn) toastUndoBtn.hidden = !undoCallback;
    toast.classList.toggle('has-undo', Boolean(undoCallback));
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  if (toastUndoBtn) {
    toastUndoBtn.addEventListener('click', () => {
      const fn = undoCallback;
      hideToast();
      if (fn) fn();
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function saveState(nextState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      return true;
    } catch {
      showToast('Browser storage is full or blocked. Export CSV/JSON to avoid data loss.', 3500);
      return false;
    }
  }

  let state = loadState();
  let selectedYear = todayLocalISO().slice(0, 4);
  let selectedCategory = 'business';
  let editingId = null;
  let clearArmedUntil = 0;

  window.__hasUnsavedMileageDraft = () => Boolean(
    editingId ||
    el('milesInput')?.value.trim() ||
    el('odoEndInput')?.value.trim() ||
    el('routeInput')?.value.trim() ||
    el('purposeInput')?.value.trim()
  );

  // Version & static i18n text wiring
  if (typeof RELEASE === 'string') {
    el('version').textContent = RELEASE;
  }
  const t = (typeof messages !== 'undefined' && messages.en) ? messages.en : {};
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb && typeof RELEASE === 'string') {
    const params = new URLSearchParams({ app: 'us-mileage-log', v: RELEASE, lang: 'en' });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  // Render bolded IRS audit guide paragraphs safely without innerHTML
  function fillBoldParagraph(node, text) {
    if (!node || !text) return;
    node.replaceChildren();
    const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    for (const part of parts) {
      if (part.startsWith('**') && part.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        node.append(strong);
      } else {
        node.append(document.createTextNode(part));
      }
    }
  }
  fillBoldParagraph(el('auditGuideP1'), t.auditGuide1);
  fillBoldParagraph(el('auditGuideP2'), t.auditGuide2);

  function getLastOdometer() {
    for (const trip of state.trips) {
      if (trip.odoEnd !== null && trip.odoEnd !== undefined) return trip.odoEnd;
    }
    return null;
  }

  function setEntryMode(mode) {
    state.entryMode = mode === 'odo' ? 'odo' : 'miles';
    const isOdo = state.entryMode === 'odo';
    el('milesPanel').hidden = isOdo;
    el('odoPanel').hidden = !isOdo;
    el('modeMilesBtn').classList.toggle('active', !isOdo);
    el('modeOdoBtn').classList.toggle('active', isOdo);
    el('modeMilesBtn').setAttribute('aria-pressed', String(!isOdo));
    el('modeOdoBtn').setAttribute('aria-pressed', String(isOdo));
    if (isOdo && !el('odoStartInput').value.trim()) {
      const last = getLastOdometer();
      if (last !== null) el('odoStartInput').value = last.toFixed(1);
    }
    saveState(state);
    updateLivePreview();
  }

  function setCategory(cat) {
    selectedCategory = CATEGORIES.includes(cat) ? cat : 'business';
    for (const btn of document.querySelectorAll('.cat-pill')) {
      const active = btn.dataset.cat === selectedCategory;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    updateLivePreview();
  }

  function getDraftMiles() {
    if (state.entryMode === 'odo') {
      const s = Number(el('odoStartInput').value);
      const e = Number(el('odoEndInput').value);
      if (el('odoStartInput').value === '' || el('odoEndInput').value === '' || !Number.isFinite(s) || !Number.isFinite(e)) {
        return { miles: 0, valid: false, odoStart: null, odoEnd: null };
      }
      if (e <= s) return { miles: 0, valid: false, error: 'End odometer must exceed start', odoStart: s, odoEnd: e };
      return { miles: roundMiles(e - s), valid: true, odoStart: roundMiles(s), odoEnd: roundMiles(e) };
    }
    const m = Number(el('milesInput').value);
    if (el('milesInput').value === '' || !Number.isFinite(m) || m <= 0) {
      return { miles: 0, valid: false, odoStart: null, odoEnd: null };
    }
    return { miles: roundMiles(m), valid: true, odoStart: null, odoEnd: null };
  }

  function updateLivePreview() {
    const dateVal = el('tripDate').value || todayLocalISO();
    const draft = getDraftMiles();
    const info = getIrsRateInfo(dateVal, selectedCategory);
    const preview = el('livePreview');
    if (draft.error) {
      preview.textContent = draft.error;
      return;
    }
    const calc = computeTripDeduction(draft.miles, dateVal, selectedCategory);
    const suffix = info.estimated ? ' (est. rate)' : '';
    preview.textContent = `${calc.miles.toFixed(1)} mi × ${formatRate(calc.rate)} = ${formatUsd(calc.amount)}${suffix}`;
  }

  function syncYearOptions() {
    const select = el('yearFilter');
    const years = new Set(['2026', '2025', '2024', '2023']);
    const curYear = todayLocalISO().slice(0, 4);
    years.add(curYear);
    for (const trip of state.trips) years.add(trip.date.slice(0, 4));
    const sorted = [...years].sort((a, b) => b.localeCompare(a));
    select.replaceChildren();
    for (const y of sorted) select.add(new Option(y, y));
    select.add(new Option('All Years', 'all'));
    if (![...select.options].some(o => o.value === selectedYear)) selectedYear = curYear;
    select.value = selectedYear;
  }

  function getFilteredTrips(includeSearchAndCat = true) {
    const query = includeSearchAndCat ? el('searchInput').value.trim().toLowerCase() : '';
    const catFilter = includeSearchAndCat ? el('catFilter').value : 'all';
    return state.trips.filter(trip => {
      if (selectedYear !== 'all' && !trip.date.startsWith(selectedYear + '-')) return false;
      if (catFilter !== 'all' && trip.category !== catFilter) return false;
      if (query) {
        const hay = `${trip.route} ${trip.purpose} ${trip.date}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderSummary() {
    const yearTrips = getFilteredTrips(false);
    const byCat = {
      business: { miles: 0, amount: 0 },
      medical: { miles: 0, amount: 0 },
      moving: { miles: 0, amount: 0 },
      charity: { miles: 0, amount: 0 }
    };
    let totalMiles = 0;
    let totalAmount = 0;

    for (const trip of yearTrips) {
      const calc = computeTripDeduction(trip.miles, trip.date, trip.category);
      totalMiles = roundMiles(totalMiles + calc.miles);
      totalAmount = roundCents(totalAmount + calc.amount);
      const bucket = byCat[trip.category] || byCat.business;
      bucket.miles = roundMiles(bucket.miles + calc.miles);
      bucket.amount = roundCents(bucket.amount + calc.amount);
    }

    el('summaryPeriod').textContent = selectedYear === 'all'
      ? 'All-Time Estimated IRS Deduction'
      : `${selectedYear} Estimated IRS Deduction`;
    el('totalDeduction').textContent = formatUsd(totalAmount);
    el('totalMiles').textContent = `${totalMiles.toFixed(1)} mi`;
    el('tripCount').textContent = `${yearTrips.length} ${yearTrips.length === 1 ? 'trip' : 'trips'}`;

    const grid = el('catSummary');
    grid.replaceChildren();
    for (const cat of CATEGORIES) {
      const cell = document.createElement('div');
      cell.className = 'cat-stat';
      const label = document.createElement('span');
      label.textContent = CATEGORY_LABELS[cat];
      const val = document.createElement('strong');
      val.textContent = formatUsd(byCat[cat].amount);
      const mi = document.createElement('small');
      mi.textContent = `${byCat[cat].miles.toFixed(1)} mi`;
      cell.append(label, val, mi);
      grid.append(cell);
    }
  }

  function renderRecentChips() {
    const container = el('recentChips');
    const seen = new Set();
    const combos = [];
    for (const trip of state.trips) {
      if (!trip.route && !trip.purpose) continue;
      const key = `${trip.route}|${trip.purpose}|${trip.category}`;
      if (seen.has(key)) continue;
      seen.add(key);
      combos.push(trip);
      if (combos.length >= 4) break;
    }
    container.replaceChildren();
    container.hidden = combos.length === 0;
    for (const sample of combos) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip-btn';
      chip.textContent = sample.route || sample.purpose;
      chip.title = `${sample.route} — ${sample.purpose}`.trim();
      chip.addEventListener('click', () => {
        el('routeInput').value = sample.route;
        el('purposeInput').value = sample.purpose;
        setCategory(sample.category);
        showToast('Route & purpose filled');
      });
      container.append(chip);
    }
  }

  function resetForm(keepDate = true) {
    editingId = null;
    el('formTitle').textContent = 'Log Trip';
    el('saveTripLabel').textContent = 'Log Trip';
    el('cancelEditBtn').hidden = true;
    if (!keepDate) el('tripDate').value = todayLocalISO();
    el('milesInput').value = '';
    el('odoEndInput').value = '';
    const last = getLastOdometer();
    el('odoStartInput').value = last !== null ? last.toFixed(1) : '';
    el('routeInput').value = '';
    el('purposeInput').value = '';
    updateLivePreview();
  }

  function startEdit(trip) {
    editingId = trip.id;
    el('formTitle').textContent = 'Edit Trip';
    el('saveTripLabel').textContent = 'Save Changes';
    el('cancelEditBtn').hidden = false;
    el('tripDate').value = trip.date;
    setCategory(trip.category);
    if (trip.odoStart !== null && trip.odoEnd !== null) {
      setEntryMode('odo');
      el('odoStartInput').value = trip.odoStart.toFixed(1);
      el('odoEndInput').value = trip.odoEnd.toFixed(1);
    } else {
      setEntryMode('miles');
      el('milesInput').value = trip.miles.toFixed(1);
    }
    el('routeInput').value = trip.route;
    el('purposeInput').value = trip.purpose;
    updateLivePreview();
    el('formTitle').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderTrips() {
    const list = el('tripList');
    const empty = el('emptyState');
    const trips = getFilteredTrips(true);
    list.replaceChildren();
    empty.hidden = trips.length > 0;
    el('loadSampleBtn').hidden = state.trips.length > 0;
    el('emptyMsg').textContent = state.trips.length > 0
      ? 'No trips match your current year or search filter.'
      : 'No trips logged yet. Add your first trip above, or load sample entries to preview an audit-ready log.';

    const vehText = state.vehicle ? `Vehicle: ${state.vehicle} · ` : '';
    const yearLabel = selectedYear === 'all' ? 'All Years' : `Tax Year ${selectedYear}`;
    el('printMeta').textContent = `${vehText}${yearLabel} · ${trips.length} trip(s) · Generated ${todayLocalISO()}`;

    for (const trip of trips) {
      const calc = computeTripDeduction(trip.miles, trip.date, trip.category);
      const li = document.createElement('li');
      li.className = 'trip-row';

      const mainCol = document.createElement('div');
      mainCol.className = 'trip-main';

      const top = document.createElement('div');
      top.className = 'trip-top';
      const dateEl = document.createElement('span');
      dateEl.textContent = trip.date;
      const badge = document.createElement('span');
      badge.className = 'cat-badge';
      badge.dataset.cat = trip.category;
      badge.textContent = CATEGORY_LABELS[trip.category] || trip.category;
      const rateEl = document.createElement('span');
      rateEl.textContent = formatRate(calc.rate);
      top.append(dateEl, badge, rateEl);

      const routeEl = document.createElement('div');
      routeEl.className = 'trip-route';
      routeEl.textContent = trip.route || 'Unspecified route';

      const purposeEl = document.createElement('div');
      purposeEl.className = 'trip-purpose';
      purposeEl.textContent = trip.purpose || 'No business purpose note';

      mainCol.append(top, routeEl, purposeEl);

      if (trip.odoStart !== null && trip.odoEnd !== null) {
        const odoEl = document.createElement('div');
        odoEl.className = 'trip-odo';
        odoEl.textContent = `Odometer: ${trip.odoStart.toFixed(1)} → ${trip.odoEnd.toFixed(1)} mi`;
        mainCol.append(odoEl);
      }

      const sideCol = document.createElement('div');
      sideCol.className = 'trip-side';
      const dedEl = document.createElement('div');
      dedEl.className = 'trip-deduction';
      dedEl.textContent = `+${formatUsd(calc.amount)}`;
      const miEl = document.createElement('div');
      miEl.className = 'trip-miles';
      miEl.textContent = `${calc.miles.toFixed(1)} mi`;

      const rowActions = document.createElement('div');
      rowActions.className = 'trip-row-actions';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'row-btn';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', `Edit trip on ${trip.date}`);
      editBtn.addEventListener('click', () => startEdit(trip));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'row-btn delete-btn';
      delBtn.textContent = 'Delete';
      delBtn.setAttribute('aria-label', `Delete trip on ${trip.date}`);
      delBtn.addEventListener('click', () => {
        const snapshot = state.trips.slice();
        state.trips = state.trips.filter(x => x.id !== trip.id);
        if (editingId === trip.id) resetForm();
        saveState(state);
        renderAll();
        showToast('Trip deleted', 4500, () => {
          state.trips = snapshot;
          saveState(state);
          renderAll();
          showToast('Trip restored');
        });
      });

      rowActions.append(editBtn, delBtn);
      sideCol.append(dedEl, miEl, rowActions);
      li.append(mainCol, sideCol);
      list.append(li);
    }
  }

  function renderAll() {
    syncYearOptions();
    renderSummary();
    renderRecentChips();
    renderTrips();
    updateLivePreview();
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Event wiring
  el('tripDate').value = todayLocalISO();
  el('vehicleInput').value = state.vehicle;

  el('help').addEventListener('click', () => {
    clearArmedUntil = 0;
    el('clearAllBtn').textContent = 'Clear All Trips';
    dialog.showModal();
  });

  el('yearFilter').addEventListener('change', () => {
    selectedYear = el('yearFilter').value;
    renderSummary();
    renderTrips();
  });

  el('modeMilesBtn').addEventListener('click', () => setEntryMode('miles'));
  el('modeOdoBtn').addEventListener('click', () => setEntryMode('odo'));

  for (const btn of document.querySelectorAll('.cat-pill')) {
    btn.addEventListener('click', () => setCategory(btn.dataset.cat));
  }

  el('tripDate').addEventListener('input', updateLivePreview);
  el('milesInput').addEventListener('input', updateLivePreview);
  el('odoStartInput').addEventListener('input', updateLivePreview);
  el('odoEndInput').addEventListener('input', updateLivePreview);

  el('roundTripBtn').addEventListener('click', () => {
    const cur = Number(el('milesInput').value);
    if (!Number.isFinite(cur) || cur <= 0) {
      el('milesInput').focus();
      showToast('Enter one-way miles first');
      return;
    }
    el('milesInput').value = roundMiles(cur * 2).toFixed(1);
    updateLivePreview();
    showToast('Doubled for round trip');
  });

  el('cancelEditBtn').addEventListener('click', () => {
    resetForm(false);
    showToast('Edit canceled');
  });

  el('saveTripBtn').addEventListener('click', () => {
    const dateVal = el('tripDate').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      el('tripDate').focus();
      showToast('Select a valid trip date');
      return;
    }
    const draft = getDraftMiles();
    if (!draft.valid) {
      const target = state.entryMode === 'odo' ? el('odoEndInput') : el('milesInput');
      target.focus();
      showToast(draft.error || 'Enter miles or odometer readings');
      return;
    }
    const route = el('routeInput').value.trim();
    const purpose = el('purposeInput').value.trim();
    if (!route && !purpose) {
      el('routeInput').focus();
      showToast('Add a route or business purpose for IRS records');
      return;
    }

    const entry = {
      id: editingId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: dateVal,
      category: selectedCategory,
      miles: draft.miles,
      odoStart: draft.odoStart,
      odoEnd: draft.odoEnd,
      route,
      purpose,
      createdAt: Date.now()
    };

    const wasEdit = Boolean(editingId);
    if (wasEdit) {
      state.trips = state.trips.map(t => t.id === editingId ? { ...entry, createdAt: t.createdAt } : t);
    } else {
      state.trips.unshift(entry);
    }
    state.trips.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    selectedYear = dateVal.slice(0, 4);
    saveState(state);
    resetForm(true);
    renderAll();
    const calc = computeTripDeduction(entry.miles, entry.date, entry.category);
    showToast(wasEdit ? `Updated (${formatUsd(calc.amount)})` : `Logged ${entry.miles.toFixed(1)} mi (+${formatUsd(calc.amount)})`);
  });

  el('searchInput').addEventListener('input', renderTrips);
  el('catFilter').addEventListener('change', renderTrips);

  el('exportCsvBtn').addEventListener('click', () => {
    const rows = getFilteredTrips(true);
    if (!rows.length) {
      showToast('No trips to export');
      return;
    }
    const csv = buildCsv(rows, state.vehicle);
    const tag = selectedYear === 'all' ? 'all-years' : selectedYear;
    triggerDownload(`irs-mileage-log-${tag}.csv`, csv, 'text/csv;charset=utf-8');
    showToast(`Exported ${rows.length} trip(s) to CSV`);
  });

  el('printLogBtn').addEventListener('click', () => {
    const rows = getFilteredTrips(true);
    if (!rows.length) {
      showToast('Log at least one trip before printing');
      return;
    }
    if (typeof window.print === 'function') {
      window.print();
    }
  });

  el('loadSampleBtn').addEventListener('click', () => {
    if (state.trips.length) return;
    state.trips = makeSampleTrips();
    selectedYear = state.trips[0].date.slice(0, 4);
    saveState(state);
    renderAll();
    showToast('Sample IRS trips loaded');
  });

  el('vehicleInput').addEventListener('input', () => {
    state.vehicle = el('vehicleInput').value.trim().slice(0, 60);
    saveState(state);
    renderTrips();
  });

  el('exportJsonBtn').addEventListener('click', () => {
    const payload = JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
    triggerDownload(`us-mileage-log-backup-${todayLocalISO()}.json`, payload, 'application/json');
    showToast('JSON backup downloaded');
  });

  el('importJsonBtn').addEventListener('click', () => {
    el('importJsonInput').value = '';
    el('importJsonInput').click();
  });

  el('importJsonInput').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = normalizeState(JSON.parse(text));
      if (!parsed.trips.length && !parsed.vehicle) {
        showToast('No valid trips found in JSON file', 3000);
        return;
      }
      const prev = JSON.stringify(state);
      state = parsed;
      el('vehicleInput').value = state.vehicle;
      saveState(state);
      renderAll();
      showToast(`Imported ${state.trips.length} trip(s)`, 4500, () => {
        try { state = normalizeState(JSON.parse(prev)); } catch { state = defaultState(); }
        el('vehicleInput').value = state.vehicle;
        saveState(state);
        renderAll();
        showToast('Import reverted');
      });
    } catch {
      showToast('Invalid JSON backup file', 3000);
    }
  });

  el('clearAllBtn').addEventListener('click', () => {
    if (!state.trips.length) {
      showToast('Logbook is already empty');
      return;
    }
    const now = Date.now();
    if (now > clearArmedUntil) {
      clearArmedUntil = now + 4000;
      el('clearAllBtn').textContent = 'Tap again to clear';
      setTimeout(() => {
        if (Date.now() > clearArmedUntil) el('clearAllBtn').textContent = 'Clear All Trips';
      }, 4100);
      return;
    }
    clearArmedUntil = 0;
    el('clearAllBtn').textContent = 'Clear All Trips';
    const snapshot = state.trips.slice();
    state.trips = [];
    saveState(state);
    resetForm(false);
    renderAll();
    showToast('All trips cleared', 4500, () => {
      state.trips = snapshot;
      saveState(state);
      renderAll();
      showToast('Trips restored');
    });
  });

  el('shareAppBtn').addEventListener('click', async () => {
    const shareUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/us-mileage-log/'
      : location.origin + location.pathname;
    const shareData = {
      title: 'Zero-GPS IRS Mileage Log (US)',
      text: t.shareText,
      url: shareUrl
    };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(`${shareData.text} ${shareUrl}`);
        showToast(t.shareCopied || 'App link copied.');
        return;
      } catch {}
    }
    showToast(shareUrl, 3200);
  });

  setEntryMode(state.entryMode);
  renderAll();
}

if (typeof module !== 'undefined') {
  module.exports = {
    IRS_RATE_SCHEDULE,
    CATEGORIES,
    getIrsRateInfo,
    computeTripDeduction,
    buildCsv,
    csvSafeCell,
    sanitizeTrip,
    normalizeState,
    makeSampleTrips
  };
}
