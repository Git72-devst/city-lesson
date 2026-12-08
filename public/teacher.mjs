import { PHASES, REFLECTION, REFLECTION_SUMMARY } from './game.mjs';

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
  entry: 'Разделите класс на команды, раздайте коды и попросите открыть игру. У каждой команды свой город и свои жители.',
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
  const remaining = view.startedAt ? Math.max(0, view.startedAt + clockDuration - view.serverNow) : clockDuration;
  return `<strong class="lesson-clock" data-clock>${formatClock(remaining)}</strong>`;
}

function mark(team) {
  const index = Number(team.id.slice(1)) - 1;
  return `<span class="team-mark tone-${index}" aria-hidden="true">${tokens[index]}</span>`;
}

function renderSetup({ busy }) {
  const disabled = busy ? 'disabled' : '';
  return `
    <section class="panel teacher-setup" aria-labelledby="setup-title">
      <header class="section-heading">
        <p class="eyebrow">Ведущий</p>
        <h1 id="setup-title">Подготовьте урок</h1>
        <p>Введите названия команд и укажите число участников. Сайт сразу выдаст ссылки и коды для входа.</p>
      </header>
      <form data-form="create" class="teacher-setup-form">
        <label class="form-field setup-team-count">Количество команд
          <select name="teamCount"><option value="3">3 команды</option><option value="4" selected>4 команды</option></select>
        </label>
        <div class="setup-teams">
          ${names.map((name, index) => `
            <div class="setup-team-row"${index === 3 ? ' data-fourth-team' : ''}>
              ${mark({ id: `t${index + 1}` })}
              <label class="form-field">Название команды ${index + 1}
                <input name="name${index + 1}" value="${name}" maxlength="32"${index === 3 ? '' : ' required'} autocomplete="off">
              </label>
              <label class="form-field">Участники
                <select name="playerCount${index + 1}" aria-label="Участники команды ${index + 1}"><option value="5">5</option><option value="6" selected>6</option><option value="7">7</option></select>
              </label>
            </div>`).join('')}
        </div>
        <button class="button button-primary" type="submit" ${disabled}>Создать урок</button>
      </form>
    </section>`;
}

function phaseTrack(phase) {
  return `<ol class="lesson-phases" aria-label="Этапы урока">${PHASES.map(item => `
    <li${phase.id === item.id ? ' aria-current="step"' : ''}>
      <span>${item.title}</span><small>${item.from}–${item.to} мин</small>
    </li>`).join('')}</ol>`;
}

function lessonGuide() {
  return `
    <details class="panel teacher-guide">
      <summary>Памятка ведущего</summary>
      <p>Подготовьте по одному устройству для каждой команды и откройте мультиборд на общем экране.</p>
      <ol>${PHASES.filter(phase => lessonPlan[phase.id]).map(phase => `
        <li><strong>${phase.from}–${phase.to} мин · ${phase.title}</strong><p>${lessonPlan[phase.id]}</p></li>`).join('')}</ol>
      <ol>${REFLECTION.map(question => `<li>${question}</li>`).join('')}</ol>
      <blockquote>${REFLECTION_SUMMARY}</blockquote>
      <button type="button" class="button button-quiet" data-print>Распечатать памятку</button>
    </details>`;
}

function renderInvites({ view, classCode, origin, boardCode, esc }) {
  const board = new URL('./', origin);
  board.search = new URLSearchParams({ class: classCode, board: boardCode }).toString();
  return `
    <section class="panel teacher-invites" aria-labelledby="invites-heading">
      <header class="section-heading split-heading">
        <div><h2 id="invites-heading">Приглашения</h2><p>Передайте ссылку или код для входа на одном устройстве от команды.</p></div>
        <a class="button button-quiet" href="${esc(board.href)}" target="_blank" rel="noopener">Открыть мультиборд</a>
      </header>
      <div class="class-code"><span>Код урока</span> <strong>${esc(classCode)}</strong><button type="button" class="button button-quiet" data-copy="${esc(classCode)}">Копировать</button></div>
      <div class="invite-list">
        ${view.teams.map(team => {
          const link = new URL('./', origin);
          link.search = new URLSearchParams({ class: classCode, team: team.code }).toString();
          const fullCode = `${classCode}-${team.code}`;
          return `<div class="invite-row">
            <div class="invite-team-name">${mark(team)}<strong>${esc(team.name)}</strong></div>
            <code>${esc(fullCode)}</code>
            <div class="invite-actions">
              <button type="button" class="button button-quiet" data-copy="${esc(fullCode)}" aria-label="Копировать код команды ${esc(team.name)}">Копировать код</button>
              <button type="button" class="button button-quiet" data-copy="${esc(link.href)}" aria-label="Копировать ссылку команды ${esc(team.name)}">Копировать ссылку</button>
            </div>
          </div>`;
        }).join('')}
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
    : 'Стартовые баллы можно выдать с 8-й до 30-й минуты.';
  return `
    <div class="teacher-control-grid">
      <section class="panel teacher-taxes" aria-labelledby="taxes-heading">
        <header class="section-heading"><h2 id="taxes-heading">Доход и налог</h2><p>С каждого начисления 10% автоматически переходит в казну команды.</p></header>
        <button type="button" class="button button-primary" data-action="startIncome" ${cannot(canAward && !view.startIncomeGranted)}>${view.startIncomeGranted ? 'Стартовые баллы начислены' : 'Начислить всем по 20'}</button>
        <p class="field-note">${incomeNote}</p>
        <h3>Баллы за активность</h3>
        ${canAward ? awardForms(ctx) : '<p class="field-note">Доступно с 8-й по 30-ю минуту.</p>'}
      </section>
      <section class="panel teacher-events" aria-labelledby="events-heading">
        <header class="section-heading"><h2 id="events-heading">События</h2><p>Во время строительства можно запустить до двух событий.</p></header>
        <div class="event-controls">
          <div class="event-option"><div><strong>💡 Грант</strong><p>+10 баллов в казну каждой команды.</p></div><button type="button" class="button button-quiet" data-action="event" data-event="grant" ${cannot(canEvent && !hasEvent('grant'))}>${hasEvent('grant') ? 'Запущено' : 'Запустить'}</button></div>
          <div class="event-option"><div><strong>🚧 Пробки</strong><p>−2 к транспорту в городах без остановки.</p></div><button type="button" class="button button-quiet" data-action="event" data-event="traffic" ${cannot(canEvent && !hasEvent('traffic'))}>${hasEvent('traffic') ? 'Запущено' : 'Запустить'}</button></div>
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
      ${team.ending ? `<div class="standing-ending"><span aria-hidden="true">${esc(team.ending.emoji)}</span><div><strong>${esc(team.ending.title)}</strong><p>${esc(team.ending.description)}</p></div></div>` : ''}
    </article>`).join('')}</div>`;
}

export function renderTeacher(ctx) {
  const { view, busy, esc } = ctx;
  if (!view) return `<div class="teacher-page teacher-page-setup">${renderSetup(ctx)}${lessonGuide()}</div>`;
  let lessonAction = '';
  if (!view.startedAt) lessonAction = `<button type="button" class="button button-primary" data-action="start" ${busy ? 'disabled' : ''}>Начать урок</button>`;
  if (view.phase.id === 'complete') lessonAction = '<button type="button" class="button button-primary" data-action="newLesson">Подготовить новый урок</button>';
  return `
    <div class="teacher-page">
      <section class="panel teacher-overview">
        <div class="overview-heading">
          <div><p class="eyebrow">Ведущий · Урок</p><h1>${esc(view.phase.title)}</h1><p>${lessonPlan[view.phase.id] || (view.startedAt ? 'Результаты урока доступны на мультиборде.' : 'Откройте мультиборд и запустите таймер, когда будете готовы начать урок.')}</p></div>
          <div class="overview-timer"><span>До конца урока</span>${clock(ctx)}${lessonAction}</div>
        </div>
        ${phaseTrack(view.phase)}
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
      <section class="panel board-overview">
        <div class="overview-heading">
          <div><p class="eyebrow">Мультиборд · Урок ${esc(classCode)}</p><h1>${isReflection ? 'Обсудим итоги' : hasEndings ? 'Итоги строительства' : 'Город для всех'}</h1><p>${esc(view.phase.title)}</p></div>
          <div class="overview-timer"><span>До конца урока</span>${clock(ctx)}</div>
        </div>
        ${phaseTrack(view.phase)}
      </section>
      ${event && !hasEndings ? `<section class="panel board-event" aria-label="Последнее событие"><span aria-hidden="true">${event.type === 'grant' ? '💡' : '🚧'}</span><div><h2>${esc(event.title)}</h2><p>${esc(event.message)}</p></div></section>` : ''}
      <section class="board-results" aria-labelledby="board-results"><h2 id="board-results">${hasEndings ? 'Концовки команд' : 'Рейтинг команд'}</h2>${standings(ctx, true)}</section>
      ${isReflection ? `<section class="panel board-reflection"><h2>Вопросы для обсуждения</h2><ol>${REFLECTION.map(question => `<li>${question}</li>`).join('')}</ol></section>` : ''}
    </div>`;
}
