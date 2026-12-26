/* ============ TaskFlow app ============ */
(() => {
  'use strict';

  const TASKS_KEY = 'taskflow.tasks.v1';
  const THEME_KEY = 'taskflow.theme.v1';
  const CATEGORIES = ['Study', 'Personal', 'Work', 'Projects'];
  const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
  const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

  /* ---------- storage ---------- */
  function normalizeTask(t) {
    return {
      id: String(t.id),
      title: String(t.title || '').slice(0, 80),
      description: typeof t.description === 'string' ? t.description : '',
      due: typeof t.due === 'string' ? t.due : '',
      priority: Object.prototype.hasOwnProperty.call(PRIORITY_RANK, t.priority) ? t.priority : 'medium',
      category: CATEGORIES.includes(t.category) ? t.category : 'Personal',
      completed: !!t.completed,
      createdAt: Number(t.createdAt) || Date.now(),
      completedAt: t.completedAt || null
    };
  }

  function seedTasks() {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    const at = (h, m = 0) => {
      const d = new Date(base);
      d.setHours(h, m, 0, 0);
      return toLocalInput(d);
    };
    const rows = [
      ['Wake up Early', at(6), 'high', 'Personal'],
      ['Work out a bit', at(7), 'high', 'Personal'],
      ['Study for 45 min', at(7, 45), 'high', 'Study'],
      ['Go to college', at(9), 'medium', 'Study'],
      ['Submit all assignments Due', at(17), 'medium', 'Projects'],
      ['Have proper food', at(21), 'medium', 'Personal'],
      ['Go to Gym', at(19), 'low', 'Personal']
    ];
    const now = Date.now();
    return rows.map(([title, due, priority, category], i) => ({
      id: 'seed-' + (i + 1),
      title,
      description: '',
      due,
      priority,
      category,
      completed: false,
      createdAt: now - (rows.length - i) * 60000,
      completedAt: null
    }));
  }

  function saveTasks(list = tasks) {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn('TaskFlow: could not save tasks', err);
    }
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(TASKS_KEY);
      if (raw === null) {
        const seeded = seedTasks();
        saveTasks(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string')
        .map(normalizeTask);
    } catch (err) {
      console.warn('TaskFlow: could not read saved tasks', err);
      return [];
    }
  }

  function newId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 't-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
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
  const formEl = $('#task-form');
  const fTitle = $('#f-title');
  const fDesc = $('#f-desc');
  const fDue = $('#f-due');
  const fCategory = $('#f-category');
  const formTitleEl = $('#form-title');
  const submitBtn = $('#btn-submit');
  const titleError = $('#title-error');
  const priorityInputs = $$('input[name="priority"]');
  const toastEl = $('#toast');
  const formBody = $('#form-body');

  const ui = {
    screen: 'welcome',
    filter: 'all',
    category: 'all',
    query: '',
    sort: 'priority',
    editingId: null
  };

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

  /* ---------- rendering ---------- */
  const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg>';
  const ICON_PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 6.5 3 3"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.8h6V7M6.5 7l.8 12.2h9.4L17.5 7M10 11v5M14 11v5"/></svg>';

  function renderProgress() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    $('#progress-fill').style.width = pct + '%';
    $('#progress-bar').setAttribute('aria-valuenow', String(pct));
    $('#progress-label').textContent = total ? `${done} of ${total} done` : 'No tasks yet';
  }

  function visibleTasks() {
    const q = ui.query.trim().toLowerCase();
    const filtered = tasks.filter((t) => {
      if (ui.filter === 'completed' && !t.completed) return false;
      if (ui.filter === 'pending' && t.completed) return false;
      if (ui.category !== 'all' && t.category !== ui.category) return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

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

  function taskHtml(t) {
    const due = formatDue(t.due);
    const overdue = isOverdue(t);
    const meta = [];
    if (due) {
      meta.push(`<span class="meta-due${overdue ? ' is-overdue' : ''}">${overdue ? 'Overdue · ' : ''}${esc(due)}</span>`);
    }
    meta.push(`<span class="meta-cat">${esc(t.category)}</span>`);
    meta.push(`<span class="meta-pri pri-${t.priority}"><i></i>${PRIORITY_LABEL[t.priority]}</span>`);
    return `<li class="task${t.completed ? ' is-done' : ''}" data-id="${esc(t.id)}">
      <button class="task-check" type="button" role="checkbox" aria-checked="${t.completed}" data-action="toggle" aria-label="${t.completed ? 'Mark as pending' : 'Mark as complete'}: ${esc(t.title)}">${ICON_CHECK}</button>
      <div class="task-main">
        <p class="task-title">${esc(t.title)}</p>
        ${t.description ? `<p class="task-desc">${esc(t.description)}</p>` : ''}
        <p class="task-meta">${meta.join('')}</p>
      </div>
      <div class="task-actions">
        <button class="mini-btn" type="button" data-action="edit" aria-label="Edit task: ${esc(t.title)}">${ICON_PENCIL}</button>
        <button class="mini-btn" type="button" data-action="delete" aria-label="Delete task: ${esc(t.title)}">${ICON_TRASH}</button>
      </div>
    </li>`;
  }

  function renderTaskList() {
    const items = visibleTasks();
    listEl.innerHTML = items.map(taskHtml).join('');
    const isEmpty = items.length === 0;
    emptyEl.hidden = !isEmpty;
    if (isEmpty) {
      emptyEl.textContent = tasks.length === 0
        ? 'No tasks yet. Tap + New Task to add your first one.'
        : 'No tasks match this view. Try another filter or search.';
    }
  }

  function renderHome() {
    renderProgress();
    renderTaskList();
    $$('#screen-home .segmented button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.filter === ui.filter)));
    $$('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.category === ui.category)));
    searchEl.value = ui.query;
    sortEl.value = ui.sort;
  }

  /* ---------- task actions ---------- */
  const findTask = (id) => tasks.find((t) => t.id === id);

  function toggleTask(id) {
    const t = findTask(id);
    if (!t) return;
    t.completed = !t.completed;
    t.completedAt = t.completed ? Date.now() : null;
    saveTasks();
    renderProgress();
    renderTaskList();
  }

  function deleteTask(id) {
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const [removed] = tasks.splice(idx, 1);
    saveTasks();
    renderProgress();
    renderTaskList();
    showToast('Task deleted', {
      label: 'Undo',
      onClick: () => {
        tasks.splice(Math.min(idx, tasks.length), 0, removed);
        saveTasks();
        renderProgress();
        renderTaskList();
      }
    });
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
    toastTimer = setTimeout(hideToast, action ? 5000 : 2200);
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
    setPriority(t ? t.priority : 'medium');
    clearTitleError();
    showScreen('form');
    formBody.scrollTop = 0;
    setTimeout(() => {
      if (ui.screen === 'form') fTitle.focus({ preventScroll: true });
    }, 220);
  }

  function closeForm() {
    ui.editingId = null;
    showScreen('home');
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
      category: CATEGORIES.includes(fCategory.value) ? fCategory.value : 'Personal'
    };
    if (ui.editingId) {
      const t = findTask(ui.editingId);
      if (!t) { closeForm(); return; }
      Object.assign(t, payload);
      saveTasks();
      closeForm();
      showToast('Task updated');
    } else {
      tasks.push({
        id: newId(),
        completed: false,
        createdAt: Date.now(),
        completedAt: null,
        ...payload
      });
      saveTasks();
      closeForm();
      showToast('Task created');
    }
  });

  priorityInputs.forEach((input) => {
    input.addEventListener('change', () => {
      if (input.checked) {
        priorityInputs.forEach((other) => { if (other !== input) other.checked = false; });
      } else if (!checkedPriority()) {
        input.checked = true;
      }
    });
  });

  fTitle.addEventListener('input', clearTitleError);

  /* ---------- events ---------- */
  $('#btn-get-started').addEventListener('click', () => showScreen('home'));
  $('#btn-new-task').addEventListener('click', () => openForm());
  $('#btn-back').addEventListener('click', closeForm);
  $('#btn-cancel').addEventListener('click', closeForm);
  $('#btn-quit').addEventListener('click', () => showScreen('end'));
  $('#btn-reopen').addEventListener('click', () => showScreen('home'));
  $$('[data-action="theme"]').forEach((btn) => btn.addEventListener('click', toggleTheme));

  $$('#screen-home .segmented button').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filter = btn.dataset.filter;
      renderHome();
    });
  });

  $$('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.category = btn.dataset.category;
      renderHome();
    });
  });

  searchEl.addEventListener('input', () => {
    ui.query = searchEl.value;
    renderTaskList();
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
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.screen === 'form') {
      e.preventDefault();
      closeForm();
    }
  });

  /* ---------- init ---------- */
  Object.entries(screenEls).forEach(([key, el]) => {
    const on = key === 'welcome';
    el.classList.toggle('is-active', on);
    el.toggleAttribute('inert', !on);
    el.setAttribute('aria-hidden', on ? 'false' : 'true');
  });
  ui.screen = 'welcome';
  renderHome();
})();
