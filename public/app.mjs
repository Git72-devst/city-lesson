import { showIntro, closeIntro } from './intro.mjs';
import { storyPage, stories } from './epilogue.mjs';
import { renderTeacher, renderBoard } from './teacher.mjs';
import { renderTeam, updateQuotaProgress } from './team.mjs';
import { API_ORIGIN } from './runtime.mjs';

const app = document.querySelector('#app');
const modeNav = document.querySelector('#mode-navigation') ?? document.querySelector('#navigation');
const rulesDialog = document.querySelector('#game-rules');
const siteQrDialog = document.querySelector('#site-qr-dialog');
const lessonActionDialog = document.querySelector('#lesson-action-dialog');
const storyDialog = document.querySelector('#story-dialog');
const storyContent = document.querySelector('#story-page');
const notification = document.querySelector('#notification');
const params = new URLSearchParams(location.search);
const baseUrl = new URL('./', location.href);
const buildVersion = new URL(import.meta.url).searchParams.get('v');
const teacherLink = buildVersion ? `./index.html?host&v=${encodeURIComponent(buildVersion)}` : '?host';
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
let role = params.has('host') ? 'teacher' : params.has('board') || params.has('screen') ? 'board'
  : params.has('team') || params.has('play') ? 'team' : 'home';
const inLink = params.get('class') && (params.get('team') || params.get('board'));
let autoIntro = Boolean(inLink && role === 'team');
const cleanCode = value => (value ?? '').trim().toUpperCase();
const lessonCodePattern = /^[A-Z2-9]{5}$/;
const linkedLesson = role === 'home' ? cleanCode(params.get('class')) : '';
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
let nextSyncAt = 0;
let joinCode = lessonCodePattern.test(linkedLesson) ? linkedLesson : '';
let joinTeams = null;
let pendingLessonAction = null;

const lessonConfirmations = {
  restart: {
    title: 'Начать игру заново?',
    description: 'Баллы, постройки, карточки и события сбросятся. Команды останутся в уроке с тем же кодом. Чтобы запустить таймер, нажмите «Начать урок».',
    button: 'Начать заново',
  },
  finish: {
    title: 'Завершить игру?',
    description: 'Таймер остановится. Команды и мультиборд сразу увидят итоги.',
    button: 'Завершить игру',
  },
};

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
  const remaining = view?.phase.id === 'complete' ? 0
    : view?.startedAt != null ? view.startedAt + 45 * 60_000 - current : 45 * 60_000;
  for (const clock of document.querySelectorAll('[data-clock]')) {
    const text = formatClock(remaining);
    if (clock.textContent !== text) clock.textContent = text;
  }
}

function joinForm() {
  if (joinTeams) return `
    <div class="join-selection">
      <p>Урок <strong>${esc(joinCode)}</strong></p>
      <button class="button button-quiet" type="button" data-edit-lesson-code>Другой код</button>
    </div>
    <h3 class="sr-only" id="choose-team-title">Выберите команду</h3>
    <ul class="join-team-list" aria-labelledby="choose-team-title">${joinTeams.map(team => `
      <li><button class="button button-quiet" type="button" data-join-team="${esc(team.id)}">${esc(team.name)}</button></li>`).join('')}
    </ul>`;
  return `
    <form class="join-form" data-form="join">
      <label class="sr-only" for="join-code">Код урока</label>
      <div class="join-inputs">
        <input id="join-code" name="code" type="text" value="${esc(joinCode)}" placeholder="Код урока" autocomplete="off"
          autocapitalize="characters" spellcheck="false" maxlength="5" aria-describedby="join-hint" required>
        <button class="button button-primary" type="submit">Продолжить ${icon("arrow")}</button>
      </div>
      <small id="join-hint">Введите 5 символов с экрана ведущего.</small>
    </form>`;
}

const paths = {
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  qr: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h4v4M15 20v1M21 13v.5M11.5 12H12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  teams: '<path d="M5 22V3M5 4c6-4 9 4 15 0v10c-6 4-9-4-15 0"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4c5 1 5 7 0 8m2 2q4 1 4 7"/>',
  host: '<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
};

function icon(name) {
  return `<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}

function navigation() {
  if (role === 'home') return `
    <button type="button" class="nav-qr" data-open-site-qr aria-haspopup="dialog" aria-controls="site-qr-dialog">${icon('qr')} QR-код<span class="qr-extra"> сайта</span></button>
    <a class="nav-host" href="${teacherLink}">${icon('host')} Ведущему</a>`;
  const book = role === 'teacher' ? '<button type="button" data-chapter="inclusive" aria-haspopup="dialog">Книга концовок</button>' : '';
  const timer = view && role === 'team' ? `<span class="nav-timer">${icon('clock')} <strong data-clock>${formatClock(45 * 60_000)}</strong></span>` : '<a class="nav-host" href="./">Главная</a>';
  return `<button class="nav-intro" type="button" data-open-intro aria-label="Вступление">${icon('play')}<span>Вступление</span></button>${book}${timer}`;
}

function renderHome() {
  return `
    <section class="home-hero" aria-labelledby="home-title">
      <div class="hero-content">
        <p class="hero-label">Командная игра</p>
        <h1 id="home-title">Город мечты</h1>
        <p class="hero-copy">Постройте город, в котором найдётся место каждому</p>
        <button class="watch-intro" type="button" data-open-intro>${icon('play')} Смотреть вступление</button>
      </div>
      <section class="join-panel" aria-labelledby="join-title">
        <h2 id="join-title">${joinTeams ? 'Выберите команду' : 'Войти в игру'}</h2>
        ${joinForm()}
      </section>
      <ul class="game-facts" aria-label="Об игре">
        <li>${icon('clock')} 45 минут</li>
        <li>${icon('teams')} 1–4 команды</li>
        <li>${icon('users')} 1–6 игроков<span> в команде</span></li>
      </ul>
    </section>`;
}

function emptyRole() {
  if (role === 'team') return `<section class="panel access-card"><h1>${joinTeams ? "Выберите команду" : "Вход в урок"}</h1>${joinForm()}</section>`;
  if (role === 'board') return `<section class="panel access-card">
      <h1>Мультиборд</h1><p>Откройте ссылку на мультиборд в панели ведущего на устройстве, подключённом к общему экрану.</p>
      <a class="button button-primary" href="${teacherLink}">Панель ведущего</a>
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

function updateSetupTeams(form) {
  const teamCount = Number(form.elements.teamCount.value);
  for (const row of form.querySelectorAll('fieldset[data-setup-team]')) {
    const inactive = Number(row.dataset.setupTeam) > teamCount;
    row.hidden = inactive;
    row.disabled = inactive;
  }
}

function render({ preserve = false, restoreFields = preserve } = {}) {
  const previous = preserve ? captureInputs() : null;
  const ctx = { view, origin: baseUrl.href, classCode: session?.classCode, boardCode, formatClock, esc, busy, teamTab };
  document.body.dataset.mode = role;
  modeNav.innerHTML = navigation();
  if (storyDialog.open && storyDialog.dataset.team && !view?.teams.some(team => team.ending)) storyDialog.close();
  if (role === 'home') app.innerHTML = renderHome();
  else if (session && !view && connectionLost) app.innerHTML = `<section class="panel access-card">
    <h1>Не удалось подключиться к уроку</h1>
    <p>Сайт повторяет подключение к игровому серверу. Можно попробовать снова.</p>
    <div class="connection-actions">
      <button class="button button-primary" type="button" data-action="retryConnection">Подключиться снова</button>
      ${role === 'team' ? '<a class="button button-quiet" href="./">Ввести код урока</a>' : ''}
    </div>
  </section>`;
  else if (session && !view) app.innerHTML = '<section class="panel access-card"><h1>Открываем урок…</h1><p>Подключаемся к общему экрану и командам.</p></section>';
  else if (role === 'teacher') app.innerHTML = renderTeacher(ctx);
  else if (role === 'board') app.innerHTML = view ? renderBoard(ctx) : emptyRole();
  else app.innerHTML = view ? renderTeam(ctx) : emptyRole();
  restoreInputs(previous, restoreFields);
  const setupForm = app.querySelector('form[data-form="create"]');
  if (setupForm) updateSetupTeams(setupForm);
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
  const body = token ? { ...payload, token } : payload;
  try {
    const response = await fetch(`${API_ORIGIN}${path}`, {
      method: body ? 'POST' : 'GET',
      ...(body ? { headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) } : {}),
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
  const restarted = view?.startedAt != null && view.startedAt !== fresh.startedAt;
  if (restarted) teamTab = 'overview';
  clockSync = { server: serverNow, local: performance.now() };
  view = { ...fresh, signature };
  nextSyncAt = fresh.phase.id === 'complete' ? Date.now() + 5000 : 0;
  return { changed, restarted };
}

async function sync(initial = false) {
  if (!session || polling || busy || wheelAnimation || Date.now() < nextSyncAt) return;
  polling = true;
  const currentSequence = requestSequence;
  try {
    const result = await call(path('view'), null, session.token);
    if (currentSequence !== requestSequence) return;
    connectionLost = false;
    boardCode = result.boardCode ?? boardCode;
    const { changed, restarted } = updateView(result.view);
    if (role !== 'teacher') store(sessionStorage, readerStorage, session);
    if (changed || initial) render({ preserve: !initial && !restarted });
    if (autoIntro) {
      autoIntro = false;
      showIntro(true);
    }
    if (notification.dataset.kind === 'offline') flash('');
  } catch (error) {
    if (currentSequence !== requestSequence) return;
    if ([403, 404].includes(error.status)) {
      if (role === 'teacher') store(localStorage, roomStorage, null);
      else store(sessionStorage, readerStorage, null);
      autoIntro = false;
      session = null;
      view = null;
      connectionLost = false;
      nextSyncAt = 0;
      render();
      flash(error.message, 'error', true);
    } else {
      nextSyncAt = Date.now() + 5000;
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

async function findLesson(value, trigger) {
  if (busy) return;
  joinCode = cleanCode(value);
  if (!lessonCodePattern.test(joinCode)) {
    flash('Введите код урока из пяти букв или цифр.', 'error');
    app.querySelector('#join-code')?.focus();
    return;
  }
  setBusy(trigger, true);
  try {
    const result = await call(`/api/lessons/${joinCode}/teams`);
    joinTeams = result.teams;
    render();
    app.querySelector('[data-join-team]')?.focus();
    flash('');
  } catch (error) {
    flash(error.status ? error.message : 'Не удалось связаться с игровым сервером. Попробуйте ещё раз.', 'error', true);
  } finally {
    setBusy(trigger, false);
  }
}

async function chooseTeam(teamId, trigger) {
  if (busy || !joinTeams?.some(team => team.id === teamId)) return;
  setBusy(trigger, true);
  try {
    // Keep the user's team click as the media gesture, including on mobile.
    showIntro(true);
    const result = await call(`/api/lessons/${joinCode}/join`, { teamId });
    role = 'team';
    session = { role, classCode: joinCode, token: result.teamCode };
    store(sessionStorage, readerStorage, session);
    joinTeams = null;
    teamTab = 'overview';
    connectionLost = false;
    history.replaceState(null, '', '?play');
    updateView(result.view);
    setBusy(trigger, false);
    render();
    flash('');
  } catch (error) {
    closeIntro();
    flash(error.status ? error.message : 'Не удалось подключиться к команде. Попробуйте ещё раз.', 'error', true);
  } finally {
    setBusy(trigger, false);
  }
}

async function act(action, trigger) {
  if (busy || !session) return;
  setBusy(trigger, true);
  requestSequence++;
  const payload = { startedAt: view?.startedAt ?? null, ...action, requestId: requestId() };
  const isDraw = action.type === 'drawCards' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wheel = app.querySelector('.character-wheel');
  if (isDraw && wheel) {
    wheelAnimation = true;
    wheel.classList.add('character-wheel--spinning');
  }
  try {
    const result = await call(path('action'), payload, session.token);
    if (wheelAnimation) await new Promise(resolve => setTimeout(resolve, 620));
    const { restarted } = updateView(result.view);
    if (result.code === 'INSUFFICIENT_FUNDS') teamTab = 'quotas';
    if (result.message) flash(result.message, result.code === 'INSUFFICIENT_FUNDS' ? 'info' : 'success');
    setBusy(trigger, false);
    render({ preserve: !restarted, restoreFields: !restarted && action.type === 'award' });
    if (action.type === 'setPhase') app.querySelector('#teacher-phase-title')?.focus({ preventScroll: true });
  } catch (error) {
    if (error.data?.view) {
      const { restarted } = updateView(error.data.view);
      setBusy(trigger, false);
      render({ preserve: !restarted });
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
    await findLesson(data.get('code'), submitter);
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
      flash('Урок создан. Покажите общий код командам.', 'success');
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

app.addEventListener('change', event => {
  const select = event.target.closest('select[name="teamCount"]');
  if (select?.form?.dataset.form === 'create') updateSetupTeams(select.form);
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

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-open-site-qr')) siteQrDialog.showModal();
  if (button.hasAttribute('data-open-intro')) showIntro();
  const id = button.dataset.storyTeam;
  const team = id ? (view?.team?.id === id ? view.team : view?.teams.find(item => item.id === id)) : null;
  const chapter = team?.ending?.id ?? button.dataset.chapter;
  if (!Object.hasOwn(stories, chapter)) return;
  storyDialog.dataset.team = id ?? '';
  storyContent.innerHTML = storyPage(chapter, team, esc);
  if (!storyDialog.open) storyDialog.showModal();
  storyContent.scrollTop = 0;
  storyDialog.querySelector('.rules-dialog-close').focus({ preventScroll: true });
});

app.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.joinTeam) {
    await chooseTeam(button.dataset.joinTeam, button);
    return;
  }
  if (button.hasAttribute('data-edit-lesson-code')) {
    if (busy) return;
    joinCode = '';
    joinTeams = null;
    const current = new URL(location.href);
    current.searchParams.delete('class');
    history.replaceState(null, '', current);
    render();
    app.querySelector('#join-code')?.focus();
    return;
  }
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
    nextSyncAt = 0;
    button.disabled = true;
    await sync();
    button.disabled = false;
    return;
  }
  if (button.dataset.action === 'setPhase') {
    if (role === 'teacher') await act({ type: 'setPhase', phaseId: button.dataset.phaseId }, button);
    return;
  }
  if (button.dataset.action) {
    const { action: type, event: eventType, buildingId } = button.dataset;
    if (type === 'finish' || type === 'restart') {
      if (busy || role !== 'teacher' || view?.startedAt == null) return;
      const confirmation = lessonConfirmations[type];
      pendingLessonAction = { type, startedAt: view.startedAt, trigger: button };
      lessonActionDialog.querySelector('h2').textContent = confirmation.title;
      lessonActionDialog.querySelector('.lesson-action-description').textContent = confirmation.description;
      lessonActionDialog.querySelector('[value="confirm"]').textContent = confirmation.button;
      lessonActionDialog.showModal();
      return;
    }
    act({ type, event: eventType, buildingId }, button);
  }
});

document.querySelector('#open-game-rules')?.addEventListener('click', () => {
  rulesDialog.showModal();
  rulesDialog.querySelector('.rules-steps').scrollTop = 0;
});
lessonActionDialog?.addEventListener('submit', event => {
  if (event.submitter?.value !== 'confirm' || !pendingLessonAction) return;
  event.preventDefault();
  const { type, startedAt, trigger } = pendingLessonAction;
  pendingLessonAction = null;
  lessonActionDialog.close();
  act({ type, startedAt }, trigger);
});

for (const dialog of [rulesDialog, siteQrDialog, lessonActionDialog, storyDialog]) {
  dialog?.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

if (inLink && session && role !== 'teacher') {
  store(sessionStorage, readerStorage, session);
  history.replaceState(null, '', role === 'team' ? '?play' : '?screen');
}
render();
sync(true);
if (joinCode) findLesson(joinCode, app.querySelector('.join-form button[type="submit"]'));
setInterval(() => sync(), 1500);
setInterval(updateClocks, 250);
window.addEventListener('online', () => {
  nextSyncAt = 0;
  sync();
});
