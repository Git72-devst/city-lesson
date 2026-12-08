import { MAX_PLAYERS_PER_TEAM, MAX_TEAMS, applyAction, createGame, publicView } from './public/game.mjs';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const classPattern = /^[A-Z2-9]{5}$/;
const tokenPattern = /^[A-Z2-9]{5,32}$/;
const lessonMethods = { teams: ['GET'], join: ['POST'], view: ['GET', 'POST'], action: ['POST'] };

export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
};

function randomCode(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join('');
}

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { ...securityHeaders, 'Cache-Control': 'no-store' } });
}

async function readBody(request) {
  const input = await request.text();
  if (input.length > 16000) throw new Error('Большой запрос');
  const data = JSON.parse(input);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Неверный запрос');
  return data;
}

async function newLesson(request, storage) {
  const { teams } = await readBody(request);
  if (!Array.isArray(teams) || teams.length < 1 || teams.length > MAX_TEAMS) {
    return reply({ error: `Выберите от 1 до ${MAX_TEAMS} команд.` }, 400);
  }
  const reserved = new Set();
  const config = teams.map(team => {
    let code;
    do { code = randomCode(5); } while (reserved.has(code));
    reserved.add(code);
    return {
      code,
      name: typeof team?.name === 'string' ? team.name.trim() : '',
      playerCount: team?.playerCount,
    };
  });
  if (config.some(team => !team.name || team.name.length > 32)) {
    return reply({ error: 'У каждой команды должно быть название длиной до 32 символов.' }, 400);
  }
  if (config.some(({ playerCount }) => !Number.isInteger(playerCount) || playerCount < 1 || playerCount > MAX_PLAYERS_PER_TEAM)) {
    return reply({ error: `Укажите целое число игроков от 1 до ${MAX_PLAYERS_PER_TEAM} в каждой команде.` }, 400);
  }
  if (new Set(config.map(team => team.name.toLocaleLowerCase('ru'))).size !== config.length) {
    return reply({ error: 'У каждой команды должно быть своё название.' }, 400);
  }
  const room = {
    teacherCode: randomCode(28),
    boardCode: randomCode(20),
    game: createGame({ teams: config }),
    requests: [],
  };
  for (let attempt = 0; attempt < 8; attempt++) {
    const classCode = randomCode(5);
    if (await storage.create(classCode, room)) {
      const view = publicView(room.game, { type: 'teacher' });
      return reply({ classCode, teacherCode: room.teacherCode, boardCode: room.boardCode, view }, 201);
    }
  }
  return reply({ error: 'Не удалось создать код урока. Попробуйте ещё раз.' }, 503);
}

function requestToken(request, body) {
  const authorization = request.headers.get('Authorization');
  if (authorization !== null) {
    const token = authorization.match(/^Bearer ([A-Z2-9]{5,32})$/)?.[1];
    if (body && Object.hasOwn(body, 'token') && body.token !== token) return null;
    return token ?? null;
  }
  return typeof body?.token === 'string' && tokenPattern.test(body.token) ? body.token : null;
}

function getRole(room, token) {
  if (!token) return null;
  if (token === room.teacherCode) return { type: 'teacher' };
  if (token === room.boardCode) return { type: 'board' };
  const team = room.game.teams.find(team => team.code === token);
  return team ? { type: 'team', teamId: team.id } : null;
}

async function lesson(request, storage, code, type) {
  if (!classPattern.test(code)) return reply({ error: 'Проверьте код урока.' }, 404);
  if (!lessonMethods[type].includes(request.method)) return reply({ error: 'Действие недоступно.' }, 405);
  const body = request.method === 'POST' ? await readBody(request) : null;
  const token = requestToken(request, body);
  for (let attempt = 0; attempt < 12; attempt++) {
    const row = await storage.load(code);
    if (!row) return reply({ error: 'Урок не найден. Проверьте код урока.' }, 404);
    const { room, version } = row;
    if (type === 'teams') {
      return reply({ teams: room.game.teams.map(({ id, name }) => ({ id, name })) });
    }
    if (type === 'join') {
      const team = room.game.teams.find(team => team.id === body.teamId);
      if (!team) return reply({ error: 'Команда не найдена. Выберите команду из списка.' }, 404);
      return reply({ teamCode: team.code, view: publicView(room.game, { type: 'team', teamId: team.id }) });
    }
    const role = getRole(room, token);
    if (!role) return reply({ error: 'Проверьте код команды или попросите ведущего прислать новую ссылку.' }, 403);
    const now = Date.now();
    const view = () => publicView(room.game, role, now);
    if (type === 'view') {
      return reply({ view: view(), ...(role.type === 'teacher' ? { boardCode: room.boardCode } : {}) });
    }
    const { token: _token, ...action } = body;
    const changesPhase = action.type === 'setPhase';
    if (changesPhase && role.type !== 'teacher') {
      return reply({ error: 'Только ведущий может переключать этапы.', view: view() }, 403);
    }
    const currentRun = action.startedAt === room.game.startedAt;
    const actor = role.teamId ?? role.type;
    const requestScope = changesPhase ? `${actor}:setPhase:${room.game.startedAt}` : actor;
    const id = typeof action.requestId === 'string' && /^[a-z0-9-]{8,60}$/i.test(action.requestId)
      ? `${requestScope}:${action.requestId}` : null;
    const repeated = id && (!changesPhase || currentRun) && room.requests.find(receipt => receipt.id === id);
    if (repeated) return reply({ ...repeated.result, view: view() });
    if (Object.hasOwn(action, 'startedAt') && !currentRun) {
      return reply({ error: 'Состояние урока изменилось. Проверьте его и повторите действие.', view: view() }, 409);
    }
    let result;
    try {
      result = applyAction(room.game, role, action, now);
    } catch (error) {
      const status = error.status >= 400 && error.status < 500 ? error.status : 400;
      return reply({ error: error.message, code: error.code, view: view() }, status);
    }
    if (id) room.requests = [...room.requests.slice(-63), { id, result }];
    if (await storage.save(code, version, room)) return reply({ ...result, view: view() });
  }
  return reply({ error: 'Команды одновременно обновляют урок. Повторите действие.' }, 409);
}

export async function handleApi(request, storage) {
  const path = new URL(request.url).pathname;
  try {
    if (path === '/api/lessons' && request.method === 'POST') return await newLesson(request, storage);
    const match = path.match(/^\/api\/lessons\/([^/]+)\/(teams|join|view|action)$/);
    if (match) return await lesson(request, storage, match[1], match[2]);
    return reply({ error: 'Страница не найдена.' }, 404);
  } catch (error) {
    if (error instanceof SyntaxError || ['Большой запрос', 'Неверный запрос'].includes(error.message)) {
      return reply({ error: 'Проверьте данные и попробуйте ещё раз.' }, 400);
    }
    console.error('Lesson request failed:', error);
    return reply({ error: 'Сервер временно недоступен. Повторите попытку.' }, 503);
  }
}
