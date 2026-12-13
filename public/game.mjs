export const MAX_TEAMS = 4;
export const MAX_PLAYERS_PER_TEAM = 6;
const LEGACY_MAX_PLAYERS_PER_TEAM = 7;

export const BUILDINGS = [
  { id: 'school', name: 'Школа', emoji: '🏫', price: 25, mandatory: true, description: 'Учёба и занятия для детей.', effects: { fairness: 1, care: 1, responsibility: 2 } },
  { id: 'hospital', name: 'Больница', emoji: '🏥', price: 25, mandatory: true, description: 'Медицинская помощь жителям.', effects: { fairness: 1, care: 2, responsibility: 2 } },
  { id: 'ramps', name: 'Пандусы', emoji: '♿', price: 10, description: 'Доступные входы в здания и общественные места.', effects: { fairness: 2, care: 1, responsibility: 0 } },
  { id: 'park', name: 'Парк', emoji: '🌳', price: 15, description: 'Прогулки, отдых и площадка для детей.', effects: { fairness: 0, care: 2, responsibility: 0 } },
  { id: 'stop', name: 'Остановка', emoji: '🚌', price: 5, description: 'Автобусный маршрут и защита от события «Пробки».', effects: { fairness: 0, care: 0, responsibility: 1 } },
  { id: 'clinic', name: 'Поликлиника', emoji: '🩺', price: 20, description: 'Профилактика и регулярные приёмы врача.', effects: { fairness: 0, care: 2, responsibility: 0 } },
  { id: 'library', name: 'Библиотека', emoji: '📚', price: 10, description: 'Книги, учёба и встречи жителей.', effects: { fairness: 1, care: 1, responsibility: 0 } },
  { id: 'sports', name: 'Спортплощадка', emoji: '🏟️', price: 15, description: 'Открытая площадка для тренировок.', effects: { fairness: 0, care: 1, responsibility: 0 } },
  { id: 'theatre', name: 'Театр', emoji: '🎭', price: 15, description: 'Сцена для спектаклей и городских праздников.', effects: { fairness: 0, care: 1, responsibility: 0 } },
  { id: 'market', name: 'Рынок', emoji: '🏪', price: 20, description: 'Места для торговли и работы.', effects: { fairness: 0, care: 0, responsibility: 2 } },
  { id: 'recycling', name: 'Пункт сортировки', emoji: '♻️', price: 10, description: 'Раздельный сбор отходов и чистые улицы.', effects: { fairness: 0, care: 0, responsibility: 2 } },
  { id: 'volunteers', name: 'Центр помощи', emoji: '🤝', price: 10, description: 'Помощь соседям и встречи волонтёров.', effects: { fairness: 0, care: 2, responsibility: 0 } },
];

export const CARDS = [
  { id: 'teacher', name: 'Учитель', emoji: '👩‍🏫', needs: ['school', 'library'], opportunity: 'Провести открытый урок.', right: 'На образование.', duty: 'Бережно относиться к школьному имуществу.' },
  { id: 'wheelchair', name: 'Житель на коляске', emoji: '♿', needs: ['ramps', 'stop'], opportunity: 'Подсказать, где сделать доступные маршруты.', right: 'На равный доступ к городским услугам.', duty: 'Соблюдать общие правила пользования транспортом.' },
  { id: 'mother', name: 'Молодая мама', emoji: '👶', needs: ['park', 'clinic'], opportunity: 'Организовать встречу семей в парке.', right: 'На охрану здоровья и помощь семье.', duty: 'Заботиться о ребёнке.' },
  { id: 'senior', name: 'Пенсионерка', emoji: '👵', needs: ['clinic', 'park'], opportunity: 'Поделиться с детьми историей своего района.', right: 'На социальную поддержку и медицинскую помощь.', duty: 'Уважать права других жителей.' },
  { id: 'entrepreneur', name: 'Предприниматель', emoji: '🧑‍💼', needs: ['market', 'stop'], opportunity: 'Открыть мастерскую и дать соседям работу.', right: 'На предпринимательскую деятельность.', duty: 'Платить налоги и соблюдать правила торговли.' },
  { id: 'student', name: 'Школьник', emoji: '🧑‍🎓', needs: ['school', 'sports'], opportunity: 'Собрать команду для дворовых соревнований.', right: 'На образование и отдых.', duty: 'Учиться и уважать одноклассников.' },
  { id: 'doctor', name: 'Врач', emoji: '🧑‍⚕️', needs: ['hospital', 'clinic'], opportunity: 'Обучить соседей первой помощи.', right: 'На безопасные условия труда.', duty: 'Соблюдать правила оказания медицинской помощи.' },
  { id: 'volunteer', name: 'Волонтёр', emoji: '🙋', needs: ['volunteers', 'recycling'], opportunity: 'Провести субботник и помочь одиноким соседям.', right: 'На участие в жизни города.', duty: 'Беречь окружающую среду.' },
  { id: 'artist', name: 'Артистка', emoji: '🎨', needs: ['theatre', 'park'], opportunity: 'Организовать бесплатный спектакль.', right: 'На участие в культурной жизни.', duty: 'Бережно относиться к общим площадкам.' },
  { id: 'driver', name: 'Водитель', emoji: '🧑‍🔧', needs: ['stop', 'recycling'], opportunity: 'Помочь спланировать удобный автобусный маршрут.', right: 'На безопасные условия труда.', duty: 'Соблюдать правила дорожного движения.' },
];

export const QUOTAS = [
  {
    id: 'district', title: 'Бюджет нового района', budget: 100, bonus: 7,
    description: 'Оплатите обязательные заявки целиком. Каждой другой заявке выделите хотя бы половину с округлением вверх.',
    requests: [
      { id: 'school', name: 'Школа', emoji: '🏫', requested: 40, mandatory: true },
      { id: 'hospital', name: 'Больница', emoji: '🏥', requested: 30, mandatory: true },
      { id: 'park', name: 'Парк', emoji: '🌳', requested: 15 },
      { id: 'sports', name: 'Спорт', emoji: '🏟️', requested: 10 },
      { id: 'theatre', name: 'Театр', emoji: '🎭', requested: 5 },
    ],
  },
  {
    id: 'access', title: 'Доступный район', budget: 90, bonus: 7,
    description: 'На все заявки денег не хватит. Оплатите обязательные полностью, остальным дайте хотя бы половину с округлением вверх.',
    requests: [
      { id: 'school', name: 'Школа', emoji: '🏫', requested: 35, mandatory: true },
      { id: 'hospital', name: 'Больница', emoji: '🏥', requested: 30, mandatory: true },
      { id: 'ramps', name: 'Пандусы', emoji: '♿', requested: 20 },
      { id: 'stop', name: 'Остановка', emoji: '🚌', requested: 15 },
      { id: 'library', name: 'Библиотека', emoji: '📚', requested: 10 },
    ],
  },
  {
    id: 'care', title: 'Забота о соседях', budget: 85, bonus: 7,
    description: 'Оплатите обязательные заявки полностью. Остальным нужно хотя бы по половине с округлением вверх.',
    requests: [
      { id: 'school', name: 'Школа', emoji: '🏫', requested: 35, mandatory: true },
      { id: 'hospital', name: 'Больница', emoji: '🏥', requested: 25, mandatory: true },
      { id: 'clinic', name: 'Поликлиника', emoji: '🩺', requested: 18 },
      { id: 'volunteers', name: 'Центр помощи', emoji: '🤝', requested: 16 },
      { id: 'park', name: 'Парк', emoji: '🌳', requested: 14 },
    ],
  },
];

export const PHASES = [
  { id: 'entry', title: 'Вход команд', from: 0, to: 3 },
  { id: 'draw', title: 'Правила и жребий', from: 3, to: 8 },
  { id: 'income', title: 'Стартовый доход и налог', from: 8, to: 12 },
  { id: 'build', title: 'Строительство', from: 12, to: 30 },
  { id: 'final', title: 'Итоги городов', from: 30, to: 36 },
  { id: 'reflection', title: 'Рефлексия', from: 36, to: 45 },
];

export const REFLECTION = [
  'Почему у вашей команды именно эта концовка?',
  'Какая карточка была самой сложной? Почему?',
  'Что бы вы изменили, чтобы получить «Город для всех»?',
  'Как налоги помогли или помешали вашему городу?',
];

export const REFLECTION_SUMMARY = 'Город мечты — это договор. Я плачу налоги, а город даёт мне права и защиту. Я соблюдаю обязанности, и город остаётся безопасным для всех. Город хорош, когда в нём учтён каждый: учитель, человек на коляске, пенсионер и предприниматель.';

export const ENDINGS = {
  inclusive: { id: 'inclusive', emoji: '🌟', title: 'Город для всех', description: 'Школа и больница работают, а жители получили доступ к нужным услугам. Ваши решения сбалансировали справедливость, заботу и ответственность.' },
  wealthy: { id: 'wealthy', emoji: '🏦', title: 'Богатый, но холодный', description: 'У города остались средства, а у жителей — неудовлетворённые потребности. Обсудите, какие вложения изменили бы их повседневную жизнь.' },
  neighbours: { id: 'neighbours', emoji: '💚', title: 'Город добрых соседей', description: 'Вы проявили заботу о жителях. Подумайте, как общие правила и планирование помогут сохранить этот результат.' },
  anthill: { id: 'anthill', emoji: '🐜', title: 'Город-муравейник', description: 'Город умеет организовать работу и соблюдать правила. Подумайте, кому ещё нужны отдых, помощь или поддержка.' },
  lost: { id: 'lost', emoji: '🧭', title: 'Город потерянных возможностей', description: 'Важные потребности жителей остались без внимания. Обсудите, что вы сделали бы первым, если бы начали заново.' },
  trial: { id: 'trial', emoji: '🧩', title: 'Город-испытание', description: 'Вы прошли все задачи «Квот» и распорядились почти всем бюджетом. Обсудите, что помогло вам выбирать в условиях нехватки средств.' },
};

const MINUTE = 60_000;
const buildingsById = new Map(BUILDINGS.map(building => [building.id, building]));
const cardsById = new Map(CARDS.map(card => [card.id, card]));
const mandatoryBuildings = BUILDINGS.filter(building => building.mandatory);
const lobby = { id: 'lobby', title: 'Подготовка', from: 0, to: 0 };
const complete = { id: 'complete', title: 'Урок завершён', from: 45, to: 45 };

export function money(units) {
  return units / 10;
}

function requireRule(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status, statusCode: status });
}

export function createGame({ teams }, { allowLegacyRoster = false } = {}) {
  requireRule(Array.isArray(teams) && teams.length >= 1 && teams.length <= MAX_TEAMS, `Добавьте от 1 до ${MAX_TEAMS} команд.`);
  const maxPlayers = allowLegacyRoster ? LEGACY_MAX_PLAYERS_PER_TEAM : MAX_PLAYERS_PER_TEAM;
  const names = new Set();
  const codes = new Set();
  const roster = teams.map(({ name, code, playerCount }, index) => {
    const teamName = typeof name === 'string' ? name.trim() : '';
    const teamCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    requireRule(teamName.length > 0 && teamName.length <= 32, 'Название команды должно занимать от 1 до 32 символов.');
    requireRule(!names.has(teamName.toLowerCase()), 'Названия команд должны отличаться.');
    requireRule(teamCode.length > 0 && !codes.has(teamCode), 'Каждой команде нужен свой код.');
    requireRule(Number.isInteger(playerCount) && playerCount >= 1 && playerCount <= maxPlayers, `В каждой команде может быть от 1 до ${maxPlayers} игроков.`);
    names.add(teamName.toLowerCase());
    codes.add(teamCode);
    const id = `t${index + 1}`;
    return {
      id, name: teamName, code: teamCode,
      players: Array.from({ length: playerCount }, (_, number) => ({ id: `${id}-p${number + 1}`, name: `Игрок ${number + 1}`, balance: 0 })),
      taxReserve: 0, commonFunds: 0, contributed: 0, cards: [], cardsAccepted: false,
      purchases: [], quotasPassed: 0, trafficPenalty: 0, blockedBuilding: null,
    };
  });
  return { startedAt: null, finishedAt: null, minimumPhaseId: null, startIncomeGranted: false, teams: roster, events: [] };
}

export function getPhase(game, now = Date.now()) {
  if (game.finishedAt != null) return complete;
  if (game.startedAt == null || now < game.startedAt) return lobby;
  const elapsed = (now - game.startedAt) / MINUTE;
  const automatic = PHASES.find(phase => elapsed >= phase.from && elapsed < phase.to);
  if (!automatic) return complete;
  const minimum = PHASES.find(phase => phase.id === game.minimumPhaseId);
  return minimum && minimum.from > automatic.from ? minimum : automatic;
}

function personalFunds(team) {
  return team.players.reduce((total, player) => total + player.balance, 0);
}

function scoreLimit(value) {
  return Math.min(10, Math.max(0, value));
}

export function evaluateTeam(team) {
  const built = new Set(team.purchases);
  const missingMandatory = mandatoryBuildings.filter(building => !built.has(building.id)).map(building => building.id);
  const requests = team.cards.flatMap(cardId => cardsById.get(cardId).needs);
  const needsMet = requests.filter(need => built.has(need)).length;
  const effects = { fairness: 0, care: 0, responsibility: 0 };
  for (const id of built) {
    const { effects: buildingEffects } = buildingsById.get(id);
    for (const key of Object.keys(effects)) effects[key] += buildingEffects[key];
  }

  const fairness = scoreLimit(effects.fairness + (requests.length ? Math.round(6 * needsMet / requests.length) : 0));
  const care = scoreLimit(effects.care);
  const responsibility = scoreLimit(effects.responsibility + team.quotasPassed + Number(team.contributed > 0) - team.trafficPenalty);
  const transport = Math.max(0, (built.has('stop') ? 5 : 2) - team.trafficPenalty);
  const balance = money(personalFunds(team) + team.taxReserve + team.commonFunds);
  let ending;
  if (!missingMandatory.length && fairness >= 7 && care >= 7 && responsibility >= 7) ending = ENDINGS.inclusive;
  else if (balance > 30 && fairness < 4) ending = ENDINGS.wealthy;
  else if (care >= 7 && responsibility < 4) ending = ENDINGS.neighbours;
  else if (responsibility >= 7 && care < 4) ending = ENDINGS.anthill;
  else if (fairness < 4 && care < 4 && responsibility < 4) ending = ENDINGS.lost;
  else if (team.quotasPassed === QUOTAS.length && balance < 5) ending = ENDINGS.trial;
  else if (care >= 5 && care >= responsibility) ending = ENDINGS.neighbours;
  else if (responsibility >= 5) ending = ENDINGS.anthill;
  else if (balance > 30 && missingMandatory.length) ending = ENDINGS.wealthy;
  else ending = ENDINGS.lost;

  return { scores: { fairness, care, responsibility }, ending, needsMet, needsTotal: requests.length, transport, missingMandatory };
}

function teamView(team, includePrivate, includeCode, showEnding) {
  const evaluation = evaluateTeam(team);
  const shared = {
    id: team.id, name: team.name, purchases: team.purchases, builtCount: team.purchases.length,
    ...evaluation, ending: showEnding ? evaluation.ending : null,
  };
  if (!includePrivate) return shared;
  const personalBalance = money(personalFunds(team));
  const commonBalance = money(team.taxReserve + team.commonFunds);
  return {
    ...shared, ...(includeCode ? { code: team.code } : {}), playerCount: team.players.length,
    players: team.players.map(player => ({ ...player, balance: money(player.balance) })),
    personalBalance, commonBalance, balance: money(personalFunds(team) + team.taxReserve + team.commonFunds),
    taxReserve: money(team.taxReserve), availableForOptional: money(team.commonFunds),
    cards: team.cards, cardsAccepted: team.cardsAccepted, quotasPassed: team.quotasPassed,
    blockedBuilding: team.blockedBuilding, trafficPenalty: team.trafficPenalty,
  };
}

export function publicView(game, role, now = Date.now()) {
  const phase = getPhase(game, now);
  const showEnding = phase.from >= 30;
  const finishedAt = phase.id === 'complete' ? game.finishedAt ?? game.startedAt + complete.from * MINUTE : null;
  const isTeacher = role.type === 'teacher';
  const ownTeam = role.type === 'team' ? game.teams.find(team => team.id === role.teamId) : null;
  return {
    role, startedAt: game.startedAt, finishedAt, serverNow: now, phase,
    teams: game.teams.map(team => teamView(team, isTeacher, isTeacher, showEnding)),
    team: ownTeam ? teamView(ownTeam, true, false, showEnding) : null,
    events: game.events, taxRate: 10, quotaTarget: QUOTAS.length, startIncomeGranted: game.startIncomeGranted,
  };
}

function availableFunds(team, building) {
  return team.commonFunds + (building.mandatory ? team.taxReserve : 0);
}

function refreshShortage(team) {
  if (!team.blockedBuilding) return;
  const building = buildingsById.get(team.blockedBuilding);
  if (team.purchases.includes(building.id) || availableFunds(team, building) >= building.price * 10) {
    team.blockedBuilding = null;
  }
}

function awardIncome(team, player, points) {
  // One point contributes one tenth of a point to the city's tax reserve.
  player.balance += 9 * points;
  team.taxReserve += points;
}

function withTeacher(game, action, phase, now) {
  if (action.type === 'start') {
    requireRule(game.startedAt == null, 'Таймер урока уже запущен.', 409);
    game.startedAt = now;
    return { message: '45-минутный таймер запущен.' };
  }

  if (action.type === 'setPhase') {
    requireRule(phase.id !== 'lobby', 'Сначала начните урок.', 409);
    requireRule(action.startedAt === game.startedAt, 'Состояние урока изменилось. Проверьте его и повторите действие.', 409);
    requireRule(phase.id !== 'complete', 'Урок уже завершён.', 409);
    const target = PHASES.find(phase => phase.id === action.phaseId);
    requireRule(target, 'Выберите этап урока из списка.');
    requireRule(target.from > phase.from, 'Выберите более поздний этап урока.', 409);
    game.minimumPhaseId = target.id;
    return { message: `Открыт этап «${target.title}».` };
  }

  if (action.type === 'finish') {
    requireRule(game.startedAt != null, 'Сначала начните урок.', 409);
    requireRule(phase.id !== 'complete', 'Урок уже завершён.', 409);
    game.finishedAt = now;
    return { message: 'Урок завершён. Итоги и вопросы для обсуждения доступны на мультиборде.' };
  }

  if (action.type === 'restart') {
    requireRule(game.startedAt != null, 'Сначала начните урок.', 409);
    const teams = game.teams.map(team => ({ name: team.name, code: team.code, playerCount: team.players.length }));
    Object.assign(game, createGame({ teams }, { allowLegacyRoster: true }));
    return { message: 'Игра сброшена. Код урока сохранён. Запустите таймер, когда все будут готовы.' };
  }

  if (action.type === 'startIncome') {
    requireRule(['income', 'build'].includes(phase.id), 'Стартовый доход можно выдать на этапе дохода или строительства.', 409);
    requireRule(!game.startIncomeGranted, 'Стартовый доход уже начислен.', 409);
    for (const team of game.teams) {
      for (const player of team.players) awardIncome(team, player, 20);
      refreshShortage(team);
    }
    game.startIncomeGranted = true;
    return { message: 'Каждому игроку начислены 20 баллов. 10% перечислены в казну.' };
  }

  if (action.type === 'award') {
    requireRule(['income', 'build'].includes(phase.id), 'Баллы можно начислять на этапе дохода или строительства.', 409);
    requireRule(Number.isInteger(action.amount) && action.amount >= 1 && action.amount <= 100, 'Введите целое число баллов от 1 до 100.');
    const teams = action.teamId ? game.teams.filter(team => team.id === action.teamId) : game.teams;
    requireRule(teams.length > 0, 'Команда не найдена.', 404);
    const recipients = teams.flatMap(team => team.players.filter(player => !action.playerId || action.playerId === player.id).map(player => ({ team, player })));
    requireRule(recipients.length > 0, 'Игрок не найден.', 404);
    for (const { team, player } of recipients) awardIncome(team, player, action.amount);
    for (const team of teams) refreshShortage(team);
    return { message: `Начислено по ${action.amount} б. выбранным игрокам. Налог учтён.` };
  }

  if (action.type === 'event') {
    requireRule(phase.id === 'build', 'События доступны во время строительства.', 409);
    requireRule(['grant', 'traffic'].includes(action.event), 'Такого события нет.');
    requireRule(!game.events.some(event => event.type === action.event), 'Это событие уже прошло.', 409);
    const grant = action.event === 'grant';
    for (const team of game.teams) {
      if (grant) team.commonFunds += 100;
      if (!grant && !team.purchases.includes('stop')) team.trafficPenalty += 2;
      refreshShortage(team);
    }
    const title = grant ? 'Грант' : 'Пробки';
    const message = grant ? 'Каждый город получил 10 баллов в казну.' : 'Города без остановки потеряли 2 балла транспорта.';
    game.events.push({ id: `event-${game.events.length + 1}`, type: action.event, title, message, at: now });
    return { message };
  }

  requireRule(false, 'Это действие недоступно ведущему.', 403);
}

function parseContribution(amount) {
  requireRule(typeof amount === 'number' && Number.isFinite(amount), 'Укажите сумму взноса.');
  const units = Math.round(amount * 10);
  requireRule(Number.isSafeInteger(units) && units > 0 && Math.abs(amount - money(units)) < 0.000001, 'Введите сумму с точностью до десятых балла.');
  return units;
}

function buyBuilding(team, buildingId) {
  const building = buildingsById.get(buildingId);
  requireRule(building, 'Здание не найдено.', 404);
  requireRule(!team.purchases.includes(buildingId), 'Это здание уже есть на карте.', 409);
  const price = building.price * 10;
  const short = price - availableFunds(team, building);
  if (short > 0) {
    team.blockedBuilding = buildingId;
    return { message: `Не хватает ${money(short).toLocaleString('ru-RU')} б. Можно внести баллы или пройти «Квоты».`, code: 'INSUFFICIENT_FUNDS' };
  }
  const taxPayment = building.mandatory ? Math.min(team.taxReserve, price) : 0;
  team.taxReserve -= taxPayment;
  team.commonFunds -= price - taxPayment;
  team.purchases.push(buildingId);
  refreshShortage(team);
  return { message: `На карте появилось здание «${building.name}».` };
}

function finishQuota(team, action) {
  const quota = QUOTAS[team.quotasPassed];
  requireRule(quota, 'Вы уже прошли все задачи «Квот».', 409);
  const building = buildingsById.get(team.blockedBuilding);
  requireRule(building && availableFunds(team, building) < building.price * 10, '«Квоты» доступны, когда на покупку здания не хватает баллов.', 409);
  requireRule(!action.taskId || action.taskId === quota.id, 'Откройте текущую задачу «Квот».', 409);
  requireRule(action.allocations && typeof action.allocations === 'object' && !Array.isArray(action.allocations), 'Заполните суммы по всем заявкам.');
  let total = 0;
  for (const request of quota.requests) {
    const amount = action.allocations[request.id];
    const minimum = request.mandatory ? request.requested : Math.ceil(request.requested / 2);
    requireRule(Number.isInteger(amount) && amount >= minimum && amount <= request.requested,
      `Заявка «${request.name}»: ${request.mandatory ? `выделите ${request.requested}` : `выделите от ${minimum} до ${request.requested}`} б.`);
    total += amount;
  }
  requireRule(total <= quota.budget, `Распределено ${total} б. при бюджете ${quota.budget} б. Пересмотрите суммы.`);
  team.quotasPassed += 1;
  team.commonFunds += quota.bonus * 10;
  refreshShortage(team);
  return { message: `Заявки учтены. В казну добавлено ${quota.bonus} б.` };
}

function withTeam(game, role, action, phase) {
  const team = game.teams.find(entry => entry.id === role.teamId);
  requireRule(team, 'Команда не найдена.', 404);

  if (action.type === 'drawCards' || action.type === 'acceptCards') {
    requireRule(['draw', 'income', 'build'].includes(phase.id), 'Жребий доступен с этапа «Правила и жребий» до окончания строительства.', 409);
    if (action.type === 'acceptCards') {
      requireRule(team.cards.length, 'Сначала вытяните карточки.', 409);
      team.cardsAccepted = true;
      return { message: 'Карточки приняты. Учитывайте потребности жителей при покупках.' };
    }
    requireRule(!team.cards.length, 'У команды уже есть карточки жителей.', 409);
    const draw = CARDS.map(card => card.id);
    const count = Math.max(1, team.players.length - 2);
    for (let index = 0; index < count; index += 1) {
      const pick = index + Math.floor(Math.random() * (draw.length - index));
      [draw[index], draw[pick]] = [draw[pick], draw[index]];
    }
    team.cards = draw.slice(0, count);
    return { message: 'Карточки выпали. Прочитайте их и примите жителей.' };
  }

  if (action.type === 'contribute') {
    requireRule(['income', 'build'].includes(phase.id), 'Взносы можно делать на этапе дохода или строительства.', 409);
    const player = team.players.find(entry => entry.id === action.playerId);
    requireRule(player, 'Игрок не найден.', 404);
    const amount = parseContribution(action.amount);
    requireRule(player.balance >= amount, 'На личном счёте не хватает баллов.', 409);
    player.balance -= amount;
    team.commonFunds += amount;
    team.contributed += amount;
    refreshShortage(team);
    return { message: 'Добровольный взнос поступил в казну.' };
  }

  requireRule(['buy', 'quota'].includes(action.type), 'Это действие недоступно команде.', 403);
  requireRule(phase.id === 'build', 'Магазин и «Квоты» открыты на этапе строительства.', 409);
  if (action.type === 'buy') return buyBuilding(team, action.buildingId);
  return finishQuota(team, action);
}

export function applyAction(game, role, action, now = Date.now()) {
  requireRule(action && typeof action === 'object', 'Укажите действие.');
  const phase = getPhase(game, now);
  if (role.type === 'teacher') return withTeacher(game, action, phase, now);
  if (role.type === 'team') return withTeam(game, role, action, phase);
  requireRule(false, 'На мультиборде можно смотреть ход игры.', 403);
}
