/* 马原刷题室 — zero-dependency, offline-first study app. */
(function () {
  'use strict';

  const DATA = window.MARX_DATA;
  const main = document.getElementById('main');
  const navRoot = document.getElementById('navRoot');
  const dock = document.getElementById('dock');
  const toastEl = document.getElementById('toast');
  const dialog = document.getElementById('kpDialog');
  const dialogBody = document.getElementById('kpDialogBody');
  const gamepadStrip = document.getElementById('gamepadStrip');
  const gamepadStripMap = document.getElementById('gamepadStripMap');
  const gamepadConfigButton = document.getElementById('gamepadConfigButton');
  const gamepadIntroDialog = document.getElementById('gamepadIntro');
  const gamepadIntroBody = document.getElementById('gamepadIntroBody');
  const gamepadSettingsDialog = document.getElementById('gamepadSettings');
  const gamepadSettingsBody = document.getElementById('gamepadSettingsBody');
  const fontDialog = document.getElementById('fontDialog');
  const fontRange = document.getElementById('fontRange');
  const fontValue = document.getElementById('fontValue');
  const fontDialogClose = document.getElementById('fontDialogClose');
  const importFile = document.getElementById('importFile');
  const footer = document.getElementById('footer');
  const STORAGE_KEY = 'marx-quiz-v1';
  const FONT_SCALE_KEY = 'marx-quiz-font-scale-v1';
  const FONT_MIN = 50;
  const FONT_MAX = 500;
  const FONT_STEP = 5;
  const APP_VERSION = 2;

  if (!DATA || !Array.isArray(DATA.questions) || !DATA.questions.length) {
    main.innerHTML = '<div class="loading-screen"><div><strong>题卷没有加载成功</strong><span>请刷新页面重试</span></div></div>';
    return;
  }

  const QS = DATA.questions;
  const Q = Object.fromEntries(QS.map(q => [q.id, q]));
  const KP = Object.fromEntries(DATA.kps.map(k => [k.id, k]));
  const CH = Object.fromEntries(DATA.chapters.map(c => [c.id, c]));
  const KP_IDS = new Set(DATA.kps.map(k => k.id));
  const ALL_KPS = DATA.kps.map(k => k.id);
  const MODE_LABELS = { all: '全部题型', single: '单项选择', multi: '多项选择' };
  const ORDER_LABELS = { ordered: '顺序练习', random: '随机打乱' };

  const ICONS = {
    arrow: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>',
    close: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    refresh: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.7-4L3 7m0-4v4h4M4 13a8 8 0 0 0 14.7 4L21 17m0 4v-4h-4"/></svg>',
    clock: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    book: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8M8 11h6"/></svg>',
    trash: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>',
    download: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16"/></svg>',
    upload: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M4 20h16"/></svg>',
    play: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    layers: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></svg>'
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function stemHtml(value) {
    return esc(value).replace(/（\s*）/g, match => '<span class="q-blank">' + match + '</span>');
  }
  function icon(name) { return ICONS[name] || ''; }
  function now() { return Date.now(); }
  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }
  function letterList(letters) { return (letters || []).join(''); }
  function qShort(q) { return q.stem.length > 76 ? q.stem.slice(0, 75) + '…' : q.stem; }
  function kpName(kpId) { return KP[kpId] ? KP[kpId].name : kpId; }
  function modeLabel(mode) { return MODE_LABELS[mode] || '练习'; }
  function qTypeLabel(q) { return q.kind === 'multi' ? '多项选择' : '单项选择'; }
  function optionOrder(session, q) {
    const raw = session && session.optionOrders && session.optionOrders[q.id];
    return validOptionOrder(q, raw) || q.options.map(o => o.key);
  }
  // Convert internal (original) option keys into the letters shown in the
  // current shuffled order. The original keys remain the source of truth for
  // answers, statistics and the wrong-question book.
  function shownLabels(q, originals, order) {
    const picked = new Set(originals || []);
    return order.map((orig, i) => picked.has(orig) ? 'ABCD'[i] : null).filter(Boolean);
  }
  // Four explanations quote option letters ("A、C、D"). Translate those
  // references to the letters of the order in which the question was shown.
  function shownExplanation(q, order) {
    const valid = validOptionOrder(q, Array.isArray(order) ? order.join('') : order);
    if (!valid) return q.why;
    const map = {};
    valid.forEach((orig, i) => { map[orig] = 'ABCD'[i]; });
    return q.why.replace(/(?<![A-Za-z])([A-D])(?![A-Za-z])/g, letter => map[letter] || letter);
  }
  function scopeQuestions(scope) {
    const sc = scope || { mode: 'all', kps: [] };
    let qs = QS;
    if (sc.mode && sc.mode !== 'all') qs = qs.filter(q => q.kind === sc.mode);
    if (Array.isArray(sc.kps) && sc.kps.length) {
      const set = new Set(sc.kps);
      qs = qs.filter(q => set.has(q.kp));
    }
    return qs;
  }
  function scopeText(scope) {
    const sc = scope || { mode: 'all', kps: [] };
    const kp = sc.kps && sc.kps.length ? '已选 ' + sc.kps.length + ' 个知识点' : '全部知识点';
    return modeLabel(sc.mode || 'all') + ' · ' + kp;
  }
  const QUICK_SCOPE_RE = /^(all|single|multi):?(?:k[0-9]{2}(?:,k[0-9]{2})*)?$/;
  function scopeKeyOf(scope) {
    const sc = scope || { mode: 'all', kps: [] };
    return (sc.mode || 'all') + ':' + (Array.isArray(sc.kps) ? sc.kps.slice().sort().join(',') : '');
  }
  function idsForScopeKey(key) {
    const m = QUICK_SCOPE_RE.exec(String(key || ''));
    if (!m) return [];
    const kps = m[2] ? m[2].split(',').filter(Boolean) : [];
    return scopeQuestions({ mode: m[1], kps }).map(q => q.id);
  }
  function quickCoverage(key) {
    const ids = idsForScopeKey(key);
    const allowed = new Set(ids);
    const seen = new Set(Array.isArray(state.quickSeen && state.quickSeen[key]) ? state.quickSeen[key] : []);
    let count = 0;
    for (const id of ids) if (seen.has(id) && allowed.has(id)) count += 1;
    return { total: ids.length, seen: count, remaining: ids.length - count };
  }

  function defaultState() {
    return {
      version: APP_VERSION,
      wrong: [],
      stats: {},
      history: [],
      rounds: [],
      cursors: {},
      quickSeen: {},
      session: null,
      legacy: null,
      migration: null,
      settings: {
        selectedKps: [],
        mode: 'all',
        order: 'ordered',
        practiceMode: 'quick',
        count: 20,
        shuffleOptions: false
      }
    };
  }

  function cleanStat(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const int = (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    };
    const picked = Array.isArray(s.lastPicked) ? [...new Set(s.lastPicked.map(String).filter(x => /^[A-D]$/.test(x)))].sort() : [];
    const shown = value => typeof value === 'string' && /^[A-D]*$/.test(value) ? value : null;
    return {
      attempts: int(s.attempts),
      correct: int(s.correct),
      wrong: int(s.wrong),
      lastResult: s.lastResult === 'correct' ? 'correct' : 'wrong',
      lastPicked: picked,
      lastPickedShown: shown(s.lastPickedShown),
      lastAnswerShown: shown(s.lastAnswerShown),
      lastOptionOrder: typeof s.lastOptionOrder === 'string' && /^[A-D]+$/.test(s.lastOptionOrder) ? s.lastOptionOrder : null,
      lastAt: Number(s.lastAt) || 0,
      lastWrongAt: Number(s.lastWrongAt) || 0
    };
  }

  function validOptionOrder(q, raw) {
    if (!q || typeof raw !== 'string') return null;
    const keys = q.options.map(o => o.key);
    const order = [...raw];
    if (order.length !== keys.length || new Set(order).size !== keys.length) return null;
    return order.every(k => keys.includes(k)) ? order : null;
  }

  function normalizeSession(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.queue) || !raw.queue.length) return null;
    let queue = [];
    for (const id of raw.queue) {
      if (Q[id] && !queue.includes(id)) queue.push(id);
    }
    if (!queue.length) return null;
    if (queue.length !== raw.queue.length) return null;
    let idx = Number.isInteger(raw.idx) ? raw.idx : 0;
    if (idx < 0) idx = 0;
    if (idx >= queue.length) return null;
    const shown = value => typeof value === 'string' && /^[A-D]*$/.test(value) ? value : null;
    let records = Array.isArray(raw.records) ? raw.records.filter(r => r && Q[r.id] && queue.includes(r.id)).map(r => ({
      id: r.id,
      picked: Array.isArray(r.picked) ? [...new Set(r.picked.map(String).filter(x => /^[A-D]$/.test(x)))].sort() : [],
      correct: !!r.correct,
      pickedShown: shown(r.pickedShown),
      answerShown: shown(r.answerShown)
    })) : [];
    if (records.length > idx + 1) records = records.slice(0, idx + 1);
    if (records.length < idx) return null;
    idx = Math.min(idx, queue.length - 1);
    if (records.length > idx) records = records.slice(0, idx + 1);
    let cur = raw.current && typeof raw.current === 'object' ? raw.current : {};
    let picked = Array.isArray(cur.picked) ? [...new Set(cur.picked.map(String).filter(x => /^[A-D]$/.test(x)))].sort() : [];
    let submitted = !!cur.submitted && records.length === idx + 1;
    if (submitted) {
      const rec = records[records.length - 1];
      picked = rec.picked;
    } else if (records.length === idx + 1) {
      records = records.slice(0, idx);
    }
    const optionOrders = {};
    for (const id of queue) {
      const q = Q[id];
      const order = validOptionOrder(q, raw.optionOrders && raw.optionOrders[id]);
      optionOrders[id] = (order || q.options.map(o => o.key)).join('');
    }
    const mode = raw.mode === 'cycle' ? 'cycle' : 'quick';
    const scopeMode = raw.scope && ['all', 'single', 'multi'].includes(raw.scope.mode) ? raw.scope.mode : 'all';
    const scopeKps = raw.scope && Array.isArray(raw.scope.kps) ? [...new Set(raw.scope.kps.filter(id => KP_IDS.has(id)))] : [];
    const coverageKey = typeof raw.coverageKey === 'string' && QUICK_SCOPE_RE.test(raw.coverageKey) ? raw.coverageKey : null;
    return {
      id: String(raw.id || ('session-' + (raw.startedAt || now()))),
      queue,
      idx,
      current: { picked, submitted, correct: submitted ? records[records.length - 1].correct : null },
      records: submitted ? records : records.filter((_, n) => n < idx),
      startedAt: Number(raw.startedAt) || now(),
      label: String(raw.label || '练习'),
      mode,
      round: mode === 'cycle' ? Math.max(1, Number(raw.round) || 1) : 0,
      scope: { mode: scopeMode, kps: scopeKps },
      optionOrders,
      shuffleOptions: !!raw.shuffleOptions,
      coverageKey: mode === 'quick' ? coverageKey : null
    };
  }

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const fromVersion = Number(raw.version) || 0;
    const legacyUpgrade = fromVersion < APP_VERSION;
    base.wrong = Array.isArray(raw.wrong) ? [...new Set(raw.wrong.filter(id => Q[id]))] : [];
    let mappedStats = 0;
    const unmappedStats = {};
    if (raw.stats && typeof raw.stats === 'object') {
      for (const [id, value] of Object.entries(raw.stats)) {
        if (Q[id] && value && typeof value === 'object') {
          base.stats[id] = cleanStat(value);
          mappedStats += 1;
        } else if (Array.isArray(raw.stats) || value != null) {
          unmappedStats[id] = value;
        }
      }
    }
    if (Array.isArray(raw.history)) {
      base.history = raw.history.filter(h => h && typeof h === 'object').map(h => ({
        id: String(h.id || ('h-' + (h.endedAt || 0))),
        endedAt: Number(h.endedAt) || 0,
        total: Number(h.total) || 0,
        correct: Number(h.correct) || 0,
        accuracy: Number(h.accuracy) || 0,
        duration: Number(h.duration) || 0,
        label: String(h.label || '练习'),
        mode: h.mode === 'cycle' ? 'cycle' : 'quick',
        round: h.mode === 'cycle' ? (Number(h.round) || 0) : 0
      })).filter(h => h.total > 0 && h.endedAt > 0);
    }
    if (Array.isArray(raw.rounds)) {
      base.rounds = raw.rounds.filter(r => r && typeof r === 'object' && Number(r.total) > 0).map((r, i) => ({
        id: String(r.id || ('round-' + (Number(r.endedAt) || i))),
        round: Math.max(1, Number(r.round) || (i + 1)),
        label: String(r.label || '整轮循环'),
        total: Number(r.total) || 0,
        correct: Number(r.correct) || 0,
        accuracy: Number(r.accuracy) || 0,
        duration: Number(r.duration) || 0,
        startedAt: Number(r.startedAt) || 0,
        endedAt: Number(r.endedAt) || 0,
        shuffleOptions: !!r.shuffleOptions
      })).sort((a, b) => a.round - b.round);
    }
    if (raw.settings && typeof raw.settings === 'object') {
      base.settings.selectedKps = Array.isArray(raw.settings.selectedKps) ? [...new Set(raw.settings.selectedKps.filter(id => KP_IDS.has(id)))] : [];
      base.settings.mode = ['all', 'single', 'multi'].includes(raw.settings.mode) ? raw.settings.mode : 'all';
      base.settings.order = ['ordered', 'random'].includes(raw.settings.order) ? raw.settings.order : 'ordered';
      base.settings.practiceMode = ['quick', 'cycle'].includes(raw.settings.practiceMode) ? raw.settings.practiceMode : 'quick';
      const rawCount = Number(raw.settings.count);
      base.settings.count = Number.isFinite(rawCount) && rawCount >= 1 ? Math.min(DATA.meta.total, Math.floor(rawCount)) : 20;
      base.settings.shuffleOptions = !!raw.settings.shuffleOptions;
    }
    base.cursors = {};
    if (raw.cursors && typeof raw.cursors === 'object' && !Array.isArray(raw.cursors)) {
      for (const [key, value] of Object.entries(raw.cursors)) {
        const n = Number(value);
        if (QUICK_SCOPE_RE.test(key) && Number.isFinite(n) && n >= 0) {
          base.cursors[key] = Math.floor(n);
        }
      }
    }
    base.quickSeen = {};
    if (raw.quickSeen && typeof raw.quickSeen === 'object' && !Array.isArray(raw.quickSeen)) {
      for (const [key, value] of Object.entries(raw.quickSeen)) {
        if (!QUICK_SCOPE_RE.test(key) || !Array.isArray(value)) continue;
        const allowed = new Set(idsForScopeKey(key));
        base.quickSeen[key] = [...new Set(value.filter(id => allowed.has(id)))];
      }
    }
    // v2.1.x 及更早版本只保存了有序自由练习的游标。旧游标指向的题目
    // 视为本轮已覆盖，迁移后下一组从游标之后继续，不再绕回已刷过的题。
    for (const [key, n] of Object.entries(base.cursors)) {
      if (Object.prototype.hasOwnProperty.call(base.quickSeen, key) || n <= 0) continue;
      base.quickSeen[key] = idsForScopeKey(key).slice(0, n);
    }
    if (raw.legacy && typeof raw.legacy === 'object') base.legacy = raw.legacy;
    if (raw.migration && typeof raw.migration === 'object') {
      base.migration = {
        fromVersion: Number(raw.migration.fromVersion) || 0,
        noIds: !!raw.migration.noIds,
        at: Number(raw.migration.at) || 0,
        acknowledged: !!raw.migration.acknowledged
      };
    }
    if (legacyUpgrade) {
      const oldStatsPresent = raw.stats != null && (Array.isArray(raw.stats) ? raw.stats.length > 0 : Object.keys(raw.stats).length > 0);
      const noIds = oldStatsPresent && mappedStats === 0;
      base.migration = { fromVersion: fromVersion || 1, noIds, at: now(), acknowledged: false };
      if (noIds) {
        base.legacy = {
          version: fromVersion || 1,
          stats: raw.stats,
          wrong: Array.isArray(raw.wrong) ? raw.wrong.slice() : [],
          note: '旧版记录没有保存每题 ID；第一次新轮会重新展示全部题目，历史统计与错题记录原样保留。'
        };
      } else if (Object.keys(unmappedStats).length) {
        base.legacy = { ...(base.legacy || {}), version: fromVersion || 1, stats: unmappedStats };
      }
    } else if (Object.keys(unmappedStats).length && !base.legacy) {
      base.legacy = { version: fromVersion || APP_VERSION, stats: unmappedStats };
    }
    base.session = normalizeSession(raw.session);
    return base;
  }

  let migratedFrom = 0;
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const next = normalizeState(parsed);
        if ((Number(parsed.version) || 0) < APP_VERSION) migratedFrom = Number(parsed.version) || 1;
        return next;
      }
    } catch (err) { /* file:// or private mode may deny storage */ }
    return defaultState();
  }

  let state = loadState();
  let fontScale = loadFontScale();

  function clampFontScale(value) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return 100;
    return Math.max(FONT_MIN, Math.min(FONT_MAX, n));
  }
  function loadFontScale() {
    try { return localStorage.getItem(FONT_SCALE_KEY) ? clampFontScale(localStorage.getItem(FONT_SCALE_KEY)) : 100; }
    catch (err) { return 100; }
  }
  function syncFontDialog() {
    if (!fontDialog || !fontRange || !fontValue) return;
    fontRange.value = String(fontScale);
    fontValue.textContent = fontScale + '%';
    fontDialog.style.setProperty('--preview-scale', String(fontScale / 100));
    fontDialog.querySelectorAll('[data-font-size]').forEach(btn => {
      const active = Number(btn.dataset.fontSize) === fontScale;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const trigger = document.querySelector('.font-btn');
    if (trigger) {
      trigger.title = '调整页面字号（当前 ' + fontScale + '%）';
      trigger.setAttribute('aria-label', '调整页面字号，当前 ' + fontScale + '%');
    }
  }
  function applyFontScale(value, persist) {
    fontScale = clampFontScale(value);
    const root = document.documentElement;
    root.style.setProperty('--font-scale', String(fontScale / 100));
    root.dataset.fontTier = fontScale >= 400 ? 'huge' : fontScale >= 180 ? 'xlarge' : 'normal';
    syncFontDialog();
    if (persist) {
      try { localStorage.setItem(FONT_SCALE_KEY, String(fontScale)); } catch (err) { /* storage can be unavailable on file:// */ }
    }
  }
  function openFontDialog() {
    if (!fontDialog) return;
    syncFontDialog();
    if (!fontDialog.open) fontDialog.showModal();
    fontRange.focus({ preventScroll: true });
  }

  let storageWarned = false;
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (err) {
      if (!storageWarned) {
        storageWarned = true;
        toast('浏览器不允许本地存储，本次记录可能不会保留');
      }
    }
  }
  if (migratedFrom) save();

  const ui = {
    view: 'home',
    summary: null,
    animateView: true,
    animateQuestion: true,
    focusAfter: null
  };

  let toastTimer = null;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  let autoTimer = null;
  function clearAutoTimer() {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }
  function scheduleAutoNext() {
    clearAutoTimer();
    autoTimer = setTimeout(() => {
      autoTimer = null;
      if (ui.view !== 'quiz' || !state.session) return;
      if (!state.session.current.submitted || !state.session.current.correct) return;
      nextQuestion();
    }, 1000);
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function formatDuration(ms) {
    const sec = Math.max(0, Math.round(ms / 1000));
    if (sec < 60) return sec + ' 秒';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m >= 60) {
      const h = Math.floor(m / 60);
      return h + ' 小时 ' + (m % 60) + ' 分';
    }
    return m + ' 分 ' + (s ? s + ' 秒' : '');
  }
  function formatDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function filteredQuestions() {
    const s = state.settings;
    let qs = QS;
    if (s.mode !== 'all') qs = qs.filter(q => q.kind === s.mode);
    if (s.selectedKps.length) {
      const set = new Set(s.selectedKps);
      qs = qs.filter(q => set.has(q.kp));
    }
    return qs;
  }
  function wrongIdsSorted() {
    return state.wrong.slice().sort((a, b) => (state.stats[b]?.lastWrongAt || 0) - (state.stats[a]?.lastWrongAt || 0));
  }
  function wrongCount() { return state.wrong.length; }
  function activeSessionSummary(s) {
    const correct = s.records.filter(r => r.correct).length;
    const answered = s.records.length;
    return { answered, correct, wrong: answered - correct };
  }
  function overallStats() {
    let attempts = 0, correct = 0, answeredQuestions = 0;
    const map = {};
    for (const q of QS) {
      const st = state.stats[q.id];
      if (st && st.attempts > 0) {
        attempts += st.attempts;
        correct += st.correct;
        answeredQuestions++;
        map[q.id] = st;
      }
    }
    return { attempts, correct, wrong: attempts - correct, answeredQuestions, map };
  }

  // ---------- navigation and shell ----------
  function navigate(view) {
    clearAutoTimer();
    if (view === 'quiz' && !state.session) view = 'home';
    if (view === 'summary' && !ui.summary) view = 'home';
    ui.view = view;
    ui.animateView = true;
    ui.animateQuestion = true;
    ui.focusAfter = null;
    window.scrollTo(0, 0);
    render();
  }

  function renderNav() {
    const active = ['quiz', 'summary', 'home'].includes(ui.view) ? 'home' : ui.view;
    const wc = wrongCount();
    const items = [
      { view: 'home', label: '练习' },
      { view: 'wrong', label: '错题本', badge: wc },
      { view: 'stats', label: '记录' }
    ];
    const navHtml = items.map(it => {
      const badge = typeof it.badge === 'number' ? '<span class="nav-badge ' + (it.badge ? '' : 'is-zero') + '">' + it.badge + '</span>' : '';
      return '<button class="nav-btn ' + (active === it.view ? 'is-active' : '') + '" type="button" data-nav="' + it.view + '"' + (active === it.view ? ' aria-current="page"' : '') + '>' + it.label + badge + '</button>';
    }).join('');
    navRoot.innerHTML = navHtml +
      '<button class="nav-btn font-btn" type="button" data-action="open-font-dialog" aria-haspopup="dialog" aria-controls="fontDialog" aria-label="调整页面字号，当前 ' + fontScale + '%" title="调整页面字号（当前 ' + fontScale + '%）"><span class="font-btn-glyph" aria-hidden="true">Aa</span><span class="font-btn-label" aria-hidden="true">字号</span></button>';
  }

  function renderDock() {
    if (ui.view !== 'home') {
      dock.hidden = true;
      dock.innerHTML = '';
      return;
    }
    dock.hidden = false;
    if (state.session && state.session.mode === 'cycle') {
      const st = activeSessionSummary(state.session);
      dock.innerHTML =
        '<div class="dock-info"><small>整轮循环 · 第 ' + state.session.round + ' 轮 · ' + esc(scopeText(state.session.scope)) + '</small><strong><em>' + st.answered + '</em> / ' + state.session.queue.length + ' 题</strong></div>' +
        '<button class="dock-btn" type="button" data-action="resume-session">' + icon('play') + '继续本轮</button>';
      return;
    }
    if (state.session) {
      const st = activeSessionSummary(state.session);
      const cov = state.session.coverageKey ? quickCoverage(state.session.coverageKey) : null;
      const info = cov ? '自由练习 · 本轮已覆盖 ' + cov.seen + ' / ' + cov.total : state.session.label;
      dock.innerHTML =
        '<div class="dock-info"><small>' + esc(info) + '</small><strong><em>' + st.answered + '</em> / ' + state.session.queue.length + ' 题</strong></div>' +
        '<button class="dock-btn" type="button" data-action="resume-session">' + icon('play') + '继续本组</button>';
      return;
    }
    const ps = state.settings;
    const pool = filteredQuestions().length;
    const selected = ps.selectedKps.length;
    const scope = selected ? '已选 ' + selected + ' 个知识点' : '全部知识点';
    const cycle = ps.practiceMode === 'cycle';
    const count = cycle ? pool : Math.min(pool, ps.count);
    const cov = cycle ? null : quickCoverage(scopeKeyOf({ mode: ps.mode, kps: ps.selectedKps }));
    let small = scope + ' · ' + modeLabel(ps.mode) + ' · ';
    let strong = '';
    let button = '开始练习';
    if (cycle) {
      small += '整轮循环';
      strong = '<em>' + count + '</em> 题 / 本轮';
      button = '开始整轮';
    } else if (!cov.seen) {
      small += '每组 ' + count + ' 题';
      strong = '<em>' + count + '</em> 题待练';
    } else if (!cov.remaining) {
      small += '本轮已全部覆盖';
      strong = '<em>' + count + '</em> 题 · 新一轮';
      button = '开始新一轮';
    } else {
      small += '本轮已覆盖 ' + cov.seen + ' / ' + cov.total;
      strong = '<em>' + Math.min(count, cov.remaining) + '</em> 题待练';
      button = '继续下一组';
    }
    dock.innerHTML =
      '<div class="dock-info"><small>' + esc(small) + '</small><strong>' + strong + '</strong></div>' +
      '<button class="dock-btn" type="button" data-action="start-home"' + (count ? '' : ' disabled') + '>' + icon('play') + button + '</button>';
  }

  function render(opts) {
    opts = opts || {};
    const y = window.scrollY;
    let html = '';
    if (ui.view === 'home') html = renderHome();
    else if (ui.view === 'quiz') html = renderQuiz();
    else if (ui.view === 'summary') html = renderSummary();
    else if (ui.view === 'wrong') html = renderWrong();
    else if (ui.view === 'stats') html = renderStats();
    else html = renderHome();
    main.innerHTML = '<div class="' + (ui.animateView ? 'view-enter' : '') + '">' + html + '</div>';
    renderNav();
    renderDock();
    footer.hidden = ui.view === 'quiz';
    const nextY = opts.preserveScroll ? y : 0;
    window.scrollTo(0, nextY);
    if (opts.keepQuizAnimation) ui.animateView = false;
    if (ui.animateView) ui.animateView = false;
    const focusSel = opts.focus || ui.focusAfter;
    if (focusSel) {
      setTimeout(() => {
        const el = document.querySelector(focusSel);
        if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
      }, 25);
    }
    ui.focusAfter = null;
  }

  // ---------- home ----------
  function migrationNoticeHTML() {
    const m = state.migration;
    if (!m || m.acknowledged) return '';
    const legacyStats = state.legacy && state.legacy.stats;
    const legacyCount = legacyStats ? (Array.isArray(legacyStats) ? legacyStats.length : Object.keys(legacyStats).length) : 0;
    let detail = '原有逐题正确率、错题和历史练习都已保留；新的「整轮循环」从第 1 轮开始单独记录，不会覆盖旧记录。';
    if (m.noIds) {
      detail = '旧版只保存了每题统计，没有保存题目 ID，无法把旧统计可靠映射到 398 道题。' + (legacyCount ? ' ' + legacyCount + ' 条旧统计已原样保留在本机备份中；' : '') + '错题清单和历史练习照常保留。第一次新轮会重新展示范围内全部题目，新统计从升级后重新累计。';
    }
    return '<section class="migration-banner" role="status" aria-label="旧版数据升级提示">' +
      '<span class="migration-mark" aria-hidden="true">升</span>' +
      '<div class="migration-copy"><strong>' + (m.noIds ? '已升级 · 旧版统计没有题目 ID' : '已升级到第 2 版 · 旧记录已保留') + '</strong><p>' + esc(detail) + '</p></div>' +
      '<button class="btn btn-paper btn-sm" type="button" data-action="ack-migration">我知道了</button>' +
      '</section>';
  }

  function renderHome() {
    let html = '';
    html += migrationNoticeHTML();
    if (state.session) {
      const s = state.session;
      const st = activeSessionSummary(s);
      html += '<section class="resume-banner view-enter">' +
        '<span class="resume-mark" aria-hidden="true">续</span>' +
        '<div class="resume-text"><strong>上次练习停在这里</strong><small>' + esc(s.label) + ' · 第 ' + (s.idx + 1) + ' / ' + s.queue.length + ' 题 · 已答 ' + st.answered + ' 题，答对 ' + st.correct + ' 题</small></div>' +
        '<div class="resume-actions"><button class="btn btn-ink btn-sm" type="button" data-action="resume-session">' + icon('arrow') + '继续作答</button><button class="btn btn-quiet danger" type="button" data-action="abandon-session">放弃</button></div>' +
        '</section>';
    }
    html += '<section class="hero">' +
      '<div class="hero-copy">' +
        '<div class="hero-kicker">MARXISM · FUNDAMENTALS</div>' +
        '<h1>马克思主义<br><span class="hero-gold">基本原理</span></h1>' +
        '<p class="hero-sub">选择题练习 · 398 题</p>' +
        '<p class="hero-lede">把零散的选择题，练成一张知识地图。按知识点刷题、即时核对、错题回溯，一页掌握核心考点。</p>' +
      '</div>' +
      '<aside class="hero-side" aria-label="题库概况">' +
        '<div class="hero-number"><strong>' + DATA.meta.total + '</strong><span>道题</span></div>' +
        '<div class="hero-stats">' +
          '<div class="hero-stat"><b>' + DATA.meta.single + '</b><small>单项选择</small></div>' +
          '<div class="hero-stat"><b>' + DATA.meta.multi + '</b><small>多项选择</small></div>' +
          '<div class="hero-stat"><b>' + DATA.meta.kpCount + '</b><small>知识点</small></div>' +
        '</div>' +
        '<p class="hero-quote">哲学家们只是用不同的方式解释世界，而问题在于改变世界。</p>' +
      '</aside>' +
    '</section>';

    if (ui.view === 'home' && !state.session) {
      // a quiet spacer balances the hero when there is no resume banner
      html += '';
    }

    const s = state.settings;
    const pool = filteredQuestions().length;
    const cycle = s.practiceMode === 'cycle';
    const effectiveCount = Math.min(pool, s.count);
    const quickCov = cycle ? null : quickCoverage(scopeKeyOf({ mode: s.mode, kps: s.selectedKps }));
    const countPresets = [10, 20, 30, 50];
    html += '<section class="section-block" aria-labelledby="settingsTitle">' +
      '<div class="section-head"><div><p class="section-kicker">STUDY SETUP</p><h2 class="section-title" id="settingsTitle">练习设置</h2></div></div>' +
      '<div class="panel settings-panel">' +
        '<div class="setting-row"><div class="setting-label"><strong>题型范围</strong><small>单项选择与多项选择可分开练</small></div>' +
          '<div class="segmented" role="group" aria-label="题型范围">' +
            '<button class="seg-btn ' + (s.mode === 'all' ? 'is-active' : '') + '" type="button" data-action="set-mode" data-mode="all" aria-pressed="' + (s.mode === 'all') + '">全部<small>' + DATA.meta.total + '</small></button>' +
            '<button class="seg-btn ' + (s.mode === 'single' ? 'is-active' : '') + '" type="button" data-action="set-mode" data-mode="single" aria-pressed="' + (s.mode === 'single') + '">单项选择<small>' + DATA.meta.single + '</small></button>' +
            '<button class="seg-btn ' + (s.mode === 'multi' ? 'is-active' : '') + '" type="button" data-action="set-mode" data-mode="multi" aria-pressed="' + (s.mode === 'multi') + '">多项选择<small>' + DATA.meta.multi + '</small></button>' +
          '</div></div>' +
        '<div class="setting-row"><div class="setting-label"><strong>练习模式</strong><small>' + (cycle ? '不删并题，每轮覆盖范围内全部题目，逐轮留成绩' : '按组连续刷，当前范围全部覆盖前不重复；覆盖完自动开始新一轮') + '</small></div>' +
          '<div class="segmented" role="group" aria-label="练习模式">' +
            '<button class="seg-btn ' + (!cycle ? 'is-active' : '') + '" type="button" data-action="set-practice-mode" data-value="quick" aria-pressed="' + (!cycle) + '">自由练习</button>' +
            '<button class="seg-btn ' + (cycle ? 'is-active' : '') + '" type="button" data-action="set-practice-mode" data-value="cycle" aria-pressed="' + (cycle) + '">整轮循环</button>' +
          '</div></div>' +
        (cycle ? '' :
        '<div class="setting-row"><div class="setting-label"><strong>每组题数</strong><small>最少 1 题，最多 ' + pool + ' 题；剩余题数不足时，本组按剩余题量收尾</small></div>' +
          '<div class="count-control"><div class="segmented" role="group" aria-label="每组题数快捷选项">' +
            countPresets.map(v => '<button class="seg-btn ' + (effectiveCount === v ? 'is-active' : '') + '" type="button" data-action="set-count" data-count="' + v + '" aria-pressed="' + (effectiveCount === v) + '"' + (v > pool ? ' disabled' : '') + '>' + v + '</button>').join('') +
          '</div>' +
          '<label class="count-custom"><span>自定义</span><input type="number" inputmode="numeric" min="1" max="' + Math.max(1, pool) + '" step="1" value="' + effectiveCount + '" data-count-input aria-label="自定义每组题数"><span>题</span></label>' +
          '</div></div>') +
      '<div class="setting-row"><div class="setting-label"><strong>出题顺序</strong><small>顺序或随机，都只从本轮尚未作答的题目中抽题</small></div>' +
          '<div class="segmented" role="group" aria-label="出题顺序">' +
            '<button class="seg-btn ' + (s.order === 'ordered' ? 'is-active' : '') + '" type="button" data-action="set-order" data-order="ordered" aria-pressed="' + (s.order === 'ordered') + '">顺序练习</button>' +
            '<button class="seg-btn ' + (s.order === 'random' ? 'is-active' : '') + '" type="button" data-action="set-order" data-order="random" aria-pressed="' + (s.order === 'random') + '">随机打乱</button>' +
          '</div></div>' +
        '<div class="setting-row"><div class="setting-label"><strong>选项顺序</strong><small>重排只改变 A–D 的显示位置，不改变考点与判分</small></div>' +
          '<div class="segmented" role="group" aria-label="选项顺序">' +
            '<button class="seg-btn ' + (!s.shuffleOptions ? 'is-active' : '') + '" type="button" data-action="set-shuffle-options" data-value="0" aria-pressed="' + (!s.shuffleOptions) + '">按原题顺序</button>' +
            '<button class="seg-btn ' + (s.shuffleOptions ? 'is-active' : '') + '" type="button" data-action="set-shuffle-options" data-value="1" aria-pressed="' + (s.shuffleOptions) + '">每次随机排列</button>' +
          '</div></div>' +
        '<div class="settings-foot">' +
          '<div class="selected-hint"><span class="dot"></span><span id="selectionHint">' + (s.selectedKps.length ? '已选 ' + s.selectedKps.length + ' 个知识点' : '未选择知识点，默认练习全部 35 个知识点') + (cycle ? ' · 每轮包含范围内全部 ' + pool + ' 题' : ' · 每组 ' + effectiveCount + ' 题 · 本轮已覆盖 ' + quickCov.seen + ' / ' + quickCov.total) + '</span></div>' +
          '<div class="quick-links">' +
            (wrongCount() ? '<button class="btn btn-quiet" type="button" data-action="start-wrong">只练错题 ' + wrongCount() + ' 道 ' + icon('arrow') + '</button>' : '') +
            '<button class="btn btn-quiet" type="button" data-action="go-wrong">打开错题本 ' + icon('arrow') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';

    html += '<section class="knowledge-section" aria-labelledby="knowledgeTitle">' +
      '<div class="knowledge-head"><div><p class="section-kicker">KNOWLEDGE MAP</p><h2 class="section-title" id="knowledgeTitle">按知识点练习</h2></div>' +
        '<div class="knowledge-tools"><span class="selected-hint" id="kpSelectionSummary">' + (s.selectedKps.length ? '已选 ' + s.selectedKps.length + ' 个知识点' : '未勾选 · 全部覆盖') + '</span><button class="btn btn-quiet" type="button" data-action="select-all-kps">全选</button><button class="btn btn-quiet" type="button" data-action="clear-kps"' + (s.selectedKps.length ? '' : ' disabled') + '>清空</button></div>' +
      '</div>' +
      '<div class="chapter-grid">';
    for (const ch of DATA.chapters) {
      const kps = ch.kps.map(id => KP[id]).filter(Boolean);
      html += '<section class="chapter-card" style="--ch-color:' + ch.color + '" data-chapter-card="' + ch.id + '">' +
        '<header class="chapter-head"><span class="chapter-tag">' + esc(ch.label) + '</span><h3>' + esc(ch.title) + '</h3><span class="chapter-count">' + ch.count + ' 题</span></header>' +
        '<div class="kp-list">' + kps.map(k => {
          const checked = s.selectedKps.includes(k.id);
          return '<div class="kp-row ' + (checked ? 'is-checked' : '') + '">' +
            '<label class="kp-option ' + (checked ? 'is-checked' : '') + '" data-kp-row="' + k.id + '">' +
              '<input type="checkbox" value="' + k.id + '" data-kp-toggle="' + k.id + '"' + (checked ? ' checked' : '') + '>' +
              '<span class="kp-box" aria-hidden="true"></span><span class="kp-id">' + k.id + '</span><span class="kp-name">' + esc(k.name) + '</span><span class="kp-count">' + k.count + '</span>' +
            '</label>' +
            '<button class="kp-info" type="button" data-action="show-kp" data-kp="' + k.id + '" aria-label="查看知识点 ' + esc(k.id + ' ' + k.name) + '" title="查看知识点卡片">i</button>' +
          '</div>';
        }).join('') + '</div></section>';
    }
    html += '</div><p class="knowledge-empty-note">提示：知识点可跨章节多选；不勾选时练习全部 35 个知识点。点击卡片上方可回到练习设置。</p></section>';
    return html;
  }

  // ---------- quiz ----------
  function questionClass(q, key, picked, submitted) {
    if (!submitted) return picked.includes(key) ? 'selected' : '';
    const isAnswer = q.answer.includes(key);
    const isPicked = picked.includes(key);
    if (isAnswer && isPicked) return 'correct';
    if (isAnswer && !isPicked) return 'missed';
    if (!isAnswer && isPicked) return 'wrong';
    return 'dim';
  }

  function optionMark(q, key, picked, submitted) {
    if (!submitted) return picked.includes(key) ? icon('check') : '';
    const isAnswer = q.answer.includes(key);
    const isPicked = picked.includes(key);
    if (isAnswer && isPicked) return icon('check');
    if (isAnswer && !isPicked) return icon('arrow');
    if (!isAnswer && isPicked) return icon('close');
    return '';
  }

  function answerLineHTML(q, picked, submitted, correct, order) {
    if (!submitted) return '';
    const displayOrder = validOptionOrder(q, Array.isArray(order) ? order.join('') : order) || q.options.map(o => o.key);
    const pickedShown = shownLabels(q, picked, displayOrder);
    const answerShown = shownLabels(q, q.answer, displayOrder);
    const missed = answerShown.filter(k => !pickedShown.includes(k));
    const extra = pickedShown.filter(k => !answerShown.includes(k));
    let flag = '';
    if (!correct && q.kind === 'multi') {
      if (missed.length && extra.length) flag = '<span class="result-flag">漏选 ' + missed.join('') + ' · 错选 ' + extra.join('') + '</span>';
      else if (missed.length) flag = '<span class="result-flag">漏选 ' + missed.join('') + '</span>';
      else if (extra.length) flag = '<span class="result-flag">错选 ' + extra.join('') + '</span>';
    }
    const yours = pickedShown.length ? '<span class="answer-letters">' + pickedShown.map(k => '<span class="answer-letter">' + k + '</span>').join('') + '</span>' : '未作答';
    const right = '<span class="answer-letters">' + answerShown.map(k => '<span class="answer-letter">' + k + '</span>').join('') + '</span>';
    return '<div class="result-answerline"><span class="ans-part">你的作答：<b>' + yours + '</b></span><span class="ans-sep">/</span><span class="ans-part">正确答案：<b class="ans-right">' + right + '</b></span>' + flag + '</div>';
  }

  function renderQuiz() {
    const s = state.session;
    if (!s) return renderHome();
    const q = Q[s.queue[s.idx]];
    const cur = s.current;
    const submitted = cur.submitted;
    const picked = cur.picked;
    const correct = !!cur.correct;
    const kp = KP[q.kp];
    const ch = CH[q.chapter || kp.chapter];
    const progress = pct(s.idx + (submitted ? 1 : 0), s.queue.length);
    const missed = q.answer.filter(k => !picked.includes(k));
    const extra = picked.filter(k => !q.answer.includes(k));
    const order = optionOrder(s, q);
    const shownAnswer = shownLabels(q, q.answer, order);
    let resultMessage = '';
    if (submitted) {
      if (correct) resultMessage = q.kind === 'multi' ? '选项与正确答案完全一致，得分。' : '判断正确。';
      else if (q.kind === 'multi') {
        if (missed.length && extra.length) resultMessage = '存在漏选与错选；多选题少选、错选均不得分。';
        else if (missed.length) resultMessage = '选对了部分选项但漏选；多选题少选不得分。';
        else resultMessage = '多选了不属于答案的选项；多选题错选不得分。';
      } else resultMessage = '本题考查的是「' + kp.name + '」，请对照正确答案。';
    }

    let optionsHtml = '';
    for (let pos = 0; pos < order.length; pos++) {
      const originalKey = order[pos];
      const opt = q.options.find(o => o.key === originalKey);
      const displayKey = 'ABCD'[pos];
      const cls = questionClass(q, opt.key, picked, submitted);
      optionsHtml += '<button class="option-btn ' + cls + '" type="button" data-action="choose" data-key="' + displayKey + '" data-orig="' + originalKey + '" aria-pressed="' + picked.includes(opt.key) + '"' + (submitted ? ' disabled' : '') + '>' +
        '<span class="option-key">' + displayKey + '</span><span class="option-text">' + esc(opt.text) + '</span><span class="option-mark" aria-hidden="true">' + optionMark(q, opt.key, picked, submitted) + '</span></button>';
    }

    const correctList = '<div class="correct-list"><span class="correct-list-title">正确答案 · ' + esc(shownAnswer.join('')) + '</span>' +
      order.map((k, pos) => q.answer.includes(k) ? '<div class="correct-list-item"><b>' + 'ABCD'[pos] + '.</b><span>' + esc(q.options.find(o => o.key === k).text) + '</span></div>' : '').join('') + '</div>';

    const related = kp.related.map(id => '<button class="related-chip" type="button" data-action="show-kp" data-kp="' + id + '">' + id + ' ' + esc(KP[id]?.short || '') + '</button>').join('');

    const kpBox = '<div class="kp-explain">' +
      '<div class="kp-topline"><span class="kp-code">' + kp.id + ' · ' + esc(ch.label) + '</span><h4>' + esc(kp.name) + '</h4></div>' +
      '<p class="kp-summary">' + esc(kp.summary) + '</p>' +
      '<div class="kp-tags">' + kp.keywords.map(x => '<span class="kp-tag">' + esc(x) + '</span>').join('') + '</div>' +
      '<div class="kp-related"><span>相关知识点</span>' + related + '</div>' +
    '</div>';

    let actionRow = '';
    if (!submitted) {
      const disabled = picked.length === 0 ? ' disabled' : '';
      let hint = q.kind === 'multi'
        ? (picked.length ? '已选 ' + picked.length + ' 项，选全才得分；少选、错选均不得分。' : '多选题：至少有两个正确选项；选全才得分。')
        : '选中一个选项后，点击「确认答案」。';
      actionRow = '<div class="quiz-actions"><div class="answer-hint" id="answerHint">' + hint + '</div><button class="btn btn-ink btn-lg" id="submitAnswer" type="button" data-action="submit-answer"' + disabled + '>' + icon('check') + '确认答案</button></div>';
    } else {
      const nextLabel = s.idx + 1 >= s.queue.length ? '查看本组结果' : '下一题';
      actionRow = '<div class="quiz-actions" style="justify-content:flex-end"><button class="btn btn-ink btn-lg" id="nextQuestion" type="button" data-action="next-question">' + nextLabel + ' ' + icon('arrow') + '</button></div>';
    }

    const result = submitted ? '<section class="result-panel ' + (correct ? 'is-correct' : 'is-wrong') + '" aria-live="polite">' +
      '<div class="result-top"><h2 class="result-title" id="resultTitle" tabindex="-1">' + (correct ? '回答正确' : (q.kind === 'multi' ? (missed.length ? '未选全' : '选多了') : '回答错误')) + '</h2><span class="result-message">' + (correct ? '扎实的一步 · 1 秒后自动继续' : '别急，先把这一题弄懂。') + '</span></div>' +
      answerLineHTML(q, picked, true, correct, order) +
      '<div class="result-message" style="margin-top:6px">' + resultMessage + '</div>' +
      '</section>' +
      '<section class="explain-card"><div class="explain-head"><h3>本题解析</h3><small>仅对应本题</small></div><p class="why-text">' + esc(shownExplanation(q, order)) + '</p>' + correctList + kpBox + '</section>' : '';

    return '<div class="quiz-wrap">' +
      '<div class="quiz-top"><div class="quiz-position"><span class="type-tag ' + q.kind + '">' + qTypeLabel(q) + '</span><strong>第 ' + (s.idx + 1) + ' / ' + s.queue.length + ' 题</strong><small>' + esc(s.label) + '</small></div><button class="btn btn-quiet" type="button" data-action="exit-quiz">暂时退出</button></div>' +
      '<div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:' + progress + '%"></div></div>' +
      '<article class="question-card' + (ui.animateQuestion ? ' animate-question' : '') + '">' +
        '<div class="q-meta"><span class="type-tag ' + q.kind + '">' + (q.kind === 'multi' ? '多选 · 选全才得分' : '单选 · 只有一个正确答案') + '</span><span class="difficulty">' + esc(q.difficulty || '易') + '</span><span class="kp-label"><b>' + kp.id + '</b>' + esc(kp.name) + '</span></div>' +
        '<h1 class="q-stem" id="questionTitle" tabindex="-1">' + stemHtml(q.stem) + '</h1>' +
        '<div class="options" role="group" aria-label="选项">' + optionsHtml + '</div>' +
        actionRow + result +
      '</article>' +
    '</div>';
  }

  function chooseOption(displayKey) {
    const s = state.session;
    if (!s || !s.current || s.current.submitted) return;
    const q = Q[s.queue[s.idx]];
    const pos = 'ABCD'.indexOf(displayKey);
    if (pos < 0) return;
    const order = optionOrder(s, q);
    const key = order[pos];
    if (!key) return;
    let picked = s.current.picked.slice();
    if (q.kind === 'single') picked = [key];
    else if (picked.includes(key)) picked = picked.filter(k => k !== key);
    else picked.push(key);
    picked.sort();
    s.current.picked = picked;
    save();
    // targeted update: preserve focus, scroll and option order
    const buttons = main.querySelectorAll('.option-btn');
    buttons.forEach(btn => {
      const on = picked.includes(btn.dataset.orig || btn.dataset.key);
      btn.classList.toggle('selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const submit = document.getElementById('submitAnswer');
    if (submit) submit.disabled = picked.length === 0;
    const hint = document.getElementById('answerHint');
    if (hint) {
      hint.textContent = q.kind === 'multi'
        ? (picked.length ? '已选 ' + picked.length + ' 项，选全才得分；少选、错选均不得分。' : '多选题：至少有两个正确选项；选全才得分。')
        : '选中一个选项后，点击「确认答案」。';
    }
  }

  function recordOutcome(q, picked, correct, pickedShown, answerShown, order) {
    const st = state.stats[q.id] ? cleanStat(state.stats[q.id]) : { attempts: 0, correct: 0, wrong: 0, lastResult: 'wrong', lastPicked: [], lastAt: 0, lastWrongAt: 0 };
    st.attempts += 1;
    st.lastResult = correct ? 'correct' : 'wrong';
    st.lastPicked = picked.slice();
    st.lastPickedShown = typeof pickedShown === 'string' ? pickedShown : null;
    st.lastAnswerShown = typeof answerShown === 'string' ? answerShown : q.answer.join('');
    st.lastOptionOrder = Array.isArray(order) ? order.join('') : null;
    st.lastAt = now();
    if (correct) st.correct += 1;
    else {
      st.wrong += 1;
      st.lastWrongAt = st.lastAt;
      if (!state.wrong.includes(q.id)) state.wrong.push(q.id);
    }
    state.stats[q.id] = st;
  }

  function submitAnswer() {
    const s = state.session;
    if (!s || s.current.submitted || !s.current.picked.length) return;
    const q = Q[s.queue[s.idx]];
    const picked = s.current.picked.slice().sort();
    const correct = picked.length === q.answer.length && picked.every((k, i) => k === q.answer[i]);
    const order = optionOrder(s, q);
    s.current.picked = picked;
    s.current.submitted = true;
    s.current.correct = correct;
    s.records.push({
      id: q.id, picked, correct,
      pickedShown: shownLabels(q, picked, order).join(''),
      answerShown: shownLabels(q, q.answer, order).join('')
    });
    recordOutcome(q, picked, correct, shownLabels(q, picked, order).join(''), shownLabels(q, q.answer, order).join(''), order);
    if (s.coverageKey) {
      const seen = Array.isArray(state.quickSeen[s.coverageKey]) ? state.quickSeen[s.coverageKey] : [];
      if (!seen.includes(q.id)) seen.push(q.id);
      state.quickSeen[s.coverageKey] = seen;
    }
    save();
    ui.animateQuestion = false;
    ui.animateView = false;
    render({ preserveScroll: true, focus: '#resultTitle' });
    setTimeout(() => {
      const el = document.querySelector('.result-panel');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (r.top > window.innerHeight - 80 || r.bottom < 40) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }, 80);
    if (correct) scheduleAutoNext();
  }

  function nextQuestion() {
    clearAutoTimer();
    const s = state.session;
    if (!s || !s.current.submitted) return;
    if (s.idx + 1 >= s.queue.length) {
      finishSession();
      return;
    }
    s.idx += 1;
    s.current = { picked: [], submitted: false, correct: null };
    save();
    ui.animateView = false;
    ui.animateQuestion = true;
    render({ focus: '#questionTitle' });
    window.scrollTo(0, 0);
  }

  function finishSession() {
    clearAutoTimer();
    const s = state.session;
    if (!s) return;
    const endedAt = now();
    const correct = s.records.filter(r => r.correct).length;
    const total = s.queue.length;
    const duration = endedAt - s.startedAt;
    const accuracy = pct(correct, total);
    const mode = s.mode === 'cycle' ? 'cycle' : 'quick';
    const round = mode === 'cycle' ? (s.round || 1) : 0;
    const scope = s.scope ? { mode: s.scope.mode || 'all', kps: (s.scope.kps || []).slice() } : { mode: 'all', kps: [] };
    const summary = {
      id: s.id, label: s.label, total, correct, wrong: total - correct,
      accuracy, duration, startedAt: s.startedAt, endedAt, mode, round, scope,
      shuffleOptions: !!s.shuffleOptions,
      coverageKey: s.coverageKey || null,
      optionOrders: Object.assign({}, s.optionOrders || {}),
      records: s.records.map(r => ({
        id: r.id, picked: r.picked.slice(), correct: r.correct,
        pickedShown: r.pickedShown || null, answerShown: r.answerShown || null
      })),
      queue: s.queue.slice()
    };
    state.history.unshift({ id: s.id, endedAt, total, correct, accuracy, duration, label: s.label, mode, round });
    if (mode === 'cycle') {
      state.rounds.push({ id: s.id, round, label: s.label, total, correct, accuracy, duration, startedAt: s.startedAt, endedAt, shuffleOptions: !!s.shuffleOptions });
      state.rounds.sort((a, b) => a.round - b.round);
    }
    state.session = null;
    save();
    ui.summary = summary;
    ui.view = 'summary';
    ui.animateView = true;
    ui.animateQuestion = false;
    render();
  }

  function beginSession(ids, opts) {
    opts = opts || {};
    clearAutoTimer();
    const clean = [...new Set(ids.filter(id => Q[id]))];
    if (!clean.length) { toast('当前范围没有可练习的题目'); return false; }
    const mode = opts.mode === 'cycle' ? 'cycle' : 'quick';
    if (state.session) {
      if (state.session.mode === 'cycle') {
        toast('第 ' + state.session.round + ' 轮尚未完成，请先继续或放弃本轮');
        return false;
      }
      if (!window.confirm('上一组练习还没完成。开始新的练习会替换它，确定继续吗？')) return false;
    }
    let queue = clean.slice();
    if (opts.random) queue = shuffle(queue);
    const limit = Number(opts.limit);
    if (mode === 'quick' && Number.isFinite(limit) && limit > 0) queue = queue.slice(0, Math.floor(limit));
    const optionOrders = {};
    for (const id of queue) {
      const keys = Q[id].options.map(o => o.key);
      let order = keys.slice();
      if (opts.shuffleOptions) {
        order = shuffle(keys);
        if (order.length > 1 && order.join('') === keys.join('')) order.push(order.shift());
      }
      optionOrders[id] = order.join('');
    }
    const rawScope = opts.scope || { mode: 'all', kps: [] };
    const scope = {
      mode: ['all', 'single', 'multi'].includes(rawScope.mode) ? rawScope.mode : 'all',
      kps: Array.isArray(rawScope.kps) ? [...new Set(rawScope.kps.filter(id => KP_IDS.has(id)))] : []
    };
    const round = mode === 'cycle' ? (Number(opts.round) || state.rounds.length + 1) : 0;
    const startedAt = now();
    state.session = {
      id: 'session-' + startedAt,
      queue,
      idx: 0,
      current: { picked: [], submitted: false, correct: null },
      records: [],
      startedAt,
      label: opts.label || '练习',
      mode,
      round,
      scope,
      optionOrders,
      shuffleOptions: !!opts.shuffleOptions,
      coverageKey: mode === 'quick' && typeof opts.coverageKey === 'string' && QUICK_SCOPE_RE.test(opts.coverageKey) ? opts.coverageKey : null
    };
    save();
    ui.view = 'quiz';
    ui.animateView = true;
    ui.animateQuestion = true;
    ui.focusAfter = null;
    render();
    return true;
  }

  function startHomeSession() {
    const qs = filteredQuestions();
    if (!qs.length) { toast('这个组合下没有题目，换一个题型或知识点试试'); return; }
    const s = state.settings;
    const scope = { mode: s.mode, kps: s.selectedKps.slice() };
    const selected = s.selectedKps.length ? '已选 ' + s.selectedKps.length + ' 个知识点' : '全部知识点';
    if (s.practiceMode === 'cycle') {
      const round = state.rounds.length + 1;
      return beginSession(qs.map(q => q.id), {
        label: '整轮循环 · 第 ' + round + ' 轮 · ' + scopeText(scope),
        mode: 'cycle', round, scope,
        random: s.order === 'random', shuffleOptions: s.shuffleOptions
      });
    }
    const limit = Math.max(1, Math.min(qs.length, s.count));
    const scopeKey = scopeKeyOf(scope);
    const coverage = quickCoverage(scopeKey);
    const poolIds = qs.map(q => q.id);
    const seen = new Set(Array.isArray(state.quickSeen[scopeKey]) ? state.quickSeen[scopeKey] : []);
    const freshRound = coverage.remaining === 0;
    const ids = freshRound ? poolIds.slice() : poolIds.filter(id => !seen.has(id));
    const take = Math.min(limit, ids.length);
    const started = beginSession(ids, {
      label: modeLabel(s.mode) + ' · ' + selected + ' · ' + (take < limit ? '本轮收尾 ' + take + ' 题' : '每组 ' + limit + ' 题'),
      random: s.order === 'random', limit: take, scope, shuffleOptions: s.shuffleOptions,
      coverageKey: scopeKey
    });
    if (started && freshRound) {
      state.quickSeen[scopeKey] = [];
      save();
    }
    return started;
  }

  function startWrongSession(ids, label) {
    const list = [...new Set(ids.filter(id => Q[id]))];
    if (!list.length) { toast('错题本是空的，先去练几题吧'); return; }
    return beginSession(list, { label: label || '错题重刷', random: state.settings.order === 'random', shuffleOptions: state.settings.shuffleOptions });
  }

  function startNextCycleRound(sm) {
    if (!sm || sm.mode !== 'cycle') return;
    const scope = sm.scope || { mode: 'all', kps: [] };
    const qs = scopeQuestions(scope);
    if (!qs.length) { toast('当前范围没有可练习的题目'); return; }
    const round = state.rounds.length + 1;
    return beginSession(qs.map(q => q.id), {
      label: '整轮循环 · 第 ' + round + ' 轮 · ' + scopeText(scope),
      mode: 'cycle', round, scope,
      random: state.settings.order === 'random', shuffleOptions: state.settings.shuffleOptions
    });
  }

  // ---------- summary ----------
  function renderSummary() {
    const sm = ui.summary;
    if (!sm) return renderHome();
    const wrongRecords = sm.records.filter(r => !r.correct);
    const isCycle = sm.mode === 'cycle';
    const quickCov = !isCycle && sm.coverageKey ? quickCoverage(sm.coverageKey) : null;
    const kicker = isCycle ? 'ROUND ' + sm.round + ' COMPLETE' : 'ROUND COMPLETE';
    const intro = isCycle
      ? '第 ' + sm.round + ' 轮已记入轮次记录。下一轮仍覆盖当前范围全部题目，之前的错题和逐题统计都会保留；把本轮漏掉的选项再对照一遍。'
      : quickCov
      ? (quickCov.remaining === 0
        ? '当前范围的本轮已全部覆盖。下一组会进入新一轮，之前的错题和逐题统计仍会保留；把本轮漏掉的选项再对照一遍。'
        : '当前范围本轮已覆盖 ' + quickCov.seen + ' / ' + quickCov.total + ' 道。下一组只抽尚未覆盖的题目，全部覆盖后才进入新一轮；把本轮漏掉的选项再对照一遍。')
      : '每道错题都已经自动记入错题本；把漏掉的选项再对照一遍，比只记答案更有用。';
    let html = '<div class="summary-wrap">' +
      '<section class="summary-hero"><div class="summary-copy"><p class="section-kicker">' + kicker + '</p><h2>' + (sm.accuracy >= 80 ? '本组走得很稳。' : '本组练完了，继续打磨。') + '</h2><p>' + esc(sm.label) + '。' + esc(intro) + '</p></div>' +
      '<div class="score-ring-wrap"><div class="score-ring" style="--p:' + sm.accuracy + '"><div class="score-ring-inner"><strong>' + sm.accuracy + '%</strong><small>正确率</small></div></div><small>本组正确率</small></div></section>' +
      '<div class="summary-grid">' +
        '<div class="metric-card"><small>本组题数</small><strong>' + sm.total + '<em>题</em></strong></div>' +
        '<div class="metric-card"><small>答对</small><strong style="color:var(--green)">' + sm.correct + '<em>题</em></strong></div>' +
        '<div class="metric-card"><small>答错</small><strong style="color:var(--red-deep)">' + sm.wrong + '<em>题</em></strong></div>' +
        '<div class="metric-card"><small>用时</small><strong>' + formatDuration(sm.duration) + '</strong></div>' +
      '</div>';
    if (wrongRecords.length) {
      html += '<section class="summary-section"><h3>本组错题回看</h3><div class="review-list">' +
        wrongRecords.map((r, n) => {
          const q = Q[r.id];
          const kp = KP[q.kp];
          const order = validOptionOrder(q, sm.optionOrders && sm.optionOrders[q.id]) || q.options.map(o => o.key);
          const pickedShown = r.pickedShown != null ? (r.pickedShown || '未作答') : (r.picked.length ? r.picked.join('') : '未作答');
          const answerShown = r.answerShown || q.answer.join('');
          return '<article class="review-item"><span class="review-num">' + String(n + 1).padStart(2, '0') + '</span><div><p>' + stemHtml(q.stem) + '</p><small>' + esc(kp.id + ' ' + kp.name) + ' · 你选 ' + esc(pickedShown) + ' · 正确答案 ' + esc(answerShown) + '</small><details style="margin-top:6px"><summary style="font-size:12px">查看解析</summary><div class="wrong-explain">' + esc(shownExplanation(q, order)) + '</div></details></div></article>';
        }).join('') +
        '</div></section>';
    } else {
      html += '<div class="summary-section"><div class="empty-inline">本组全部答对。保持这个手感，再换一组或回到错题本巩固。</div></div>';
    }
    html += '<div class="summary-actions">' +
      (isCycle ? '<button class="btn btn-red" type="button" data-action="next-round">' + icon('refresh') + '开始第 ' + (sm.round + 1) + ' 轮</button>' : '<button class="btn btn-red" type="button" data-action="next-quick">' + icon('refresh') + (quickCov && quickCov.remaining === 0 ? '开启新一轮' : '再抽一组') + '</button>') +
      (wrongRecords.length ? '<button class="btn btn-red" type="button" data-action="retry-summary-wrong">' + icon('refresh') + '重做本组错题</button>' : '') +
      '<button class="btn btn-ink" type="button" data-action="go-home">' + icon('book') + '返回练习首页</button>' +
      '<button class="btn btn-paper" type="button" data-action="go-wrong">' + icon('layers') + '查看错题本</button>' +
      '</div></div>';
    return html;
  }

  // ---------- wrong book ----------
  function wrongDistributionHTML(ids) {
    const total = ids.length;
    if (!total) return '';
    const kinds = { single: 0, multi: 0 };
    const counts = new Map();
    for (const id of ids) {
      const q = Q[id];
      kinds[q.kind] += 1;
      counts.set(q.kp, (counts.get(q.kp) || 0) + 1);
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const max = rows[0] ? rows[0][1] : 1;
    const bar = item => '<div class="dist-kp-row"><span class="dist-kp-name"><b>' + item[0] + '</b> ' + esc(kpName(item[0])) + '</span><span class="dist-kp-count">' + item[1] + ' 道</span><span class="dist-kp-bar"><i style="width:' + Math.max(8, Math.round(item[1] / max * 100)) + '%"></i></span></div>';
    return '<section class="panel wrong-dist" aria-labelledby="wrongDistTitle">' +
      '<div class="wrong-dist-head"><div><p class="section-kicker">MISTAKE MAP</p><h2 id="wrongDistTitle">错题分布</h2></div><span class="wrong-dist-total">共 ' + total + ' 道</span></div>' +
      '<div class="dist-kinds"><div class="dist-kind"><span>单项选择</span><strong>' + kinds.single + '<em> 道</em></strong></div><div class="dist-kind"><span>多项选择</span><strong>' + kinds.multi + '<em> 道</em></strong></div><div class="dist-kind dist-kind-note"><span>覆盖知识点</span><strong>' + rows.length + '<em> 个</em></strong></div></div>' +
      '<div class="dist-kp-list">' + rows.slice(0, 6).map(bar).join('') + '</div>' +
      (rows.length > 6 ? '<details class="dist-all"><summary>展开全部 ' + rows.length + ' 个错题知识点</summary><div class="dist-kp-list">' + rows.slice(6).map(bar).join('') + '</div></details>' : '') +
      '</section>';
  }

  function renderWrong() {
    const ids = wrongIdsSorted();
    let html = '<div class="page-intro"><div><p class="section-kicker">ERROR LOG</p><h1>错题本</h1><p>答错一次就自动记下，重做答对后仍保留，直到你手动移除。集中重刷这些题，比盲目刷新题更有针对性。</p></div>' +
      (ids.length ? '<div class="intro-actions"><button class="btn btn-red" type="button" data-action="retry-wrong-all">' + icon('refresh') + '重做全部错题</button><button class="btn btn-paper" type="button" data-action="clear-wrong">清空错题本</button></div>' : '') +
      '</div>';
    if (!ids.length) {
      html += '<div class="empty-state"><div class="empty-seal">清</div><h2>错题本还是空的</h2><p>去练几题吧。每答错一题，它就会出现在这里；点开解析，把知识点和选项对应起来。</p><button class="btn btn-ink" type="button" data-action="go-home">去练习</button></div>';
      return html;
    }
    html += '<div class="wrong-toolbar"><span>共 ' + ids.length + ' 道曾经答错的题 · 最近的排在前面</span><span>正确率以你自己的作答记录计算</span></div>';
    html += wrongDistributionHTML(ids) + '<div class="wrong-list">';
    for (const id of ids) {
      const q = Q[id];
      const st = state.stats[id] || { attempts: 0, wrong: 0, correct: 0, lastPicked: [], lastAt: 0 };
      const kp = KP[q.kp];
      const lastOrder = validOptionOrder(q, st.lastOptionOrder) || q.options.map(o => o.key);
      html += '<article class="wrong-card"><div class="wrong-top"><span class="type-tag ' + q.kind + '">' + qTypeLabel(q) + '</span><span class="difficulty" style="font-size:11.5px;color:var(--muted-2);border:1px solid var(--line);border-radius:99px;padding:2px 8px">' + esc(q.difficulty || '易') + '</span><span class="index">原题 ' + q.id + '</span></div>' +
        '<h3>' + stemHtml(q.stem) + '</h3>' +
        '<div class="wrong-meta"><span class="kp-mini">' + kp.id + ' ' + esc(kp.name) + '</span><span>·</span><span>累计作答 ' + st.attempts + ' 次，答对 ' + st.correct + ' 次</span><span>·</span><span>错过 ' + (st.wrong || 1) + ' 次</span>' + (st.lastAt ? '<span>·</span><span>最近 ' + formatDate(st.lastAt) + '</span>' : '') + '</div>' +
        '<div class="wrong-answer"><span>最近作答：<b>' + ((st.lastPickedShown != null ? st.lastPickedShown : st.lastPicked.join('')) || '未作答') + '</b></span><span>·</span><span>正确答案：<b class="ans-right">' + (st.lastAnswerShown || q.answer.join('')) + '</b></span>' + (((st.lastAnswerShown && st.lastAnswerShown !== q.answer.join('')) || (st.lastPickedShown != null && st.lastPickedShown !== st.lastPicked.join(''))) ? '<span class="ans-order-note">按最近作答时的乱序显示</span>' : '') + '</div>' +
        '<div class="wrong-related"><span>关联知识点</span>' + kp.related.map(id => '<button class="related-chip related-chip-sm" type="button" data-action="show-kp" data-kp="' + id + '">' + id + ' ' + esc(KP[id]?.short || kpName(id)) + '</button>').join('') + '</div>' +
        '<details><summary>查看解析与知识点</summary><div class="wrong-explain"><strong>' + esc(kp.name) + '：</strong>' + esc(shownExplanation(q, lastOrder)) + '<br><br><span style="color:var(--muted)">' + esc(kp.summary) + '</span></div></details>' +
        '<div class="wrong-actions"><button class="btn btn-ink btn-sm" type="button" data-action="retry-one" data-id="' + q.id + '">' + icon('play') + '重做这道</button><button class="btn btn-quiet btn-sm danger" type="button" data-action="remove-wrong" data-id="' + q.id + '">移出错题本</button></div>' +
        '</article>';
    }
    html += '</div>';
    return html;
  }

  // ---------- stats ----------
  function renderStats() {
    const over = overallStats();
    const accuracy = pct(over.correct, over.attempts);
    const coverage = pct(over.answeredQuestions, DATA.meta.total);
    let html = migrationNoticeHTML() + '<div class="page-intro"><div><p class="section-kicker">YOUR RECORD</p><h1>学习记录</h1><p>所有记录只保存在这台设备的浏览器里。换设备或清除站点数据前，记得导出一份备份。</p></div>' +
      (over.attempts ? '<div class="intro-actions"><button class="btn btn-paper" type="button" data-action="go-home">继续练习 ' + icon('arrow') + '</button></div>' : '') +
      '</div>';
    html += '<div class="stats-summary"><section class="panel overview-card"><div class="overview-ring" style="--p:' + accuracy + '"><span>' + accuracy + '%<small>累计正确率</small></span></div>' +
      '<div class="overview-copy"><h2>' + (over.attempts ? (accuracy >= 80 ? '手感正在形成。' : '练习量会带来改变。') : '从第一题开始。') + '</h2><p>已练过 ' + over.answeredQuestions + ' / ' + DATA.meta.total + ' 道题，覆盖 ' + coverage + '%。记录每一次作答，也记录每一道曾经绊住你的题。</p>' +
      '<div class="mini-metrics"><div><b>' + over.answeredQuestions + '</b><small>已练题数</small></div><div><b>' + over.attempts + '</b><small>累计作答</small></div><div><b>' + wrongCount() + '</b><small>错题本</small></div></div></div></section>';
    html += '<section class="panel chapter-bars"><h3>章节覆盖</h3><p class="panel-lead">按已练过的题目数 / 本章题数计算</p>';
    for (const ch of DATA.chapters) {
      const qs = QS.filter(q => q.kp && KP[q.kp] && KP[q.kp].chapter === ch.id);
      let seen = 0;
      let attempts = 0, correct = 0;
      for (const q of qs) {
        const st = over.map[q.id];
        if (st) { seen += 1; attempts += st.attempts; correct += st.correct; }
      }
      const w = qs.length ? Math.round(seen / qs.length * 100) : 0;
      const label = ch.label === '导论' ? '导论' : ch.label.replace('第', '').replace('章', '');
      html += '<div class="bar-row"><span class="bar-label" title="' + esc(ch.title) + '">' + (ch.label === '导论' ? '导论' : '第' + label + '章') + '</span><div class="bar-bg"><div class="bar-fill" style="width:' + w + '%;--ch-color:' + ch.color + '"></div></div><span class="bar-val">' + seen + '/' + qs.length + '</span></div>';
    }
    html += '</section></div>';
    html += '<section class="panel rounds-panel"><div class="rounds-head"><div><h3>整轮记录</h3><p class="panel-lead">每完成一轮就单独留档：题数、正确率、用时和日期都会保留，后续轮次不会覆盖前轮。</p></div><span class="rounds-count">已完成 ' + state.rounds.length + ' 轮</span></div>';
    if (state.rounds.length) {
      html += '<div class="rounds-list">' + state.rounds.slice().reverse().map(r => {
        const cls = r.accuracy >= 80 ? 'good' : (r.accuracy < 60 ? 'bad' : '');
        return '<div class="round-row"><span class="round-no">第 ' + r.round + ' 轮</span><div class="round-info"><strong>' + r.correct + ' / ' + r.total + ' <em>题</em></strong><small>' + r.accuracy + '% · ' + formatDuration(r.duration) + ' · ' + formatDate(r.endedAt) + '</small></div><span class="round-score ' + cls + '">' + r.accuracy + '%</span></div>';
      }).join('') + '</div>';
    } else {
      html += '<div class="rounds-empty">还没有完成过整轮循环。把上面的「练习模式」切换为「整轮循环」，每轮覆盖范围内全部题目，不删并题。</div>';
    }
    html += '</section>';
    html += '<div class="stats-two"><section class="panel history-panel"><h3>最近练习</h3>';
    if (state.history.length) {
      html += '<div class="history-list">' + state.history.slice(0, 12).map(h => {
        const cls = h.accuracy >= 80 ? 'good' : (h.accuracy < 60 ? 'bad' : '');
        const modeTag = h.mode === 'cycle' ? '<span class="history-round">第 ' + h.round + ' 轮</span>' : '';
        return '<div class="history-row"><div><span>' + modeTag + esc(h.label) + '</span><small>' + formatDate(h.endedAt) + ' · ' + formatDuration(h.duration) + '</small></div><div class="history-score ' + cls + '">' + h.correct + '/' + h.total + ' <small style="display:inline;font-family:var(--sans);font-weight:500;margin:0;color:var(--muted)">' + h.accuracy + '%</small></div></div>';
      }).join('') + '</div>';
    } else {
      html += '<p class="empty-history">还没有完成过一组练习。做完一组后，这里会留下正确率和用时。</p>';
    }
    html += '</section><section class="panel data-panel"><h3>数据与备份</h3><p>记录保存在本机浏览器，不会上传，也不会自动同步到其他设备。换机前可导出 JSON 备份；在新设备导入后即可继续。</p>' +
      '<div class="data-actions"><button class="btn btn-paper btn-sm" type="button" data-action="export-data">' + icon('download') + '导出记录</button><button class="btn btn-paper btn-sm" type="button" data-action="import-data">' + icon('upload') + '导入备份</button><button class="btn btn-quiet btn-sm danger" type="button" data-action="reset-all">' + icon('trash') + '清空全部记录</button></div>' +
      '<div class="data-note">备份包含：错题本、每道题的作答统计、全部整轮轮次记录、最近练习历史、筛选与练习设置；旧版迁移记录也会一并保留。不包含当前未完成的那一组练习。' + (state.legacy ? '<br>旧版数据已存档保留在本机；' + (state.migration && state.migration.noIds ? '其中没有题目 ID 的旧统计不会参与新统计。' : '可随备份一起导出。') : '') + '</div></section></div>';
    return html;
  }

  // ---------- dialog ----------
  function openKp(id) {
    clearAutoTimer();
    const k = KP[id];
    if (!k) return;
    const ch = CH[k.chapter];
    const related = k.related.map(r => '<button class="related-chip" type="button" data-action="show-kp" data-kp="' + r + '">' + r + ' ' + esc(KP[r]?.name || '') + '</button>').join('');
    dialogBody.innerHTML = '<div class="kp-dialog-top"><div><small>' + k.id + ' · ' + esc(ch.label) + '</small><h3 id="kpDialogTitle">' + esc(k.name) + '</h3></div><button class="icon-btn kp-dialog-close" type="button" data-action="close-kp-dialog" aria-label="关闭知识卡片">' + icon('close') + '</button></div>' +
      '<p class="kp-dialog-summary">' + esc(k.summary) + '</p>' +
      '<div class="kp-dialog-block"><h4>关键词</h4><div class="kp-tags">' + k.keywords.map(x => '<span class="kp-tag">' + esc(x) + '</span>').join('') + '</div></div>' +
      '<div class="kp-dialog-block"><h4>相关知识点</h4><div class="kp-related" style="border-top:0;padding-top:0;margin-top:0">' + related + '</div></div>' +
      '<div class="kp-dialog-block"><h4>本考点题量</h4><p>共 ' + k.count + ' 道选择题。可以先从本考点开始，练完再回到整卷。</p></div>' +
      '<div class="kp-dialog-actions"><button class="btn btn-ink" type="button" data-action="practice-kp" data-kp="' + k.id + '">' + icon('play') + '练这一考点（' + k.count + '题）</button><button class="btn btn-paper" type="button" data-action="close-kp-dialog">关闭</button></div>';
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }
  function closeKpDialog() {
    if (typeof dialog.close === 'function') { if (dialog.open) dialog.close(); }
    else dialog.removeAttribute('open');
  }

  // ---------- gamepad easter egg ----------
  // Kept apart from the study record: clearing records should not erase a
  // controller layout, and the "seen once" greeting belongs to this browser.
  const GP_STORAGE_KEY = 'marx-quiz-gamepad-v1';
  const GP_OPTION_KEYS = ['A', 'B', 'C', 'D'];
  const GP_BUTTON_NAMES = ['X', 'Y', 'A', 'B'];
  const GP_DEFAULT_MAP = Object.freeze({ A: 'X', B: 'Y', C: 'A', D: 'B' });
  const GP_BUTTON_INDEX = Object.freeze({ A: 0, B: 1, X: 2, Y: 3, LB: 4, RT: 7 });

  function validGamepadMap(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const map = {};
    for (const option of GP_OPTION_KEYS) {
      const button = raw[option];
      if (!GP_BUTTON_NAMES.includes(button)) return null;
      map[option] = button;
    }
    return new Set(Object.values(map)).size === GP_OPTION_KEYS.length ? map : null;
  }
  function loadGamepadPrefs() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(GP_STORAGE_KEY) || 'null'); } catch (e) {}
    return {
      map: validGamepadMap(raw && raw.map) || { ...GP_DEFAULT_MAP },
      seenIntro: !!(raw && raw.seenIntro)
    };
  }
  function saveGamepadPrefs() {
    try {
      localStorage.setItem(GP_STORAGE_KEY, JSON.stringify({ map: gamepad.map, seenIntro: gamepad.seenIntro }));
    } catch (e) {}
  }
  const gamepadPrefs = loadGamepadPrefs();
  const gamepad = {
    map: gamepadPrefs.map,
    seenIntro: gamepadPrefs.seenIntro,
    detected: false,
    introOpen: false,
    settingsOpen: false,
    draftMap: null,
    prev: new Map(),
    introTimer: null,
    resumeAuto: false
  };

  function gamepadMapText() {
    return GP_OPTION_KEYS.map(option => gamepad.map[option] + ' → ' + option).join(' · ');
  }
  function gamepadMapHTML() {
    return '<div class="gp-map-line">' + GP_OPTION_KEYS.map(option =>
      '<span class="gp-pair"><kbd class="gp-key">' + gamepad.map[option] + '</kbd><i>→</i><b>' + option + '</b></span>'
    ).join('') + '</div>';
  }
  function updateGamepadStrip() {
    gamepadStrip.hidden = !gamepad.detected;
    if (gamepad.detected) gamepadStripMap.textContent = gamepadMapText();
  }
  function pauseAutoForGamepad() {
    gamepad.resumeAuto = !!(ui.view === 'quiz' && state.session && state.session.current &&
      state.session.current.submitted && state.session.current.correct);
    if (gamepad.resumeAuto) clearAutoTimer();
  }
  function resumeGamepadAuto() {
    if (!gamepad.resumeAuto) return;
    gamepad.resumeAuto = false;
    if (ui.view === 'quiz' && state.session && state.session.current && state.session.current.submitted && state.session.current.correct) {
      scheduleAutoNext();
    }
  }
  function showGamepadIntro() {
    if (gamepad.introOpen) return;
    if (dialog.open) closeKpDialog();
    gamepad.introOpen = true;
    pauseAutoForGamepad();
    gamepadIntroBody.innerHTML = '<div class="gamepad-intro-inner">' +
      '<p class="gamepad-dialog-kicker">GAMEPAD EASTER EGG</p>' +
      '<h3 id="gamepadIntroTitle">手柄彩蛋已触发</h3>' +
      '<p class="gamepad-intro-lead">已检测到手柄输入。这一次只亮个相，不会作答。</p>' +
      '<div class="gamepad-intro-map">' + gamepadMapHTML() + '</div>' +
      '<div class="gamepad-intro-keys"><span><b>RT</b> 确认答案 / 下一题</span><span><b>LB</b> 调整键位</span></div>' +
      '<div class="gamepad-intro-foot"><span>3 秒后自动收起</span><button class="gamepad-intro-skip" id="gamepadIntroSkip" type="button"><span class="gp-key">A</span> 跳过</button></div>' +
      '<div class="gp-countdown" aria-hidden="true"><i></i></div>' +
    '</div>';
    if (typeof gamepadIntroDialog.showModal === 'function') {
      if (!gamepadIntroDialog.open) gamepadIntroDialog.showModal();
    } else gamepadIntroDialog.setAttribute('open', '');
    updateGamepadStrip();
    clearTimeout(gamepad.introTimer);
    gamepad.introTimer = setTimeout(closeGamepadIntro, 3000);
  }
  function cleanupGamepadIntro() {
    if (!gamepad.introOpen) return;
    gamepad.introOpen = false;
    clearTimeout(gamepad.introTimer);
    gamepad.introTimer = null;
    updateGamepadStrip();
    resumeGamepadAuto();
  }
  function closeGamepadIntro() {
    if (gamepadIntroDialog.open) {
      if (typeof gamepadIntroDialog.close === 'function') gamepadIntroDialog.close();
      else { gamepadIntroDialog.removeAttribute('open'); cleanupGamepadIntro(); }
    } else cleanupGamepadIntro();
  }
  function syncGamepadSettingsControls() {
    gamepadSettingsBody.querySelectorAll('select[data-gp-option]').forEach(select => {
      select.value = gamepad.draftMap[select.dataset.gpOption];
    });
  }
  function changeGamepadDraft(option, button) {
    if (!gamepad.draftMap || !GP_OPTION_KEYS.includes(option) || !GP_BUTTON_NAMES.includes(button)) return;
    const previous = gamepad.draftMap[option];
    if (previous === button) return;
    const owner = GP_OPTION_KEYS.find(key => key !== option && gamepad.draftMap[key] === button);
    gamepad.draftMap[option] = button;
    if (owner) gamepad.draftMap[owner] = previous;
    syncGamepadSettingsControls();
  }
  function renderGamepadSettings() {
    const rows = GP_OPTION_KEYS.map(option => {
      const options = GP_BUTTON_NAMES.map(button =>
        '<option value="' + button + '"' + (gamepad.draftMap[option] === button ? ' selected' : '') + '>' + button + ' 键</option>'
      ).join('');
      return '<label class="gp-setting-row"><span class="gp-setting-option"><b>' + option + '</b>选项 ' + option + '</span>' +
        '<select data-gp-option="' + option + '" aria-label="选项 ' + option + ' 对应的手柄按键">' + options + '</select></label>';
    }).join('');
    gamepadSettingsBody.innerHTML = '<div class="gamepad-settings-inner">' +
      '<div class="gamepad-settings-head"><div><p class="gamepad-dialog-kicker">HANDHELD KEYMAP</p><h3 id="gamepadSettingsTitle">手柄键位</h3></div>' +
      '<button class="btn btn-quiet btn-sm gamepad-dialog-close" id="gamepadCancelButton" type="button">取消</button></div>' +
      '<p class="gamepad-settings-lead">把四个选项放到顺手的手柄按键上。重复的键位会自动对调，四个选项始终各用一键。</p>' +
      '<div class="gamepad-settings-grid">' + rows + '</div>' +
      '<p class="gamepad-settings-note">答题时随时可改：按 <b>LB</b> 打开键位，再次按 <b>LB</b> 保存并返回；按 <b>RT</b> 确认答案或进入下一题。</p>' +
      '<div class="gamepad-settings-actions"><button class="btn btn-paper btn-sm" id="gamepadResetButton" type="button">恢复默认</button>' +
      '<button class="btn btn-ink" id="gamepadSaveButton" type="button">保存并返回</button>' +
      '<span class="gp-save-hint">也可以再按一次 LB 保存</span></div>' +
    '</div>';
  }
  function openGamepadSettings() {
    if (gamepad.introOpen || gamepad.settingsOpen) return;
    if (dialog.open) closeKpDialog();
    pauseAutoForGamepad();
    gamepad.settingsOpen = true;
    gamepad.draftMap = { ...gamepad.map };
    renderGamepadSettings();
    if (typeof gamepadSettingsDialog.showModal === 'function') {
      if (!gamepadSettingsDialog.open) gamepadSettingsDialog.showModal();
    } else gamepadSettingsDialog.setAttribute('open', '');
  }
  function finishGamepadSettings(save) {
    if (!gamepad.settingsOpen) return;
    if (save) {
      const next = validGamepadMap(gamepad.draftMap) || { ...GP_DEFAULT_MAP };
      gamepad.map = next;
      saveGamepadPrefs();
    }
    gamepad.settingsOpen = false;
    gamepad.draftMap = null;
    if (gamepadSettingsDialog.open) {
      if (typeof gamepadSettingsDialog.close === 'function') gamepadSettingsDialog.close();
      else gamepadSettingsDialog.removeAttribute('open');
    }
    updateGamepadStrip();
    if (save) toast('手柄键位已保存');
    resumeGamepadAuto();
  }

  gamepadIntroBody.addEventListener('click', event => {
    if (event.target.closest('#gamepadIntroSkip')) closeGamepadIntro();
  });
  gamepadIntroDialog.addEventListener('click', event => {
    if (event.target === gamepadIntroDialog) closeGamepadIntro();
  });
  gamepadIntroDialog.addEventListener('close', cleanupGamepadIntro);
  gamepadSettingsBody.addEventListener('change', event => {
    const select = event.target.closest('select[data-gp-option]');
    if (select) changeGamepadDraft(select.dataset.gpOption, select.value);
  });
  gamepadSettingsBody.addEventListener('click', event => {
    if (event.target.closest('#gamepadResetButton')) {
      gamepad.draftMap = { ...GP_DEFAULT_MAP };
      syncGamepadSettingsControls();
      return;
    }
    if (event.target.closest('#gamepadCancelButton')) { finishGamepadSettings(false); return; }
    if (event.target.closest('#gamepadSaveButton')) finishGamepadSettings(true);
  });
  gamepadSettingsDialog.addEventListener('click', event => {
    if (event.target === gamepadSettingsDialog) finishGamepadSettings(false);
  });
  gamepadSettingsDialog.addEventListener('close', () => {
    if (!gamepad.settingsOpen) return;
    gamepad.settingsOpen = false;
    gamepad.draftMap = null;
    updateGamepadStrip();
    resumeGamepadAuto();
  });
  gamepadConfigButton.addEventListener('click', openGamepadSettings);

  function gamepadButtonStates(pad) {
    const buttons = pad && pad.buttons ? pad.buttons : [];
    const states = [];
    for (let i = 0; i < buttons.length; i++) {
      const button = buttons[i];
      states[i] = !!(button && (button.pressed || Number(button.value) >= 0.5));
    }
    return states;
  }
  function pollGamepad() {
    let pads = [];
    try {
      if (navigator.getGamepads) pads = Array.from(navigator.getGamepads()).filter(Boolean);
    } catch (e) { pads = []; }
    if (!pads.length) {
      gamepad.prev.clear();
      if (gamepad.detected) { gamepad.detected = false; updateGamepadStrip(); }
      return;
    }
    for (const pad of pads) {
      const states = gamepadButtonStates(pad);
      const previous = gamepad.prev.get(pad.index) || [];
      gamepad.prev.set(pad.index, states);
      const freshly = index => !!states[index] && !previous[index];
      const anyNew = states.some((down, index) => down && !previous[index]);
      if (!anyNew) continue;

      // The first button press only unveils the controller layout. It is
      // consumed before it can choose an option, submit, or open a dialog.
      if (gamepad.introOpen) {
        if (freshly(GP_BUTTON_INDEX.A)) closeGamepadIntro();
        continue;
      }
      if (!gamepad.detected) { gamepad.detected = true; updateGamepadStrip(); }
      if (!gamepad.seenIntro) {
        gamepad.seenIntro = true;
        saveGamepadPrefs();
        showGamepadIntro();
        continue;
      }
      if (gamepad.settingsOpen) {
        if (freshly(GP_BUTTON_INDEX.LB)) finishGamepadSettings(true);
        continue;
      }
      if (freshly(GP_BUTTON_INDEX.LB)) { openGamepadSettings(); continue; }
      if (dialog.open) continue;
      if (ui.view === 'quiz' && state.session && state.session.current) {
        let pickedByPad = false;
        for (const option of GP_OPTION_KEYS) {
          if (freshly(GP_BUTTON_INDEX[gamepad.map[option]])) {
            if (!state.session.current.submitted) chooseOption(option);
            pickedByPad = true;
            break;
          }
        }
        if (pickedByPad) continue;
        if (freshly(GP_BUTTON_INDEX.RT)) {
          if (state.session.current.submitted) nextQuestion();
          else submitAnswer();
        }
      }
    }
  }

  // ---------- data import / export ----------
  function exportData() {
    const payload = {
      app: 'marx-quiz', version: APP_VERSION, exportedAt: new Date().toISOString(),
      data: {
        wrong: state.wrong, stats: state.stats, history: state.history, rounds: state.rounds,
        settings: state.settings, quickSeen: state.quickSeen, legacy: state.legacy, migration: state.migration
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    a.href = url;
    a.download = '马原刷题记录-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('已导出记录备份');
  }

  function importBackupText(text) {
    let payload;
    try { payload = JSON.parse(text); } catch (e) { toast('备份文件不是有效的 JSON'); return; }
    const data = payload && typeof payload === 'object' && payload.data && typeof payload.data === 'object' ? payload.data : payload;
    if (!data || typeof data !== 'object' || (!('wrong' in data) && !('stats' in data) && !('history' in data))) {
      toast('这不像是马原刷题室的备份文件'); return;
    }
    if (!window.confirm('导入备份将替换当前错题本、作答统计、历史记录与筛选设置。继续吗？')) return;
    const sourceVersion = Number(payload.version) || ((data.rounds || (data.settings && data.settings.practiceMode)) ? 2 : 1);
    const imported = normalizeState({ ...data, version: sourceVersion });
    state = {
      ...defaultState(),
      wrong: imported.wrong,
      stats: imported.stats,
      history: imported.history,
      rounds: imported.rounds,
      cursors: imported.cursors,
      quickSeen: imported.quickSeen,
      settings: imported.settings,
      legacy: imported.legacy,
      migration: imported.migration,
      session: null
    };
    save();
    ui.view = 'stats';
    ui.summary = null;
    ui.animateView = true;
    render();
    toast(imported.migration && imported.migration.noIds ? '备份已导入；无题目 ID 的旧统计已原样保留' : '备份已导入');
  }

  // ---------- events ----------
  function clampCountSetting() {
    const pool = filteredQuestions().length;
    if (pool > 0) state.settings.count = Math.max(1, Math.min(pool, Math.floor(Number(state.settings.count) || 20)));
  }

  function handleAction(actionEl, event) {
    const action = actionEl.dataset.action;
    switch (action) {
      case 'open-font-dialog':
        openFontDialog();
        break;
      case 'set-mode': {
        const mode = actionEl.dataset.mode;
        if (!['all', 'single', 'multi'].includes(mode)) return;
        state.settings.mode = mode;
        clampCountSetting();
        save();
        ui.animateView = false;
        render({ preserveScroll: true, focus: '[data-action="set-mode"][data-mode="' + mode + '"]' });
        break;
      }
      case 'set-practice-mode': {
        const value = actionEl.dataset.value;
        if (!['quick', 'cycle'].includes(value)) return;
        state.settings.practiceMode = value;
        clampCountSetting();
        save();
        ui.animateView = false;
        render({ preserveScroll: true, focus: '[data-action="set-practice-mode"][data-value="' + value + '"]' });
        break;
      }
      case 'set-count': {
        const raw = Number(actionEl.dataset.count);
        const pool = filteredQuestions().length;
        if (!pool) { toast('当前范围没有可练习的题目'); return; }
        state.settings.count = Math.max(1, Math.min(pool, Math.floor(raw) || 20));
        save();
        ui.animateView = false;
        render({ preserveScroll: true, focus: '[data-action="set-count"][data-count="' + state.settings.count + '"]' });
        break;
      }
      case 'set-shuffle-options':
        state.settings.shuffleOptions = actionEl.dataset.value === '1';
        save();
        ui.animateView = false;
        render({ preserveScroll: true, focus: '[data-action="set-shuffle-options"][data-value="' + (state.settings.shuffleOptions ? '1' : '0') + '"]' });
        break;
      case 'set-order': {
        const order = actionEl.dataset.order;
        if (!['ordered', 'random'].includes(order)) return;
        state.settings.order = order;
        save();
        ui.animateView = false;
        render({ preserveScroll: true, focus: '[data-action="set-order"][data-order="' + order + '"]' });
        break;
      }
      case 'select-all-kps':
        state.settings.selectedKps = ALL_KPS.slice();
        clampCountSetting();
        save();
        render({ preserveScroll: true });
        toast('已选中全部 35 个知识点');
        break;
      case 'clear-kps':
        state.settings.selectedKps = [];
        clampCountSetting();
        save();
        render({ preserveScroll: true, focus: '[data-action="select-all-kps"]' });
        break;
      case 'ack-migration':
        if (state.migration) {
          state.migration.acknowledged = true;
          save();
          ui.animateView = false;
          render({ preserveScroll: true });
          toast('升级说明已收起，旧记录仍保留在本机备份中');
        }
        break;
      case 'start-home':
        startHomeSession();
        break;
      case 'start-wrong':
        startWrongSession(wrongIdsSorted());
        break;
      case 'resume-session':
        if (state.session) navigate('quiz');
        break;
      case 'abandon-session':
        if (state.session && window.confirm('放弃这一组尚未完成的练习吗？已作答的统计会保留，但不会计入完成记录。')) {
          state.session = null;
          save();
          render({ preserveScroll: true });
          toast('已放弃本组练习');
        }
        break;
      case 'choose':
        chooseOption(actionEl.dataset.key);
        break;
      case 'submit-answer':
        submitAnswer();
        break;
      case 'next-question':
        nextQuestion();
        break;
      case 'exit-quiz':
        navigate('home');
        break;
      case 'go-home':
        navigate('home');
        break;
      case 'go-wrong':
        navigate('wrong');
        break;
      case 'go-stats':
        navigate('stats');
        break;
      case 'retry-summary-wrong':
        if (ui.summary) {
          const ids = ui.summary.records.filter(r => !r.correct).map(r => r.id);
          startWrongSession(ids, '本组错题重练');
        }
        break;
      case 'next-round':
        if (ui.summary) startNextCycleRound(ui.summary);
        break;
      case 'next-quick':
        ui.summary = null;
        startHomeSession();
        break;
      case 'retry-wrong-all':
        startWrongSession(wrongIdsSorted(), '错题重刷');
        break;
      case 'retry-one':
        if (actionEl.dataset.id) startWrongSession([actionEl.dataset.id], '错题单练');
        break;
      case 'remove-wrong': {
        const id = actionEl.dataset.id;
        state.wrong = state.wrong.filter(x => x !== id);
        save();
        ui.animateView = false;
        render({ preserveScroll: true, focus: '[data-action="retry-wrong-all"]' });
        toast('已移出错题本');
        break;
      }
      case 'clear-wrong':
        if (!wrongCount()) return;
        if (window.confirm('确定清空错题本吗？作答统计仍会保留，但错题清单将清空。')) {
          state.wrong = [];
          save();
          render({ preserveScroll: true });
          toast('错题本已清空');
        }
        break;
      case 'show-kp':
        if (actionEl.dataset.kp) openKp(actionEl.dataset.kp);
        break;
      case 'close-kp-dialog':
        closeKpDialog();
        break;
      case 'practice-kp': {
        const id = actionEl.dataset.kp;
        const kps = QS.filter(q => q.kp === id).map(q => q.id);
        closeKpDialog();
        beginSession(kps, { label: id + ' ' + KP[id].short, random: state.settings.order === 'random', shuffleOptions: state.settings.shuffleOptions });
        break;
      }
      case 'export-data':
        exportData();
        break;
      case 'import-data':
        importFile.value = '';
        importFile.click();
        break;
      case 'reset-all':
        if (window.confirm('确定清空所有作答记录、错题本、练习进度与筛选设置吗？此操作不可恢复。')) {
          state = defaultState();
          save();
          ui.summary = null;
          ui.view = 'home';
          ui.animateView = true;
          render();
          toast('已清空所有记录');
        }
        break;
      default:
        break;
    }
  }

  document.addEventListener('click', (event) => {
    const nav = event.target.closest('[data-nav]');
    if (nav && navRoot.contains(nav)) {
      navigate(nav.dataset.nav);
      return;
    }
    const actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      // A disabled native button will not dispatch click, but guard for browsers that do.
      if (actionEl.disabled) return;
      handleAction(actionEl, event);
    }
  });

  document.getElementById('brandHome').addEventListener('click', () => {
    if (state.session) navigate('quiz');
    else navigate('home');
  });

  main.addEventListener('change', (event) => {
    const countInput = event.target.closest('input[data-count-input]');
    if (countInput) {
      const pool = filteredQuestions().length;
      const raw = Math.floor(Number(countInput.value));
      if (!pool) { toast('当前范围没有可练习的题目'); return; }
      state.settings.count = Math.max(1, Math.min(pool, Number.isFinite(raw) ? raw : 20));
      save();
      ui.animateView = false;
      render({ preserveScroll: true, focus: 'input[data-count-input]' });
      toast('每组题数已设为 ' + state.settings.count + ' 题');
      return;
    }
    const input = event.target.closest('input[data-kp-toggle]');
    if (!input) return;
    const id = input.dataset.kpToggle;
    if (input.checked) {
      if (!state.settings.selectedKps.includes(id)) state.settings.selectedKps.push(id);
    } else {
      state.settings.selectedKps = state.settings.selectedKps.filter(x => x !== id);
    }
    clampCountSetting();
    save();
    ui.animateView = false;
    render({ preserveScroll: true, focus: 'input[data-kp-toggle="' + id + '"]' });
  });

  importFile.addEventListener('change', () => {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importBackupText(String(reader.result || ''));
    reader.onerror = () => toast('读取备份文件失败');
    reader.readAsText(file, 'utf-8');
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeKpDialog();
  });

  if (fontDialog) {
    fontDialogClose.addEventListener('click', () => fontDialog.close());
    fontDialog.addEventListener('click', (event) => {
      if (event.target === fontDialog) { fontDialog.close(); return; }
      const btn = event.target.closest('button');
      if (!btn || !fontDialog.contains(btn)) return;
      if (btn.hasAttribute('data-font-close')) { fontDialog.close(); return; }
      if (btn.hasAttribute('data-font-reset')) { applyFontScale(100, true); return; }
      if (btn.dataset.fontSize) { applyFontScale(btn.dataset.fontSize, true); return; }
      if (btn.dataset.fontStep) applyFontScale(fontScale + Number(btn.dataset.fontStep), true);
    });
    fontRange.addEventListener('input', () => applyFontScale(fontRange.value, true));
  }

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (dialog.open || gamepadIntroDialog.open || gamepadSettingsDialog.open || (fontDialog && fontDialog.open)) return;
    if (ui.view !== 'quiz' || !state.session) return;
    const active = document.activeElement;
    const key = event.key.toUpperCase();
    if (['A', 'B', 'C', 'D'].includes(key) && key.length === 1) {
      if (!state.session.current.submitted) {
        event.preventDefault();
        chooseOption(key);
      }
      return;
    }
    if (event.key === 'Enter') {
      if (active && active.closest && active.closest('button, a, input, textarea, select')) return;
      event.preventDefault();
      if (state.session.current.submitted) nextQuestion();
      else submitAnswer();
    }
  });

  document.addEventListener('visibilitychange', () => {
    // A background tab can resume with buttons still held; treat them as new presses.
    gamepad.prev.clear();
  });

  window.addEventListener('blur', () => { gamepad.prev.clear(); });
  window.addEventListener('beforeunload', () => { /* guidance: every accepted answer/time is saved continuously */ });

  // Register the service worker only on http(s); file:// has no worker support.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // initial render
  applyFontScale(fontScale, false);
  ui.animateView = true;
  render();
  updateGamepadStrip();
  setInterval(pollGamepad, 20);
})();
