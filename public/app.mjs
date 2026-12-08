import { renderTeacher, renderBoard } from './teacher.mjs';
import { renderTeam, updateQuotaProgress } from './team.mjs';
import { API_ORIGIN } from './runtime.mjs';

const app = document.querySelector('#app');
const modeNav = document.querySelector('#mode-navigation') ?? document.querySelector('#navigation');
const rulesDialog = document.querySelector('#game-rules');
const notification = document.querySelector('#notification');
const params = new URLSearchParams(location.search);
const baseUrl = new URL('./', location.href);
const roomStorage = `city-lesson.host.${baseUrl.pathname}`;
const readerStorage = `city-lesson.reader.${baseUrl.pathname}`;
const store = (storage, key, value) => {
  try {
    if (value === undefined) return JSON.parse(storage.getItem(key));
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    return null;
  }
};
const role = params.has('host') ? 'teacher' : params.has('board') || params.has('screen') ? 'board'
  : params.has('team') || params.has('play') ? 'team' : 'home';
const inLink = params.get('class') && (params.get('team') || params.get('board'));
const cleanCode = value => (value ?? '').trim().toUpperCase();
const initialReader = inLink ? {
  role, classCode: cleanCode(params.get('class')), token: cleanCode(params.get('team') || params.get('board')),
} : store(sessionStorage, readerStorage);

let session = role === 'teacher' ? store(localStorage, roomStorage)
  : role === initialReader?.role ? initialReader : null;
let view = null;
let boardCode = '';
let teamTab = 'overview';
let busy = false;
let polling = false;
let requestSequence = 0;
let clockSync = { server: Date.now(), local: performance.now() };
let notificationTimeout;
let wheelAnimation = false;
let connectionLost = false;
let reconnectAt = 0;

export function esc(value) {
  const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, character => escapes[character]);
}

function formatClock(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function updateClocks() {
  const current = clockSync.server + performance.now() - clockSync.local;
  const remaining = view?.startedAt ? view.startedAt + 45 * 60_000 - current : 45 * 60_000;
  for (const clock of document.querySelectorAll('[data-clock]')) {
    const text = formatClock(remaining);
    if (clock.textContent !== text) clock.textContent = text;
  }
}

function joinForm() {
  return `
    <form class="join-form" data-form="join">
      <label for="join-code">Код команды</label>
      <div class="join-inputs">
        <input id="join-code" name="code" type="text" placeholder="ABCDE–FGHJK" autocomplete="off"
          autocapitalize="characters" spellcheck="false" maxlength="16" aria-describedby="join-hint" required>
        <button class="button button-primary" type="submit">Войти</button>
      </div>
      <small id="join-hint">Введите полный код от ведущего.</small>
    </form>`;
}

function renderHome() {
  return `
    <section class="home-hero" aria-labelledby="home-title">
      <div class="hero-visual"><img src="./city-hero.jpg" alt="" width="1536" height="1024" fetchpriority="high"></div>
      <div class="hero-content">
        <p class="hero-label"><span aria-hidden="true">◷</span> Командная игра · 45 минут</p>
        <h1 id="home-title">Город<br> <span>для всех</span></h1>
        <p class="hero-description">Постройте город, в котором хочется жить. Распределите бюджет и учтите потребности каждого жителя.</p>
      </div>
    </section>
    <section class="mode-grid" aria-label="Режимы игры">
      <article class="panel mode-card mode-team">
        <div class="mode-heading"><span class="mode-icon icon-team" aria-hidden="true">●◐</span><h2>Войти в команду</h2></div>
        ${joinForm()}
      </article>
      <article class="panel mode-card mode-teacher">
        <div class="mode-heading"><span class="mode-icon icon-teacher" aria-hidden="true">✦</span><h2>Ведущему</h2></div>
        <p>Создайте урок, раздайте коды и запустите таймер.</p>
        <a class="button button-quiet" href="?host">${store(localStorage, roomStorage) ? 'Открыть панель' : 'Создать урок'}</a>
      </article>
      <article class="panel mode-card mode-board">
        <div class="mode-heading"><span class="mode-icon icon-board" aria-hidden="true">▤</span><h2>Мультиборд</h2></div>
        <p>Общий экран с событиями, таймером и итогами команд.</p>
        <a class="button button-quiet" href="?screen">Открыть экран</a>
      </article>
    </section>`;
}

function emptyRole() {
  if (role === 'team') return `<section class="panel access-card"><h1>Вход в команду</h1>${joinForm()}</section>`;
  if (role === 'board') return `<section class="panel access-card">
      <h1>Мультиборд</h1><p>Откройте ссылку на мультиборд в панели ведущего на устройстве, подключённом к общему экрану.</p>
      <a class="button button-primary" href="?host">Панель ведущего</a>
    </section>`;
  return '';
}

function captureInputs() {
  const fields = Array.from(app.querySelectorAll('form input:not([type=hidden]), form select'));
  const details = Array.from(app.querySelectorAll('details'));
  return {
    fields: fields.map(field => ({ name: field.name, value: field.value })),
    focus: fields.indexOf(document.activeElement),
    details: details.map(element => element.open),
  };
}

function restoreInputs(state, restoreFields) {
  if (!state) return;
  app.querySelectorAll('details').forEach((element, index) => { element.open = state.details[index] ?? false; });
  if (!restoreFields) return;
  app.querySelectorAll('form input:not([type=hidden]), form select').forEach((field, index) => {
    const prior = state.fields[index];
    if (prior?.name !== field.name) return;
    if (field instanceof HTMLSelectElement && !Array.from(field.options).some(option => option.value === prior.value)) return;
    field.value = prior.value;
    if (state.focus === index) field.focus({ preventScroll: true });
  });
  for (const form of app.querySelectorAll('[data-form="quota"]')) updateQuotaProgress(form);
}

function render({ preserve = false, restoreFields = preserve } = {}) {
  const previous = preserve ? captureInputs() : null;
  const ctx = { view, origin: baseUrl.href, classCode: session?.classCode, boardCode, formatClock, esc, busy, teamTab };
  document.body.dataset.mode = role;
  modeNav.innerHTML = role === 'home' ? '<a class="nav-host" href="?host">Ведущему</a>'
    : view && role === 'team' ? `<span class="nav-timer"><span aria-hidden="true">◷</span> <strong data-clock>${formatClock(45 * 60_000)}</strong></span>`
      : '<a class="nav-host" href="./">Главная</a>';
  if (role === 'home') app.innerHTML = renderHome();
  else if (session && !view && connectionLost) app.innerHTML = `<section class="panel access-card">
    <h1>Не удалось подключиться к уроку</h1>
    <p>Сайт повторяет подключение к игровому серверу. Можно попробовать снова.</p>
    <button class="button button-primary" type="button" data-action="retryConnection">Подключиться снова</button>
  </section>`;
  else if (session && !view) app.innerHTML = '<section class="panel access-card"><h1>Открываем урок…</h1><p>Подключаемся к общему экрану и командам.</p></section>';
  else if (role === 'teacher') app.innerHTML = renderTeacher(ctx);
  else if (role === 'board') app.innerHTML = view ? renderBoard(ctx) : emptyRole();
  else app.innerHTML = view ? renderTeam(ctx) : emptyRole();
  restoreInputs(previous, restoreFields);
  updateClocks();
}

function flash(message, kind = 'info', permanent = false) {
  clearTimeout(notificationTimeout);
  notification.textContent = message ?? '';
  notification.dataset.kind = kind;
  notification.hidden = !message;
  if (!permanent && message) notificationTimeout = setTimeout(() => { notification.hidden = true; }, 6500);
}

async function call(path, payload, token) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${API_ORIGIN}${path}`, {
      method: payload ? 'POST' : 'GET',
      headers: {
        ...(payload ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      cache: 'no-store',
      signal: controller.signal,
    });
    const json = await response.json();
    if (!response.ok) {
      if (typeof json?.error !== 'string') throw new Error('Неожиданный ответ игрового сервера.');
      throw Object.assign(new Error(json.error), { status: response.status, data: json });
    }
    return json;
  } finally {
    clearTimeout(timeout);
  }
}

function path(kind) {
  return `/api/lessons/${encodeURIComponent(session.classCode)}/${kind}`;
}

function updateView(fresh) {
  const { serverNow, ...state } = fresh;
  const signature = JSON.stringify(state);
  const changed = signature !== view?.signature;
  clockSync = { server: serverNow, local: performance.now() };
  view = { ...fresh, signature };
  return changed;
}

async function sync(initial = false) {
  if (!session || polling || busy || wheelAnimation || view?.phase.id === 'complete' || Date.now() < reconnectAt) return;
  polling = true;
  const currentSequence = requestSequence;
  try {
    const result = await call(path('view'), null, session.token);
    if (currentSequence !== requestSequence) return;
    connectionLost = false;
    reconnectAt = 0;
    boardCode = result.boardCode ?? boardCode;
    const changed = updateView(result.view);
    if (role !== 'teacher') store(sessionStorage, readerStorage, session);
    if (changed || initial) render({ preserve: !initial });
    if (notification.dataset.kind === 'offline') flash('');
  } catch (error) {
    if (currentSequence !== requestSequence) return;
    if ([403, 404].includes(error.status)) {
      if (role === 'teacher') store(localStorage, roomStorage, null);
      else store(sessionStorage, readerStorage, null);
      session = null;
      view = null;
      connectionLost = false;
      reconnectAt = 0;
      render();
      flash(error.message, 'error', true);
    } else {
      reconnectAt = Date.now() + 5000;
      if (!connectionLost) {
        connectionLost = true;
        if (view) flash('Связь прервалась. Восстанавливаем подключение к уроку…', 'offline', true);
        else render();
      }
    }
  } finally {
    polling = false;
  }
}

function requestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function setBusy(element, value) {
  busy = value;
  app.setAttribute('aria-busy', String(value));
  if (element) element.disabled = value;
}

async function act(action, trigger) {
  if (busy || !session) return;
  setBusy(trigger, true);
  requestSequence++;
  const payload = { ...action, requestId: requestId() };
  const isDraw = action.type === 'drawCards' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wheel = app.querySelector('.character-wheel');
  if (isDraw && wheel) {
    wheelAnimation = true;
    wheel.classList.add('character-wheel--spinning');
  }
  try {
    const result = await call(path('action'), payload, session.token);
    if (wheelAnimation) await new Promise(resolve => setTimeout(resolve, 620));
    updateView(result.view);
    if (result.code === 'INSUFFICIENT_FUNDS') teamTab = 'quotas';
    if (result.message) flash(result.message, result.code === 'INSUFFICIENT_FUNDS' ? 'info' : 'success');
    setBusy(trigger, false);
    render({ preserve: true, restoreFields: action.type === 'award' });
  } catch (error) {
    if (error.data?.view) {
      updateView(error.data.view);
      setBusy(trigger, false);
      render({ preserve: true });
    }
    flash(error.status ? error.message : 'Связь прервалась. Проверьте состояние урока перед повтором.', 'error', true);
  } finally {
    wheelAnimation = false;
    wheel?.classList.remove('character-wheel--spinning');
    setBusy(trigger, false);
    sync();
  }
}

app.addEventListener('submit', async event => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  if (busy) return;
  const formType = form.dataset.form;
  const data = new FormData(form);
  const submitter = event.submitter;
  if (formType === 'join') {
    const code = cleanCode(data.get('code')).replace(/[\s–—-]/g, '');
    if (!/^[A-Z2-9]{10}$/.test(code)) {
      flash('Введите полный код команды из 10 символов, который дал ведущий.', 'error');
      form.querySelector('input').focus();
      return;
    }
    location.search = new URLSearchParams({ class: code.slice(0, 5), team: code.slice(5) });
    return;
  }
  if (formType === 'create') {
    const teams = Array.from({ length: Number(data.get('teamCount')) }, (_, index) => ({
      name: data.get(`name${index + 1}`),
      playerCount: Number(data.get(`playerCount${index + 1}`)),
    }));
    setBusy(submitter, true);
    try {
      const result = await call('/api/lessons', { teams });
      session = { role: 'teacher', classCode: result.classCode, token: result.teacherCode };
      store(localStorage, roomStorage, session);
      boardCode = result.boardCode;
      updateView(result.view);
      setBusy(submitter, false);
      render();
      flash('Урок создан. Можно раздать коды командам.', 'success');
    } catch (error) {
      flash(error.status ? error.message : 'Не удалось подключиться к серверу.', 'error', true);
    } finally {
      setBusy(submitter, false);
    }
    return;
  }
  if (formType === 'award' || formType === 'contribute') {
    const { teamId, playerId, amount } = Object.fromEntries(data);
    act({ type: formType, teamId, playerId: playerId || undefined, amount: Number(amount) }, submitter);
  }
  if (formType === 'quota') {
    const allocations = Object.fromEntries(Array.from(data, ([id, value]) => [id, Number(value)]));
    act({ type: 'quota', taskId: form.dataset.quotaId, allocations }, submitter);
  }
});

app.addEventListener('input', event => {
  const form = event.target.closest('form[data-form="quota"]');
  if (form) updateQuotaProgress(form);
});

async function copyText(text) {
  if (navigator.clipboard) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* LAN browsers can fall back to selection. */ }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.className = 'copy-field';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) window.prompt('Скопируйте и передайте команде', text);
  return copied;
}

app.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-print')) {
    window.print();
    return;
  }
  if (button.dataset.copy) {
    if (await copyText(button.dataset.copy)) flash('Скопировано', 'success');
    return;
  }
  if (button.dataset.teamTab) {
    teamTab = button.dataset.teamTab;
    render({ preserve: false });
    return;
  }
  if (button.dataset.action === 'newLesson') {
    session = null;
    view = null;
    boardCode = '';
    store(localStorage, roomStorage, null);
    render();
    return;
  }
  if (button.dataset.action === 'retryConnection') {
    reconnectAt = 0;
    button.disabled = true;
    await sync();
    button.disabled = false;
    return;
  }
  if (button.dataset.action) {
    const { action: type, event: eventType, buildingId } = button.dataset;
    act({ type, event: eventType, buildingId }, button);
  }
});

document.querySelector('#open-game-rules')?.addEventListener('click', () => {
  rulesDialog.showModal();
  rulesDialog.querySelector('.rules-steps').scrollTop = 0;
});
rulesDialog?.addEventListener('click', event => {
  if (event.target === rulesDialog) rulesDialog.close();
});

if (inLink && session && role !== 'teacher') {
  store(sessionStorage, readerStorage, session);
  history.replaceState(null, '', role === 'team' ? '?play' : '?screen');
}
render();
sync(true);
setInterval(() => sync(), 1500);
setInterval(updateClocks, 250);
window.addEventListener('online', () => {
  reconnectAt = 0;
  sync();
});
