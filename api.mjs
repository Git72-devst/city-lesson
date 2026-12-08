import { applyAction, createGame, publicView } from './public/game.mjs';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const classPattern = /^[A-Z2-9]{5}$/;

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
  if (!Array.isArray(teams) || ![3, 4].includes(teams.length)) {
    return reply({ error: 'Выберите три или четыре команды.' }, 400);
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
  if (config.some(team => !team.name || team.name.length > 32 || ![5, 6, 7].includes(team.playerCount))) {
    return reply({ error: 'У каждой команды должно быть название и от 5 до 7 игроков.' }, 400);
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

function getRole(room, request) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([A-Z2-9]{5,32})$/)?.[1];
  if (!token) return null;
  if (token === room.teacherCode) return { type: 'teacher' };
  if (token === room.boardCode) return { type: 'board' };
  const team = room.game.teams.find(team => team.code === token);
  return team ? { type: 'team', teamId: team.id } : null;
}

async function lesson(request, storage, code, type) {
  if (!classPattern.test(code)) return reply({ error: 'Проверьте код урока и код команды.' }, 404);
  const method = type === 'view' ? 'GET' : 'POST';
  if (request.method !== method) return reply({ error: 'Действие недоступно.' }, 405);
  const update = type === 'action';
  const action = update ? await readBody(request) : null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const row = await storage.load(code);
    if (!row) return reply({ error: 'Урок не найден. Проверьте код урока.' }, 404);
    const { room, version } = row;
    const role = getRole(room, request);
    if (!role) return reply({ error: 'Проверьте код команды или попросите ведущего прислать новую ссылку.' }, 403);
    const now = Date.now();
    const view = () => publicView(room.game, role, now);
    if (!update) {
      return reply({ view: view(), ...(role.type === 'teacher' ? { boardCode: room.boardCode } : {}) });
    }
    const id = typeof action.requestId === 'string' && /^[a-z0-9-]{8,60}$/i.test(action.requestId)
      ? `${role.teamId ?? role.type}:${action.requestId}` : null;
    const repeated = id && room.requests.find(receipt => receipt.id === id);
    if (repeated) return reply({ ...repeated.result, view: view() });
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
    const match = path.match(/^\/api\/lessons\/([^/]+)\/(view|action)$/);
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
