import { BUILDINGS, CARDS, QUOTAS, REFLECTION } from './game.mjs';
import { renderEpilogue } from './epilogue.mjs';

const POINTS = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

const METRICS = [
  ['fairness', 'Справедливость', 'teal'],
  ['care', 'Забота', 'green'],
  ['responsibility', 'Ответственность', 'rust'],
];

const TABS = [
  ['overview', 'Карта города', 'lantern'],
  ['shop', 'Магазин', 'buildings/market'],
  ['residents', 'Жители', 'residents/teacher'],
  ['quotas', 'Квоты', 'coin'],
];

const TONES = {
  school: 'rust', hospital: 'teal', ramps: 'gold', park: 'green',
  stop: 'teal', clinic: 'rust', library: 'gold', sports: 'teal',
  theatre: 'rust', market: 'gold', recycling: 'green', volunteers: 'green',
};

const PHASE_HINTS = {
  lobby: 'Ожидаем начала урока. Пока можно посмотреть карту и цены в магазине.',
  entry: 'Убедитесь, что вся команда на месте. Скоро состоится жеребьёвка.',
  draw: 'Проведите жеребьёвку и узнайте, что важно вашим жителям.',
  income: 'Проверьте личные баллы и поступление налога в командный кошелёк.',
  build: 'Постройте школу и больницу, затем учтите потребности жителей.',
  final: 'Строительство завершено. Посмотрите, каким получился ваш город.',
  reflection: 'Обсудите, какие решения определили судьбу вашего города.',
  complete: 'Урок завершён. Итоги вашего города сохранены на экране.',
};

const txt = (value) => POINTS.format(value);
const art = (path, className, height = 96) =>
  `<img class="team-art ${className}" src="./art/${path}.webp" width="96" height="${height}" alt="" decoding="async" loading="lazy">`;
const portrait = (id, className) => art(`residents/${encodeURIComponent(id)}`, className, 120);
const buildingArt = (id, className) => art(`buildings/${encodeURIComponent(id)}`, className);
const tabButton = (tab, text, variant = 'quiet') =>
  `<button type="button" class="button button-${variant}" data-team-tab="${tab}">${text}</button>`;

function getShortage(team) {
  const building = BUILDINGS.find(({ id }) => id === team.blockedBuilding);
  if (!building) return null;

  const funds = building.mandatory ? team.commonBalance : team.availableForOptional;
  const amount = Math.round((building.price - funds) * 10) / 10;
  return amount > 0 ? { building, amount } : null;
}

function renderMetrics(scores) {
  return `<ul class="metric-list">${METRICS.map(([key, label, tone]) => `
    <li class="metric" data-tone="${tone}">
      <div class="metric-label"><span>${label}</span><strong>${scores[key]}<small>/10</small></strong></div>
      <progress value="${scores[key]}" max="10" aria-label="${label}">${scores[key]}/10</progress>
    </li>`).join('')}</ul>`;
}

function renderMap({ team }, esc) {
  const mandatory = BUILDINGS.filter((building) => building.mandatory);
  const builtMandatory = mandatory.filter((building) => team.purchases.includes(building.id)).length;
  const residents = team.cardsAccepted ? CARDS.filter(({ id }) => team.cards.includes(id)) : [];
  return `<section class="panel city-panel team-section" aria-labelledby="city-map-title">
    <div class="section-header">
      <div><h2 id="city-map-title">Карта города</h2><p>Построено объектов · ${team.builtCount} из ${BUILDINGS.length}</p></div>
      <span class="status-chip ${builtMandatory === mandatory.length ? 'status-chip--done' : ''}">${builtMandatory}/${mandatory.length} обязательных</span>
    </div>
    <div class="city-map">
      <div class="city-map-terrain" aria-hidden="true"><span class="map-river"></span><span class="map-compass">✦</span></div>
      <ul class="city-grid" aria-label="Участки городской карты">
        ${BUILDINGS.map((building) => {
          const built = team.purchases.includes(building.id);
          return `<li class="city-lot${built ? ' city-lot--built' : ''}${building.mandatory ? ' city-lot--required' : ''}" data-building="${esc(building.id)}" data-tone="${TONES[building.id]}">
            <span class="city-lot-art" aria-hidden="true">${built ? buildingArt(building.id, 'city-lot-building') : '<i class="city-lot-marker"></i>'}</span>
            <span class="city-lot-label">${esc(building.name)}</span>
            <span class="city-lot-status">${built ? 'Построено' : 'Свободно'}</span>
          </li>`;
        }).join('')}
      </ul>
      ${residents.length ? `<div class="map-residents">
        <ul class="map-portraits" aria-label="Жители города">${residents.map(card => `<li>${portrait(card.id, 'map-portrait')}<span class="sr-only">${esc(card.name)}</span></li>`).join('')}</ul>
        ${tabButton('residents', 'Карточки жителей')}
      </div>` : ''}
    </div>
    <div class="city-legend">
      <span><i aria-hidden="true" class="legend-dot legend-dot--built"></i>Построено</span>
      <span><i aria-hidden="true" class="legend-dot"></i>Свободный участок</span>
      ${tabButton('shop', 'Открыть магазин')}
    </div>
  </section>`;
}

function renderWallet({ phase, team, startIncomeGranted }, esc, busy) {
  const canContribute = ['income', 'build'].includes(phase.id) && !team.ending;
  const hasFunds = team.players.some((player) => player.balance > 0);
  const wallets = team.players.map((player) => `<li><span>${esc(player.name)}</span><strong>${txt(player.balance)}</strong></li>`).join('');
  return `<section class="panel wallet-panel" aria-labelledby="wallet-title">
    <div class="section-header"><div class="wallet-heading">${art('coin', 'wallet-coin')}<h2 id="wallet-title">Кошелёк</h2></div><span class="status-chip">Налог 10%</span></div>
    <div class="wallet-grid">
      <div class="wallet-cell wallet-cell--common"><strong>${txt(team.commonBalance)}</strong><span>В казне</span></div>
      <div class="wallet-cell"><strong>${txt(team.personalBalance)}</strong><span>У жителей</span></div>
    </div>
    <p class="wallet-note">${startIncomeGranted ? 'С каждых 20 баллов дохода 18 остаются у жителя, 2 идут в казну.' : 'После начисления 10% дохода каждого жителя пополнят казну.'}</p>
    ${team.taxReserve > 0 ? `<p class="wallet-note">На школу и больницу отложено ${txt(team.taxReserve)} балл.</p>` : ''}
    <details class="wallet-details" data-keep-open="wallet" ${phase.id === 'income' ? 'open' : ''}>
      <summary>Личные балансы и взносы</summary>
      <ul class="wallet-players">${wallets}</ul>
      ${canContribute && hasFunds ? `<form class="wallet-form" data-form="contribute">
        <label>Житель<select name="playerId" required>${team.players.filter((player) => player.balance > 0).map((player) => `<option value="${esc(player.id)}">${esc(player.name)} (${txt(player.balance)})</option>`).join('')}</select></label>
        <label>Баллы<input name="amount" type="number" min="0.1" step="0.1" inputmode="decimal" required></label>
        <button type="submit" class="button button-primary" ${busy ? 'disabled' : ''}>Внести в казну</button>
      </form>` : ''}
    </details>
  </section>`;
}

function renderSidebar(view, esc, busy) {
  const recentEvents = view.events.slice(-3).reverse();
  return `<aside class="team-sidebar">
    ${renderWallet(view, esc, busy)}
    ${!view.team.ending ? `<section class="panel metrics-panel" aria-labelledby="metrics-title">
      <h2 id="metrics-title">Показатели города</h2>
      ${renderMetrics(view.team.scores)}
      ${view.team.needsTotal ? `<p class="metric-note">Потребности жителей · ${view.team.needsMet}/${view.team.needsTotal}</p>` : ''}
    </section>` : ''}
    ${recentEvents.length ? `<section class="panel events-panel" aria-label="События"><h2>События</h2><ul class="events-list">
      ${recentEvents.map((event) => `<li>${art(event.type === 'grant' ? 'coin' : 'buildings/stop', 'event-art')}<div><strong>${esc(event.title)}</strong><p>${esc(event.message)}</p></div></li>`).join('')}
    </ul>${view.team.trafficPenalty > 0 ? `<p class="metric-note">Пробки снизили показатель транспорта на ${view.team.trafficPenalty}.</p>` : ''}</section>` : ''}
  </aside>`;
}

function renderWheel(view, esc, busy) {
  const { team, phase } = view;
  const isOpen = ['draw', 'income', 'build'].includes(phase.id);
  const drew = team.cards.length > 0;
  return `<section class="panel wheel-panel team-section" aria-labelledby="wheel-title">
    <div class="character-wheel${busy && !drew ? ' character-wheel--spinning' : ''}" aria-hidden="true">
      <span class="wheel-segments">${CARDS.slice(0, 6).map(card => portrait(card.id, 'wheel-portrait')).join('')}</span>
      <span class="wheel-core">${art('lantern', 'wheel-lantern')}</span><span class="wheel-pointer"></span>
    </div>
    <div class="wheel-copy">
      <h2 id="wheel-title">${drew ? 'Ваши жители' : 'Колесо персонажей'}</h2>
      <p>${team.ending ? 'Жеребьёвка закрыта.' : drew ? `Выпало карточек · ${team.cards.length}. Примите жителей, чтобы узнать их потребности.` : isOpen ? 'Один случайный набор на команду. Каждый житель влияет на план города.' : 'Колесо откроется на этапе «Правила и жребий».'}</p>
      ${drew ? `<ul class="wheel-results">${team.cards.map((id) => {
        const card = CARDS.find((resident) => resident.id === id);
        return `<li>${portrait(card.id, 'wheel-result-portrait')} <span>${esc(card.name)}</span></li>`;
      }).join('')}</ul>` : ''}
      ${!team.ending ? `<button type="button" class="button button-primary" data-action="${drew ? 'acceptCards' : 'drawCards'}" ${!isOpen || busy ? 'disabled' : ''}>${drew ? 'Принять жителей' : 'Крутить колесо'}</button>` : ''}
    </div>
  </section>`;
}

function renderResidents(view, esc, busy) {
  const { team } = view;
  if (!team.cardsAccepted) return renderWheel(view, esc, busy);

  return `<section class="panel team-section residents-section" aria-labelledby="residents-title">
    <div class="section-header"><div><h2 id="residents-title">Жители города</h2><p>Проверьте, что уже предусмотрел ваш город.</p></div><span class="status-chip">Карточки · ${team.cards.length}</span></div>
    <div class="resident-grid">${team.cards.map((id) => {
      const card = CARDS.find((resident) => resident.id === id);
      return `<article class="resident-card">
        <div class="resident-title">${portrait(card.id, 'resident-portrait')}<div><h3>${esc(card.name)}</h3>
        <ul class="resident-needs" aria-label="Нужные объекты">${card.needs.map((need) => {
          const building = BUILDINGS.find((item) => item.id === need);
          const met = team.purchases.includes(need);
          return `<li class="need-chip${met ? ' need-chip--met' : ''}"><span aria-hidden="true">${met ? '✓' : '○'}</span> ${esc(building.name)} <span class="sr-only">${met ? 'готово' : 'требуется'}</span></li>`;
        }).join('')}</ul></div></div>
        <dl><dt>Право</dt><dd>${esc(card.right)}</dd><dt>Обязанность</dt><dd>${esc(card.duty)}</dd><dt>Возможность</dt><dd>${esc(card.opportunity)}</dd></dl>
      </article>`;
    }).join('')}</div>
  </section>`;
}

function renderShop(view, esc, busy) {
  const { team, phase } = view;
  const active = phase.id === 'build';
  const shortage = getShortage(team);
  const cards = team.cardsAccepted ? CARDS.filter((card) => team.cards.includes(card.id)) : [];
  return `<section class="panel team-section shop-section" aria-labelledby="shop-title">
    <div class="section-header">
      <div><h2 id="shop-title">Магазин зданий</h2><p>${active ? 'Покупки оплачиваются из казны. Налоги предназначены для школы и больницы.' : team.ending ? 'Покупки закрыты.' : 'Покупки откроются на этапе «Строительство».'}</p></div>
      <span class="status-chip">В казне · ${txt(team.commonBalance)}</span>
    </div>
    ${active && shortage ? `<div class="quota-callout" role="status"><div><strong>${esc(shortage.building.name)} · не хватает ${txt(shortage.amount)} балл.</strong><p>${team.quotasPassed < view.quotaTarget ? 'Пополните казну взносом или пройдите «Квоты».' : 'Пополните казну добровольным взносом.'}</p></div>${team.quotasPassed < view.quotaTarget ? tabButton('quotas', 'Открыть «Квоты»', 'primary') : ''}</div>` : ''}
    <ul class="shop-list">${BUILDINGS.map((building) => {
      const built = team.purchases.includes(building.id);
      const needs = cards.filter((card) => card.needs.includes(building.id));
      return `<li class="shop-row" data-tone="${TONES[building.id]}">
        <div class="shop-icon">${buildingArt(building.id, 'shop-figure')}</div>
        <div class="shop-building"><h3>${esc(building.name)}${building.mandatory ? ' <span class="status-chip status-chip--required">Обязательное</span>' : ''}</h3>
          <p>${needs.length ? `Нужно жителям · ${needs.map((card) => esc(card.name)).join(', ')}` : esc(building.description || 'Объект городской инфраструктуры')}</p>
        </div>
        <div class="shop-purchase"><strong class="shop-price">${art('coin', 'price-coin')}${txt(building.price)} <span>балл.</span></strong>
        ${built ? '<span class="status-chip status-chip--done">✓ Построено</span>' : `<button type="button" class="button button-quiet" data-action="buy" data-building-id="${esc(building.id)}" aria-label="Купить: ${esc(building.name)}" ${!active || busy ? 'disabled' : ''}>Купить</button>`}
        </div>
      </li>`;
    }).join('')}</ul>
  </section>`;
}

function renderQuotas(view, esc, busy) {
  const { team, phase, quotaTarget } = view;
  const shortage = getShortage(team);
  const finished = team.quotasPassed >= quotaTarget;
  const task = QUOTAS[team.quotasPassed];
  const available = phase.id === 'build' && shortage && !finished && task;
  return `<section class="panel team-section quotas-section" aria-labelledby="quotas-title">
    <div class="section-header"><div><h2 id="quotas-title">Квоты</h2><p>Распределите городской бюджет и получите 7 баллов за успешное решение.</p></div><span class="status-chip">${team.quotasPassed}/${quotaTarget} пройдено</span></div>
    ${available ? `<form class="quota-form" data-form="quota" data-quota-id="${esc(task.id)}" data-budget="${task.budget}">
      <h3>${esc(task.title)}</h3>
      <p>${esc(task.description)}</p>
      <div class="quota-budget">${art('coin', 'quota-coin')}<div><strong>${txt(task.budget)}</strong><span> баллов в бюджете</span></div><output data-quota-progress aria-live="polite">Распределено 0 из ${txt(task.budget)}</output></div>
      <p>Не превышайте общий бюджет и сумму каждой заявки.</p>
      <div class="quota-rows">${task.requests.map((row) => `<label class="quota-item">
        <span class="quota-label">${buildingArt(row.id, 'quota-building')}<span><strong>${esc(row.name)}</strong><small>Заявка · ${txt(row.requested)}${row.mandatory ? ' · обязательная' : ''}</small></span></span>
        <input type="number" name="${esc(row.id)}" min="0" max="${task.budget}" placeholder="0" inputmode="numeric" step="1" required aria-label="Выделить баллы: ${esc(row.name)}">
      </label>`).join('')}</div>
      <button type="submit" class="button button-primary" ${busy ? 'disabled' : ''}>Проверить распределение</button>
    </form>` : `<div class="quota-empty">
      ${art(finished ? 'lantern' : 'coin', 'quota-empty-art')}
      <h3>${finished ? 'Все задания пройдены' : 'Резерв для строительства'}</h3>
      <p>${finished ? 'Команда получила все бонусы мини-игры.' : team.ending ? 'Задания «Квот» закрыты.' : 'На этапе «Строительство» задание откроется, если на покупку здания не хватит баллов.'}</p>
      ${tabButton('shop', 'Открыть магазин')}
    </div>`}
  </section>`;
}

export function updateQuotaProgress(form) {
  const amounts = Array.from(form.querySelectorAll('input[type="number"]'), (input) => Number(input.value));
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const budget = Number(form.dataset.budget);
  const output = form.querySelector('[data-quota-progress]');
  output.textContent = `Распределено ${txt(total)} из ${txt(budget)}`;
  output.classList.toggle('is-over-budget', total > budget);
}

function renderEnding(view, esc) {
  const { team, phase } = view;
  return `<section class="panel team-section ending-panel" aria-label="Итоги города">
    ${renderEpilogue(team, esc)}
    <div class="ending-metrics"><h3>Показатели города</h3>${renderMetrics(team.scores)}</div>
    ${['reflection', 'complete'].includes(phase.id) ? `<div class="team-reflection"><h3>Обсудите в команде</h3><ol>${REFLECTION.map((question) => `<li>${esc(question)}</li>`).join('')}</ol></div>` : ''}
  </section>`;
}

function renderPlayerGuide() {
  return `<details class="panel player-guide" data-keep-open="player-guide">
    <summary>Памятка игрока</summary>
    <p><strong>Доход → налог 10% → магазин.</strong> Примите выпавшие карточки, помогите пополнить казну, постройте школу и больницу. Учитывайте потребности всех жителей. Если средств мало, пройдите «Квоты».</p>
    <button class="button button-quiet" type="button" data-print>Распечатать</button>
  </details>`;
}

export function renderTeam(ctx) {
  const { view, esc, busy } = ctx;
  const { phase, team } = view;
  const currentTab = TABS.some(([id]) => id === ctx.teamTab) ? ctx.teamTab : 'overview';
  const canDraw = ['draw', 'income', 'build'].includes(phase.id) && !team.cardsAccepted;
  const views = {
    overview: () => `${canDraw && !team.ending ? renderWheel(view, esc, busy) : ''}${renderMap(view, esc)}`,
    shop: () => renderShop(view, esc, busy),
    residents: () => renderResidents(view, esc, busy),
    quotas: () => renderQuotas(view, esc, busy),
  };

  return `<div class="team-screen">
    <header class="team-header">
      <div class="team-header-copy"><p class="eyebrow">Команда</p><h1>Город «${esc(team.name)}»</h1><p>${PHASE_HINTS[phase.id]}</p>
        ${canDraw && currentTab !== 'overview' && currentTab !== 'residents' ? tabButton('residents', 'К жеребьёвке', 'primary') : ''}</div>
    </header>
    <nav class="team-tabs" aria-label="Разделы команды">${TABS.map(([id, label, icon]) =>
      `<button type="button" data-team-tab="${id}" class="team-tab${currentTab === id ? ' is-active' : ''}" ${currentTab === id ? 'aria-current="page"' : ''}>${art(icon, 'tab-art')}<span>${label}</span></button>`).join('')}</nav>
    <div class="team-layout">
      <div class="team-main">
        ${team.ending ? renderEnding(view, esc) : ''}
        ${views[currentTab]()}
        ${renderPlayerGuide()}
      </div>
      ${renderSidebar(view, esc, busy)}
    </div>
  </div>`;
}
