/* ============ TaskFlow app ============ */
(() => {
  'use strict';

  const TASKS_KEY = 'taskflow.tasks.v1';
  const THEME_KEY = 'taskflow.theme.v1';
  const CATEGORIES = ['Study', 'Personal', 'Work', 'Projects'];
  const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
  const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
  const REPEATS = ['none', 'daily', 'weekly', 'monthly'];
  const REPEAT_LABEL = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
  const FILTER_ORDER = ['all', 'completed', 'pending'];
  const LOGO_MS = 420;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* Native Android wrapper (Capacitor). On the web these are all null. */
  const cap = window.Capacitor;
  const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const nativePlugins = isNative && cap.Plugins ? cap.Plugins : {};
  const nativeApp = nativePlugins.App || null;
  const nativeBars = nativePlugins.SystemBars || null;

  /* ---------- date helpers ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  function toLocalInput(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  function parseDue(value) {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  function startOfDay(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }
  function formatDue(value) {
    const d = parseDue(value);
    if (!d) return '';
    const dayDiff = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (dayDiff === 0) return time;
    if (dayDiff === 1) return `Tomorrow, ${time}`;
    if (dayDiff === -1) return `Yesterday, ${time}`;
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
  }
  function isOverdue(task) {
    if (task.completed) return false;
    const d = parseDue(task.due);
    return !!d && d.getTime() < Date.now();
  }
  function advanceDue(dueValue, repeat) {
    const d = (parseDue(dueValue) || new Date());
    const step = (date) => {
      if (repeat === 'daily') date.setDate(date.getDate() + 1);
      else if (repeat === 'weekly') date.setDate(date.getDate() + 7);
      else date.setMonth(date.getMonth() + 1);
    };
    step(d);
    let guard = 0;
    while (d.getTime() <= Date.now() && guard++ < 500) step(d);
    return toLocalInput(d);
  }

  /* ---------- storage ---------- */
  const newId = () => (window.crypto && typeof window.crypto.randomUUID === 'function'
    ? window.crypto.randomUUID()
    : 't-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8));

  function normalizeSteps(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s) => s && typeof s.text === 'string' && s.text.trim())
      .slice(0, 20)
      .map((s) => ({
        id: String(s.id || newId()),
        text: s.text.trim().slice(0, 80),
        done: !!s.done
      }));
  }

  function normalizeTask(t) {
    return {
      id: String(t.id),
      title: String(t.title || '').slice(0, 80),
      description: typeof t.description === 'string' ? t.description : '',
      due: typeof t.due === 'string' ? t.due : '',
      priority: Object.prototype.hasOwnProperty.call(PRIORITY_RANK, t.priority) ? t.priority : 'medium',
      category: CATEGORIES.includes(t.category) ? t.category : 'Personal',
      repeat: REPEATS.includes(t.repeat) ? t.repeat : 'none',
      steps: normalizeSteps(t.steps),
      completed: !!t.completed,
      createdAt: Number(t.createdAt) || Date.now(),
      completedAt: t.completedAt || null
    };
  }

  function saveTasks(list = tasks) {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn('TaskFlow: could not save tasks', err);
    }
  }

  // Sample tasks from older builds. A fresh start must be empty; remove only these
  // exact preset tasks from saved data and keep everything the user typed.
  const SAMPLE_TASKS = {
    'Wake up Early': 1,
    'Work out a bit': 2,
    'Study for 45 min': 3,
    'Go to college': 4,
    'Submit all assignments Due': 5,
    'Have proper food': 6,
    'Go to Gym': 7
  };
  const isSampleTask = (t) =>
    SAMPLE_TASKS[t.title] !== undefined && t.id === 'seed-' + SAMPLE_TASKS[t.title];

  function loadTasks() {
    try {
      const raw = localStorage.getItem(TASKS_KEY);
      if (raw === null) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const valid = parsed.filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string');
      const kept = valid.filter((t) => !isSampleTask(t)).map(normalizeTask);
      if (kept.length !== valid.length) saveTasks(kept);
      return kept;
    } catch (err) {
      console.warn('TaskFlow: could not read saved tasks', err);
      return [];
    }
  }



  let tasks = loadTasks();

  /* ---------- theme ---------- */
  let theme = 'light';
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') theme = savedTheme;
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';
  } catch (err) { /* ignore */ }

  function applyTheme(value) {
    document.documentElement.dataset.theme = value;
    $$('[data-action="theme"]').forEach((btn) => {
      const next = value === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', `Switch to ${next} theme`);
      btn.setAttribute('title', `Switch to ${next} theme`);
    });
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', value === 'dark' ? '#1c1b18' : '#f3f4ee');
    // Match the Android status and navigation bar icons to the app theme.
    if (nativeBars && typeof nativeBars.setStyle === 'function') {
      const style = value === 'dark' ? 'DARK' : 'LIGHT';
      ['StatusBar', 'NavigationBar'].forEach((bar) => {
        try {
          const call = nativeBars.setStyle({ style, bar });
          if (call && typeof call.catch === 'function') call.catch(() => {});
        } catch (err) { /* bars are cosmetic; keep the app usable */ }
      });
    }
    try { localStorage.setItem(THEME_KEY, value); } catch (err) { /* ignore */ }
  }
  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
  }
  applyTheme(theme);

  /* ---------- elements ---------- */
  const screenEls = {
    welcome: $('#screen-welcome'),
    home: $('#screen-home'),
    form: $('#screen-form'),
    end: $('#screen-end')
  };
  const listEl = $('#task-list');
  const emptyEl = $('#empty-state');
  const searchEl = $('#search');
  const sortEl = $('#sort');
  const segmentedEl = $('.segmented');
  const formEl = $('#task-form');
  const fTitle = $('#f-title');
  const fDesc = $('#f-desc');
  const fDue = $('#f-due');
  const fCategory = $('#f-category');
  const fRepeat = $('#f-repeat');
  const formTitleEl = $('#form-title');
  const submitBtn = $('#btn-submit');
  const titleError = $('#title-error');
  const priorityInputs = $$('input[name="priority"]');
  const toastEl = $('#toast');
  const formBody = $('#form-body');
  const stepsEditEl = $('#steps-edit');
  const addStepBtn = $('#btn-add-step');
  const flyLogo = $('#fly-logo');

  const ui = {
    screen: 'welcome',
    filter: 'all',
    category: 'all',
    query: '',
    sort: 'priority',
    editingId: null
  };
  let lastNewId = null;
  const expandedSteps = new Set();
  const reminded = new Set();

  /* ---------- screen flow ---------- */
  function showScreen(name) {
    if (!screenEls[name]) return;
    const changed = ui.screen !== name;
    ui.screen = name;
    Object.entries(screenEls).forEach(([key, el]) => {
      const on = key === name;
      el.classList.toggle('is-active', on);
      el.toggleAttribute('inert', !on);
      el.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    if (name === 'home') renderHome();
    if (changed) {
      const body = name === 'home' ? $('#home-body') : name === 'form' ? formBody : null;
      if (body) body.scrollTop = 0;
    }
  }

  /* ---------- welcome -> home: one logo that moves ---------- */
  let logoFlying = false;

  let logoTimer = 0;

  function playWelcomeToHome() {
    if (logoFlying) return;
    const home = screenEls.home;
    const welcome = screenEls.welcome;
    const fromEl = $('.hero-logo', welcome);
    if (!fromEl || reduceMotion.matches) {
      home.classList.remove('is-entering');
      showScreen('home');
      return;
    }

    const fromRect = fromEl.getBoundingClientRect();

    // Hide the welcome parts with a soft fade; prepare home with its parts waiting.
    welcome.classList.add('is-leaving');
    home.classList.add('is-entering');
    showScreen('home');

    const toRect = $('.brand-logo', home).getBoundingClientRect();
    if (!fromRect.width || !toRect.width) {
      home.classList.remove('is-entering');
      return;
    }

    logoFlying = true;
    flyLogo.style.left = fromRect.left + 'px';
    flyLogo.style.top = fromRect.top + 'px';
    flyLogo.style.width = fromRect.width + 'px';
    flyLogo.style.height = fromRect.height + 'px';
    flyLogo.style.transform = 'translate(0px, 0px) scale(1, 1)';
    flyLogo.style.opacity = '1';
    flyLogo.style.transition = 'none';
    flyLogo.classList.add('is-flying');

    const dx = toRect.left - fromRect.left;
    const dy = toRect.top - fromRect.top;
    const sx = toRect.width / fromRect.width;
    const sy = toRect.height / fromRect.height;

    // Start the flight on the next frame so the start state is painted.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        flyLogo.style.transition = `transform ${LOGO_MS}ms cubic-bezier(.32, .06, .2, 1)`;
        flyLogo.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
      });
    });

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      logoFlying = false;
      clearTimeout(logoTimer);
      flyLogo.classList.remove('is-flying');
      flyLogo.style.transition = '';
      flyLogo.style.transform = '';
      flyLogo.removeEventListener('transitionend', onEnd);
      welcome.classList.remove('is-leaving');
      home.classList.remove('is-entering');
      home.dataset.landed = '1';
    };
    const onEnd = (e) => { if (e.target === flyLogo && e.propertyName === 'transform') finish(); };
    flyLogo.addEventListener('transitionend', onEnd);
    logoTimer = setTimeout(finish, LOGO_MS + 120);
  }

  /* ---------- rendering ---------- */
  const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg>';
  const ICON_PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 6.5 3 3"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.8h6V7M6.5 7l.8 12.2h9.4L17.5 7M10 11v5M14 11v5"/></svg>';
  const ICON_CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  const ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function renderProgress() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    // Scale the fill (GPU friendly) instead of animating its width (layout).
    $('#progress-fill').style.transform = `scaleX(${total ? done / total : 0})`;
    $('#progress-bar').setAttribute('aria-valuenow', String(pct));
    $('#progress-label').textContent = total ? `${done} of ${total} done` : 'No tasks yet';
  }

  function hasActiveFilter() {
    return ui.filter !== 'all' || ui.category !== 'all' || ui.query.trim() !== '';
  }

  function matchesFilters(t) {
    if (ui.filter === 'completed' && !t.completed) return false;
    if (ui.filter === 'pending' && t.completed) return false;
    if (ui.category !== 'all' && t.category !== ui.category) return false;
    const q = ui.query.trim().toLowerCase();
    if (q) {
      const hay = `${t.title} ${t.description} ${t.category} ${t.steps.map((s) => s.text).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function visibleTasks() {
    const filtered = tasks.filter(matchesFilters);

    const dueValue = (t) => {
      const d = parseDue(t.due);
      return d ? d.getTime() : Infinity;
    };
    const byCreatedDesc = (a, b) => b.createdAt - a.createdAt;
    const byPriority = (a, b) =>
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      dueValue(a) - dueValue(b) ||
      byCreatedDesc(a, b);
    const byDue = (a, b) => {
      const da = dueValue(a);
      const db = dueValue(b);
      if (da !== db) return da - db;
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || byCreatedDesc(a, b);
    };
    const sorters = { priority: byPriority, due: byDue, newest: byCreatedDesc };
    return filtered.sort(sorters[ui.sort] || byPriority);
  }

  function stepsHtml(t) {
    if (!t.steps.length) return '';
    const done = t.steps.filter((s) => s.done).length;
    const open = expandedSteps.has(t.id);
    const rows = t.steps.map((s) => `<li class="step${s.done ? ' is-done' : ''}" data-step="${esc(s.id)}">
        <button class="step-check" type="button" role="checkbox" aria-checked="${s.done}" data-action="step" data-step="${esc(s.id)}" aria-label="Mark step ${s.done ? 'not done' : 'done'}: ${esc(s.text)}">${ICON_CHECK}</button>
        <span class="step-text">${esc(s.text)}</span>
      </li>`).join('');
    return `<div class="task-steps">
      <button class="steps-toggle" type="button" data-action="steps" aria-expanded="${open}">${ICON_CHEVRON}<span>${done} of ${t.steps.length} steps</span></button>
      <ul class="steps-list"${open ? '' : ' hidden'}>${rows}</ul>
    </div>`;
  }

  function taskHtml(t) {
    const due = formatDue(t.due);
    const overdue = isOverdue(t);
    const meta = [];
    if (due) {
      meta.push(`<span class="meta-due${overdue ? ' is-overdue' : ''}">${overdue ? 'Overdue · ' : ''}${esc(due)}</span>`);
    }
    meta.push(`<span class="meta-cat">${esc(t.category)}</span>`);
    meta.push(`<span class="meta-pri pri-${t.priority}"><i></i>${PRIORITY_LABEL[t.priority]}</span>`);
    if (t.repeat !== 'none') meta.push(`<span class="meta-repeat">${REPEAT_LABEL[t.repeat]}</span>`);
    const cls = `task${t.completed ? ' is-done' : ''}${t.id === lastNewId ? ' is-new' : ''}`;
    return `<li class="${cls}" data-id="${esc(t.id)}">
      <button class="task-check" type="button" role="checkbox" aria-checked="${t.completed}" data-action="toggle" aria-label="${t.completed ? 'Mark as pending' : 'Mark as complete'}: ${esc(t.title)}">${ICON_CHECK}</button>
      <div class="task-main">
        <p class="task-title">${esc(t.title)}</p>
        ${t.description ? `<p class="task-desc">${esc(t.description)}</p>` : ''}
        <p class="task-meta">${meta.join('')}</p>
        ${stepsHtml(t)}
      </div>
      <div class="task-actions">
        <button class="mini-btn" type="button" data-action="edit" aria-label="Edit task: ${esc(t.title)}">${ICON_PENCIL}</button>
        <button class="mini-btn" type="button" data-action="delete" aria-label="Delete task: ${esc(t.title)}">${ICON_TRASH}</button>
      </div>
    </li>`;
  }

  let emptyCopy = '';
  function renderEmptyState(isEmpty) {
    emptyEl.hidden = !isEmpty;
    if (!isEmpty) {
      emptyCopy = '';
      emptyEl.classList.remove('is-in');
      return;
    }
    // A filter that hides every task must say so, even when there are no tasks yet.
    const filtered = hasActiveFilter();
    const title = filtered ? 'No tasks match this filter.' : 'Nothing here yet.';
    const sub = filtered ? 'Try another filter or clear it.' : 'Tap + New Task to write down your first one.';
    $('.empty-title', emptyEl).textContent = title;
    $('.empty-sub', emptyEl).textContent = sub;
    const key = title + '|' + sub;
    if (emptyCopy !== key) {
      emptyCopy = key;
      emptyEl.classList.remove('is-in');
      void emptyEl.offsetWidth;
      if (!emptyEl.hidden) emptyEl.classList.add('is-in');
    }
  }

  function renderTaskList() {
    const items = visibleTasks();
    listEl.innerHTML = items.map(taskHtml).join('');
    lastNewId = null;
    renderEmptyState(items.length === 0);
  }

  function renderSegmented() {
    $$('#screen-home .segmented button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.filter === ui.filter)));
    if (segmentedEl) segmentedEl.style.setProperty('--seg-index', String(Math.max(0, FILTER_ORDER.indexOf(ui.filter))));
  }

  function renderChips() {
    $$('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.category === ui.category)));
  }

  function renderHome() {
    renderProgress();
    renderTaskList();
    renderSegmented();
    renderChips();
    if (searchEl.value !== ui.query) searchEl.value = ui.query;
    if (sortEl.value !== ui.sort) sortEl.value = ui.sort;
  }

  /* ---------- task actions ---------- */
  const findTask = (id) => tasks.find((t) => t.id === id);
  const rowFor = (id) => {
    const rows = listEl.children;
    for (let i = 0; i < rows.length; i++) if (rows[i].dataset.id === id) return rows[i];
    return null;
  };

  function updateRow(row, t) {
    row.classList.toggle('is-done', t.completed);
    const check = $('.task-check', row);
    if (check) {
      check.setAttribute('aria-checked', String(t.completed));
      check.setAttribute('aria-label', `${t.completed ? 'Mark as pending' : 'Mark as complete'}: ${t.title}`);
    }
  }

  function makeNextRepeat(t) {
    const { id, completed, completedAt, createdAt, ...rest } = t;
    return {
      ...rest,
      id: newId(),
      due: advanceDue(t.due, t.repeat),
      steps: t.steps.map((s) => ({ id: newId(), text: s.text, done: false })),
      completed: false,
      completedAt: null,
      createdAt: Date.now()
    };
  }

  function toggleTask(id) {
    const t = findTask(id);
    if (!t) return;
    t.completed = !t.completed;
    t.completedAt = t.completed ? Date.now() : null;
    let nextTask = null;
    if (t.completed && t.repeat !== 'none') {
      nextTask = makeNextRepeat(t);
      tasks.push(nextTask);
    }
    saveTasks();
    renderProgress();

    const row = rowFor(id);
    const stillVisible = matchesFilters(t);

    if (nextTask) {
      lastNewId = nextTask.id;
      renderTaskList();
      showToast(`Repeats · next ${formatDue(nextTask.due)}`);
    } else if (row && stillVisible) {
      updateRow(row, t);
    } else {
      renderTaskList();
    }
  }

  function deleteTask(id) {
    const row = rowFor(id);
    if (row && row.classList.contains('is-leaving')) return;
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const [removed] = tasks.splice(idx, 1);
    saveTasks();
    renderProgress();

    const finish = () => {
      // Remove only this row instead of rebuilding the whole list.
      if (row && row.parentNode === listEl) row.remove();
      renderEmptyState(listEl.children.length === 0);
      showToast('Task deleted', {
        label: 'Undo',
        onClick: () => {
          tasks.splice(Math.min(idx, tasks.length), 0, removed);
          saveTasks();
          renderProgress();
          lastNewId = removed.id;
          renderTaskList();
        }
      });
    };

    if (row && !reduceMotion.matches) {
      row.classList.add('is-leaving');
      setTimeout(finish, 190);
    } else {
      finish();
    }
  }

  function toggleStep(taskId, stepId, btn) {
    const t = findTask(taskId);
    if (!t) return;
    const step = t.steps.find((s) => s.id === stepId);
    if (!step) return;
    step.done = !step.done;
    saveTasks();
    const li = btn.closest('.step');
    if (li) li.classList.toggle('is-done', step.done);
    btn.setAttribute('aria-checked', String(step.done));
    btn.setAttribute('aria-label', `Mark step ${step.done ? 'not done' : 'done'}: ${step.text}`);
    const row = rowFor(taskId);
    if (row) {
      const toggle = $('.steps-toggle span', row);
      if (toggle) toggle.textContent = `${t.steps.filter((s) => s.done).length} of ${t.steps.length} steps`;
    }
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove('is-visible');
  }
  function showToast(message, action) {
    clearTimeout(toastTimer);
    toastEl.innerHTML = '';
    const text = document.createElement('span');
    text.textContent = message;
    toastEl.appendChild(text);
    if (action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        hideToast();
        action.onClick();
      });
      toastEl.appendChild(btn);
    }
    toastEl.classList.add('is-visible');
    toastTimer = setTimeout(hideToast, action ? 5000 : 2400);
  }

  /* ---------- due reminders (gentle, in-app) ---------- */
  function markPastAsReminded() {
    const now = Date.now();
    tasks.forEach((t) => {
      const d = parseDue(t.due);
      if (d && d.getTime() <= now) reminded.add(t.id);
    });
  }
  function checkReminders() {
    const now = Date.now();
    for (const t of tasks) {
      if (t.completed || reminded.has(t.id)) continue;
      const d = parseDue(t.due);
      if (d && d.getTime() <= now) {
        reminded.add(t.id);
        showToast(`Due now · ${t.title}`, {
          label: 'Done',
          onClick: () => toggleTask(t.id)
        });
        return;
      }
    }
  }

  /* ---------- form ---------- */
  function setPriority(value) {
    priorityInputs.forEach((input) => { input.checked = input.value === value; });
  }
  function checkedPriority() {
    const checked = priorityInputs.find((input) => input.checked);
    return checked ? checked.value : null;
  }
  function clearTitleError() {
    titleError.hidden = true;
    fTitle.removeAttribute('aria-invalid');
  }

  let editingSteps = [];
  function renderStepsEditor(focusId) {
    stepsEditEl.innerHTML = editingSteps.map((s, i) => `<li class="step-row" data-step="${esc(s.id)}">
        <input type="text" maxlength="80" value="${esc(s.text)}" placeholder="Step ${i + 1}" aria-label="Step ${i + 1}">
        <button class="step-remove" type="button" aria-label="Remove step ${i + 1}">${ICON_X}</button>
      </li>`).join('');
    if (focusId) {
      const row = $$('.step-row', stepsEditEl).find((r) => r.dataset.step === focusId);
      if (row) $('input', row).focus({ preventScroll: false });
    }
  }
  function addStep() {
    if (editingSteps.length >= 12) return;
    const step = { id: newId(), text: '', done: false };
    editingSteps.push(step);
    renderStepsEditor(step.id);
  }

  function openForm(id = null) {
    const t = id ? findTask(id) : null;
    if (id && !t) return;
    ui.editingId = t ? t.id : null;
    formTitleEl.textContent = t ? 'Edit Task' : 'Create New Task';
    submitBtn.textContent = t ? 'Save' : 'Create';
    fTitle.value = t ? t.title : '';
    fDesc.value = t ? t.description : '';
    fDue.value = t ? t.due : '';
    fCategory.value = t ? t.category : (ui.category !== 'all' ? ui.category : 'Personal');
    fRepeat.value = t ? t.repeat : 'none';
    setPriority(t ? t.priority : 'medium');
    editingSteps = t ? t.steps.map((s) => ({ ...s })) : [];
    renderStepsEditor();
    clearTitleError();
    showScreen('form');
    formBody.scrollTop = 0;
    setTimeout(() => {
      if (ui.screen === 'form') fTitle.focus({ preventScroll: true });
    }, 190);
  }

  function closeForm() {
    ui.editingId = null;
    showScreen('home');
  }

  function collectSteps() {
    const known = new Map(editingSteps.map((s) => [s.id, s]));
    return $$('.step-row', stepsEditEl)
      .map((row) => {
        const input = $('input', row);
        const text = input.value.trim().replace(/\s+/g, ' ').slice(0, 80);
        if (!text) return null;
        const prev = known.get(row.dataset.step);
        return { id: row.dataset.step, text, done: !!(prev && prev.done) };
      })
      .filter(Boolean);
  }

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = fTitle.value.trim().replace(/\s+/g, ' ');
    if (!title) {
      titleError.hidden = false;
      fTitle.setAttribute('aria-invalid', 'true');
      fTitle.focus();
      return;
    }
    const payload = {
      title,
      description: fDesc.value.trim(),
      due: fDue.value || '',
      priority: checkedPriority() || 'medium',
      category: CATEGORIES.includes(fCategory.value) ? fCategory.value : 'Personal',
      repeat: REPEATS.includes(fRepeat.value) ? fRepeat.value : 'none',
      steps: collectSteps()
    };
    if (ui.editingId) {
      const t = findTask(ui.editingId);
      if (!t) { closeForm(); return; }
      Object.assign(t, payload);
      saveTasks();
      closeForm();
      showToast('Task updated');
      setTimeout(checkReminders, 1200);
    } else {
      const created = {
        id: newId(),
        completed: false,
        createdAt: Date.now(),
        completedAt: null,
        ...payload
      };
      tasks.push(created);
      saveTasks();
      lastNewId = created.id;
      closeForm();
      showToast('Task created');
      setTimeout(checkReminders, 1200);
    }
  });



  fTitle.addEventListener('input', clearTitleError);

  addStepBtn.addEventListener('click', addStep);

  stepsEditEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.step-remove');
    if (!btn) return;
    const row = btn.closest('.step-row');
    if (!row) return;
    editingSteps = editingSteps.filter((s) => s.id !== row.dataset.step);
    renderStepsEditor();
  });

  stepsEditEl.addEventListener('input', (e) => {
    const row = e.target.closest('.step-row');
    if (!row) return;
    const step = editingSteps.find((s) => s.id === row.dataset.step);
    if (step) step.text = e.target.value;
  });

  stepsEditEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) {
      e.preventDefault();
      addStep();
    }
  });

  /* ---------- events ---------- */
  $('#btn-get-started').addEventListener('click', playWelcomeToHome);
  $('#btn-new-task').addEventListener('click', () => openForm());
  $('#btn-back').addEventListener('click', closeForm);
  $('#btn-cancel').addEventListener('click', closeForm);
  $('#btn-quit').addEventListener('click', () => showScreen('end'));
  $('#btn-reopen').addEventListener('click', () => showScreen('home'));
  $$('[data-action="theme"]').forEach((btn) => btn.addEventListener('click', toggleTheme));

  $$('#screen-home .segmented button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter;
      if (next === ui.filter) return;
      ui.filter = next;
      renderSegmented();
      renderTaskList();
    });
  });

  $$('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (ui.screen !== 'home') return;
      const next = btn.dataset.category;
      // Tap the active category again to show every category.
      ui.category = next === ui.category && next !== 'all' ? 'all' : next;
      renderChips();
      renderTaskList();
    });
  });

  let searchRaf = 0;
  searchEl.addEventListener('input', () => {
    ui.query = searchEl.value;
    if (searchRaf) return;
    searchRaf = requestAnimationFrame(() => {
      searchRaf = 0;
      renderTaskList();
    });
  });

  sortEl.addEventListener('change', () => {
    ui.sort = sortEl.value;
    renderTaskList();
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const row = btn.closest('.task');
    if (!row) return;
    const id = row.dataset.id;
    const action = btn.dataset.action;
    if (action === 'toggle') toggleTask(id);
    else if (action === 'edit') openForm(id);
    else if (action === 'delete') deleteTask(id);
    else if (action === 'steps') {
      const list = $('.steps-list', row);
      if (!list) return;
      const open = list.hidden;
      list.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        list.classList.remove('is-opening');
        void list.offsetWidth;
        list.classList.add('is-opening');
        expandedSteps.add(id);
      } else {
        expandedSteps.delete(id);
      }
    } else if (action === 'step') {
      toggleStep(id, btn.dataset.step, btn);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.screen === 'form') {
      e.preventDefault();
      closeForm();
    }
  });

  /* ---------- Android hardware back button ---------- */
  function handleNativeBack() {
    // First press closes the keyboard when a field is focused.
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
      active.blur();
      return;
    }
    if (ui.screen === 'form') { closeForm(); return; }
    if (ui.screen === 'end') { showScreen('home'); return; }
    if (nativeApp && typeof nativeApp.exitApp === 'function') {
      try {
        const call = nativeApp.exitApp();
        if (call && typeof call.catch === 'function') call.catch(() => {});
      } catch (err) { /* ignore */ }
    }
  }

  if (nativeApp && typeof nativeApp.addListener === 'function') {
    try {
      nativeApp.addListener('backButton', handleNativeBack);
      nativeApp.addListener('appStateChange', (state) => {
        if (state && state.isActive) checkReminders();
      });
    } catch (err) {
      console.warn('TaskFlow: native listeners did not attach', err);
    }
  }

  /* ---------- init ---------- */
  Object.entries(screenEls).forEach(([key, el]) => {
    const on = key === 'welcome';
    el.classList.toggle('is-active', on);
    el.toggleAttribute('inert', !on);
    el.setAttribute('aria-hidden', on ? 'false' : 'true');
  });
  ui.screen = 'welcome';
  renderHome();

  markPastAsReminded();
  setInterval(checkReminders, 15000);
  setTimeout(checkReminders, 4000);

  /* ---------- offline / installable ---------- */
  // The Android app loads its files from the APK, so it does not need a service worker.
  if (!isNative && 'serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('TaskFlow: service worker did not register', err);
      });
    });
  }
})();
