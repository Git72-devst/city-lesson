import { MAX_PLAYERS_PER_TEAM, PHASES, REFLECTION, REFLECTION_SUMMARY } from './game.mjs';
import { renderEpilogue } from './epilogue.mjs';

const names = ['Огонь', 'Вода', 'Воздух', 'Земля'];
const tokens = ['✹', '◒', '✦', '◆'];
const measures = [
  ['fairness', 'Справедливость'],
  ['care', 'Забота'],
  ['responsibility', 'Ответственность'],
];
const clockDuration = 45 * 60 * 1000;
const pointsFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

const lessonPlan = {
  entry: 'Разделите класс на команды. Покажите общий код урока и попросите команды открыть игру и выбрать своё название.',
  draw: 'Команды крутят колесо и принимают выпавшие карточки. Напомните о потребностях всех жителей и о двух обязательных зданиях, школе и больнице.',
  income: 'Начислите по 20 баллов. Спросите, почему у жителя появилось 18 личных баллов и откуда взялись 2 балла в общей казне.',
  build: 'Напомните про добровольные взносы и «Квоты». Спросите, попадёт ли каждый житель в школу и где он сможет отдыхать. Запустите одно или два события с интервалом 5–7 минут.',
  final: 'Покажите результаты на мультиборде. Зачитайте концовку каждой команды и сравните три показателя.',
  reflection: 'Обсудите вопросы на мультиборде. Оставьте на этот этап все девять минут. Закончите финальной мыслью из памятки.',
};

function points(value) {
  return pointsFormat.format(value);
}

function clock(ctx) {
  const { view, formatClock } = ctx;
  let remaining = clockDuration;
  if (view.phase.id === 'complete') remaining = 0;
  else if (view.startedAt != null) remaining = Math.max(0, view.startedAt + clockDuration - view.serverNow);
  return `<strong class="lesson-clock" data-clock>${formatClock(remaining)}</strong>`;
}

function mark(team) {
  const index = Number(team.id.slice(1)) - 1;
  return `<span class="team-mark tone-${index}" aria-hidden="true">${tokens[index]}</span>`;
}

function renderSetup({ busy }) {
  const disabled = busy ? 'disabled' : '';
  const playerOptions = Array.from({ length: MAX_PLAYERS_PER_TEAM }, (_, index) => {
    const count = index + 1;
    return `<option value="${count}"${count === MAX_PLAYERS_PER_TEAM ? ' selected' : ''}>${count}</option>`;
  }).join('');
  return `
    <section class="panel teacher-setup" aria-labelledby="setup-title">
      <div class="setup-illustration" aria-hidden="true">
        <img src="./art/lantern.webp" alt="" width="132" height="176">
      </div>
      <div class="setup-main">
        <header class="section-heading">
          <p class="eyebrow">Городской совет</p>
          <h1 id="setup-title">Подготовьте урок</h1>
          <p>Выберите число команд и настройте состав. Участники войдут по общему коду урока и выберут свою команду.</p>
        </header>
        <form data-form="create" class="teacher-setup-form">
          <label class="form-field setup-team-count">Количество команд
            <select name="teamCount">
              <option value="1">1 команда</option>
              <option value="2">2 команды</option>
              <option value="3">3 команды</option>
              <option value="4" selected>4 команды</option>
            </select>
          </label>
          <div class="setup-teams">
            ${names.map((name, index) => {
              const number = index + 1;
              return `<fieldset class="setup-team-row" data-setup-team="${number}" aria-label="Команда ${number}">
                ${mark({ id: `t${number}` })}
                <label class="form-field">Название команды ${number}
                  <input name="name${number}" value="${name}" maxlength="32" required autocomplete="off">
                </label>
                <label class="form-field">Участники
                  <select name="playerCount${number}" aria-label="Участники команды ${number}">${playerOptions}</select>
                </label>
              </fieldset>`;
            }).join('')}
          </div>
          <button class="button button-primary" type="submit" ${disabled}>Создать урок</button>
        </form>
      </div>
    </section>`;
}

function phaseTrack(phase, { teacher = false, canChange = false } = {}) {
  return `<ol class="lesson-phases" aria-label="Этапы урока">${PHASES.map(item => {
    const content = `<span>${item.title}</span><small>${item.from}–${item.to} мин</small>`;
    const available = canChange && item.from > phase.from;
    const tile = teacher
      ? `<button type="button" class="phase-tile" data-action="setPhase" data-phase-id="${item.id}" aria-label="Перейти к этапу «${item.title}», ${item.from}–${item.to} мин"${available ? '' : ' disabled'}>${content}</button>`
      : `<div class="phase-tile">${content}</div>`;
    return `<li${phase.id === item.id ? ' aria-current="step"' : ''}>${tile}</li>`;
  }).join('')}</ol>`;
}

function lessonGuide() {
  return `
    <details class="panel teacher-guide">
      <summary>Памятка ведущего</summary>
      <p>Подготовьте по одному устройству для каждой команды и откройте мультиборд на общем экране. Покажите общий код урока. На главной странице команды введут этот код и выберут своё название.</p>
      <ol>${PHASES.filter(phase => lessonPlan[phase.id]).map(phase => `
        <li><strong>${phase.from}–${phase.to} мин · ${phase.title}</strong><p>${lessonPlan[phase.id]}</p></li>`).join('')}</ol>
      <ol>${REFLECTION.map(question => `<li>${question}</li>`).join('')}</ol>
      <blockquote>${REFLECTION_SUMMARY}</blockquote>
      <button type="button" class="button button-quiet" data-print>Распечатать памятку</button>
    </details>`;
}

function renderInvites({ classCode, origin, boardCode, esc }) {
  const lesson = new URL('./', origin);
  lesson.searchParams.set('class', classCode);
  const board = new URL('./', origin);
  board.search = new URLSearchParams({ class: classCode, board: boardCode }).toString();
  return `
    <section class="panel teacher-invites" aria-labelledby="invites-heading">
      <header class="section-heading split-heading">
        <div><h2 id="invites-heading">Приглашение команд</h2><p>Покажите код на общем экране. Каждая команда присоединяется с одного устройства.</p></div>
        <a class="button button-quiet" href="${esc(board.href)}" target="_blank" rel="noopener">Открыть мультиборд</a>
      </header>
      <div class="invite-links">
        <div class="class-code"><div><span>Код для всех команд</span><strong>${esc(classCode)}</strong></div><button type="button" class="button button-quiet" data-copy="${esc(classCode)}">Копировать код</button></div>
        <div class="invite-actions">
          <button type="button" class="button button-quiet" data-copy="${esc(lesson.href)}">Копировать ссылку на урок</button>
          <button type="button" class="button button-quiet" data-open-site-qr>Показать QR-код сайта</button>
        </div>
      </div>
    </section>`;
}

function awardForms({ view, esc, busy }) {
  const disabled = busy ? 'disabled' : '';
  return `<div class="award-list">${view.teams.map(team => `<details class="award-team">
    <summary>${mark(team)} <strong>${esc(team.name)}</strong><span class="award-wallet">Казна ${points(team.commonBalance)} · личные ${points(team.personalBalance)}</span></summary>
    <form data-form="award" class="award-form">
      <input type="hidden" name="teamId" value="${esc(team.id)}">
      <label class="form-field">Кому
        <select name="playerId"><option value="">Каждому жителю команды</option>
          ${team.players.map(player => `<option value="${esc(player.id)}">${esc(player.name)} · ${points(player.balance)}</option>`).join('')}
        </select>
      </label>
      <label class="form-field">Баллы <input type="number" name="amount" min="1" max="100" step="1" value="5" required></label>
      <button class="button button-primary" type="submit" ${disabled}>Начислить</button>
    </form>
  </details>`).join('')}</div>`;
}

function renderActions(ctx) {
  const { view, busy, esc } = ctx;
  const phase = view.phase.id;
  const canAward = ['income', 'build'].includes(phase);
  const canEvent = phase === 'build' && view.events.length < 2;
  const hasEvent = type => view.events.some(event => event.type === type);
  const cannot = condition => condition && !busy ? '' : 'disabled';
  const incomeNote = view.startIncomeGranted
    ? 'Стартовый доход каждого жителя · 18 личных баллов + 2 в казну.'
    : 'Стартовые баллы можно выдать на этапах «Стартовый доход и налог» и «Строительство».';
  return `
    <div class="teacher-control-grid">
      <section class="panel teacher-taxes" aria-labelledby="taxes-heading">
        <header class="section-heading tax-heading">
          <div><h2 id="taxes-heading">Доход и налог</h2><p>С каждого начисления 10% автоматически переходит в казну команды.</p></div>
          <img src="./art/coin.webp" alt="" width="58" height="58" loading="lazy">
        </header>
        <button type="button" class="button button-primary" data-action="startIncome" ${cannot(canAward && !view.startIncomeGranted)}>${view.startIncomeGranted ? 'Стартовые баллы начислены' : 'Начислить всем по 20'}</button>
        <p class="field-note">${incomeNote}</p>
        <h3>Баллы за активность</h3>
        ${canAward ? awardForms(ctx) : '<p class="field-note">Начисление доступно на этапах «Стартовый доход и налог» и «Строительство».</p>'}
      </section>
      <section class="panel teacher-events" aria-labelledby="events-heading">
        <header class="section-heading"><h2 id="events-heading">События</h2><p>Во время строительства можно запустить до двух событий.</p></header>
        <div class="event-controls">
          <div class="event-option"><div><strong>Грант</strong><p>+10 баллов в казну каждой команды.</p></div><button type="button" class="button button-quiet" data-action="event" data-event="grant" ${cannot(canEvent && !hasEvent('grant'))}>${hasEvent('grant') ? 'Запущено' : 'Запустить'}</button></div>
          <div class="event-option"><div><strong>Пробки</strong><p>−2 к транспорту в городах без остановки.</p></div><button type="button" class="button button-quiet" data-action="event" data-event="traffic" ${cannot(canEvent && !hasEvent('traffic'))}>${hasEvent('traffic') ? 'Запущено' : 'Запустить'}</button></div>
        </div>
        ${view.events.length ? `<ul class="event-history" aria-label="История событий">${[...view.events].reverse().map(event => `<li><strong>${esc(event.title)}</strong><p>${esc(event.message)}</p></li>`).join('')}</ul>` : ''}
      </section>
    </div>`;
}

function rankings(view) {
  const total = team => measures.reduce((sum, [key]) => sum + team.scores[key], 0);
  const sorted = view.teams.map(team => ({ team, score: total(team) })).sort((first, second) => second.score - first.score);
  return sorted.map(({ team, score }) => ({ team, rank: sorted.findIndex(item => item.score === score) + 1 }));
}

function standings({ view, esc }, board = false) {
  return `<div class="standings${board ? ' board-standings' : ''}">${rankings(view).map(({ team, rank }) => `
    <article class="standing-card">
      <div class="standing-title">
        ${mark(team)}
        <div><h3>${esc(team.name)}</h3><p>Место ${rank} · построено ${team.builtCount}</p></div>
      </div>
      <dl class="standing-metrics">${measures.map(([key, label]) => {
        const score = team.scores[key];
        return `<div class="standing-metric metric-${key}"><dt>${label}</dt><dd><strong>${score}</strong><span> / 10</span></dd><meter min="0" max="10" value="${score}" aria-label="${label}">${score} из 10</meter></div>`;
      }).join('')}</dl>
      ${team.ending ? renderEpilogue(team, esc, true) : ''}
    </article>`).join('')}</div>`;
}

export function renderTeacher(ctx) {
  const { view, busy, esc } = ctx;
  if (!view) return `<div class="teacher-page teacher-page-setup">${renderSetup(ctx)}${lessonGuide()}</div>`;
  const started = view.startedAt != null;
  const complete = view.phase.id === 'complete';
  const canChangePhase = started && !complete && !busy;
  const hasLaterPhase = PHASES.some(phase => phase.from > view.phase.from);
  const disabled = busy ? 'disabled' : '';
  let lessonAction = '';
  if (!started) lessonAction = `<button type="button" class="button button-primary" data-action="start" ${disabled}>Начать урок</button>`;
  if (complete) lessonAction = `<button type="button" class="button button-primary" data-action="newLesson" ${disabled}>Подготовить новый урок</button>`;
  return `
    <div class="teacher-page">
      <section class="panel teacher-overview" aria-labelledby="teacher-phase-title">
        <div class="overview-heading">
          <div class="overview-main"><p class="eyebrow">Панель ведущего</p><h1 id="teacher-phase-title" tabindex="-1">${esc(view.phase.title)}</h1><p>${lessonPlan[view.phase.id] || (started ? 'Результаты урока доступны на мультиборде.' : 'Откройте мультиборд и запустите таймер, когда будете готовы начать урок.')}</p></div>
          <div class="overview-timer"><span>До конца урока</span>${clock(ctx)}${lessonAction}</div>
        </div>
        ${phaseTrack(view.phase, { teacher: true, canChange: canChangePhase })}
        ${started && hasLaterPhase ? '<p class="lesson-phase-hint">Выберите этап, чтобы перейти к нему досрочно.</p>' : ''}
        ${started ? `<div class="lesson-controls">
          <button type="button" class="button button-quiet" data-action="restart" ${disabled}>Начать заново</button>
          ${complete ? '' : `<button type="button" class="button button-quiet" data-action="finish" ${disabled}>Завершить игру</button>`}
        </div>` : ''}
      </section>
      ${renderInvites(ctx)}
      ${renderActions(ctx)}
      <section class="panel teacher-standings"><header class="section-heading"><h2>Рейтинг команд</h2><p>Места по сумме трёх показателей.</p></header>${standings(ctx)}</section>
      ${lessonGuide()}
    </div>`;
}

export function renderBoard(ctx) {
  const { view, classCode, esc } = ctx;
  if (!view) return `<section class="panel board-empty"><h1>Мультиборд</h1><p>Откройте ссылку на мультиборд на экране ведущего.</p></section>`;
  const isReflection = ['reflection', 'complete'].includes(view.phase.id);
  const hasEndings = ['final', 'reflection', 'complete'].includes(view.phase.id);
  const event = view.events.at(-1);
  return `
    <div class="board-page">
      <section class="panel board-overview" aria-labelledby="board-title">
        <div class="overview-heading">
          <div class="overview-main"><p class="eyebrow">Общий экран</p><h1 id="board-title">${isReflection ? 'Обсудим итоги' : hasEndings ? 'Итоги строительства' : 'Город мечты'}</h1><p>${esc(view.phase.title)}</p></div>
          <div class="board-status">
            <div class="overview-code"><span>Код урока</span><strong>${esc(classCode)}</strong></div>
            <div class="overview-timer"><span>До конца урока</span>${clock(ctx)}</div>
          </div>
        </div>
        ${phaseTrack(view.phase)}
      </section>
      ${event && !hasEndings ? `<section class="panel board-event" aria-label="Последнее событие">${event.type === 'grant' ? '<img src="./art/coin.webp" alt="" width="56" height="56">' : '<span aria-hidden="true">🚧</span>'}<div><h2>${esc(event.title)}</h2><p>${esc(event.message)}</p></div></section>` : ''}
      <section class="board-results" aria-labelledby="board-results"><h2 id="board-results">${hasEndings ? 'Концовки команд' : 'Рейтинг команд'}</h2>${standings(ctx, true)}</section>
      ${isReflection ? `<section class="panel board-reflection"><h2>Вопросы для обсуждения</h2><ol>${REFLECTION.map(question => `<li>${question}</li>`).join('')}</ol></section>` : ''}
    </div>`;
}
