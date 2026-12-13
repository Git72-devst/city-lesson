import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { renderEpilogue, stories, storyPage } from '../public/epilogue.mjs';
import { applyAction, createGame, ENDINGS, evaluateTeam, QUOTAS, publicView } from '../public/game.mjs';

const teacher = { type: 'teacher' };
const player = { type: 'team', teamId: 't1' };
const lessonStart = 1_800_000_000_000;
const atMinute = minute => lessonStart + minute * 60_000;
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

function lesson(t, name = 'Берег', draw = true) {
  const game = createGame({ teams: [{ name, code: 'BERGY', playerCount: 1 }] });
  applyAction(game, teacher, { type: 'start' }, lessonStart);
  if (draw) {
    const random = t.mock.method(Math, 'random', () => 0);
    try {
      applyAction(game, player, { type: 'drawCards' }, atMinute(4));
    } finally {
      random.mock.restore();
    }
    applyAction(game, player, { type: 'acceptCards' }, atMinute(4));
    assert.deepEqual(game.teams[0].cards, ['teacher']);
  }

  return {
    game,
    award(amount) {
      applyAction(game, teacher, { type: 'award', amount }, atMinute(13));
    },
    initialIncome() {
      applyAction(game, teacher, { type: 'startIncome' }, atMinute(9));
    },
    contributeAll() {
      const { personalBalance } = publicView(game, player, atMinute(13)).team;
      applyAction(game, player, { type: 'contribute', amount: personalBalance, playerId: 't1-p1' }, atMinute(13));
    },
    buy(buildingId) {
      return applyAction(game, player, { type: 'buy', buildingId }, atMinute(13));
    },
    passQuotas() {
      for (const task of QUOTAS) {
        const allocations = Object.fromEntries(task.requests.map(row => [row.id, row.mandatory ? row.requested : Math.ceil(row.requested / 2)]));
        applyAction(game, player, { type: 'quota', taskId: task.id, allocations }, atMinute(13));
      }
    },
  };
}

const cases = [
  {
    id: 'inclusive',
    draw: true,
    scores: { fairness: 10, care: 7, responsibility: 8 },
    rule: /школа и больница.*7 из 10/i,
    reason: /По каждому показателю город набрал хотя бы семь баллов/,
    play(session) {
      session.award(100);
      session.contributeAll();
      for (const building of ['school', 'hospital', 'library', 'ramps', 'park', 'stop', 'recycling']) {
        assert.equal(session.buy(building).code, undefined);
      }
    },
  },
  {
    id: 'wealthy',
    draw: true,
    scores: { fairness: 0, care: 0, responsibility: 0 },
    rule: /больше 30 баллов.*справедливость ниже 4/,
    reason: /осталось больше 30 баллов, а справедливость ниже четырёх/,
    play(session) { session.award(35); },
  },
  {
    id: 'neighbours',
    draw: true,
    scores: { fairness: 0, care: 7, responsibility: 1 },
    rule: /Забота достигла 7 при ответственности ниже 4/,
    reason: /Забота набрала не меньше пяти баллов и не уступает ответственности/,
    play(session) {
      session.award(67);
      session.contributeAll();
      for (const building of ['park', 'clinic', 'volunteers', 'sports']) assert.equal(session.buy(building).code, undefined);
    },
  },
  {
    id: 'anthill',
    draw: true,
    scores: { fairness: 4, care: 1, responsibility: 8 },
    rule: /Ответственность достигла 7 при заботе ниже 4/,
    reason: /За ответственность город получил больше баллов, чем за заботу/,
    play(session) {
      session.award(67);
      session.contributeAll();
      for (const building of ['school', 'market', 'recycling', 'stop']) assert.equal(session.buy(building).code, undefined);
    },
  },
  {
    id: 'lost',
    draw: false,
    scores: { fairness: 0, care: 0, responsibility: 0 },
    rule: /Все оценки ниже 4/,
    reason: /ни забота, ни ответственность не достигли пяти баллов/,
    play() {},
  },
  {
    id: 'trial',
    draw: true,
    scores: { fairness: 1, care: 4, responsibility: 6 },
    rule: /все три задачи «Квот», в сумме осталось меньше 5 баллов/,
    reason: /справились со всеми тремя задачами «Квот».*осталось меньше пяти баллов/,
    play(session) {
      session.initialIncome();
      assert.equal(session.buy('hospital').code, 'INSUFFICIENT_FUNDS');
      session.passQuotas();
      session.contributeAll();
      assert.equal(session.buy('hospital').code, undefined);
      assert.equal(session.buy('park').code, undefined);
      const team = publicView(session.game, player, atMinute(13)).team;
      assert.equal(team.quotasPassed, 3);
      assert.equal(team.balance, 1);
    },
  },
];

for (const scenario of cases) {
  test(`${scenario.id}: the ending is reachable and shows its story and scores`, t => {
    const session = lesson(t, 'Берег', scenario.draw);
    scenario.play(session);
    const evaluation = evaluateTeam(session.game.teams[0]);
    assert.equal(evaluation.ending.id, scenario.id);
    assert.deepEqual(evaluation.scores, scenario.scores);
    assert.equal(publicView(session.game, player, atMinute(29)).team.ending, null);

    const team = publicView(session.game, player, atMinute(31)).team;
    const { id } = scenario;
    assert.deepEqual(team.ending, evaluation.ending);
    const epilogue = renderEpilogue(team, escapeHtml);
    const compact = renderEpilogue(team, escapeHtml, true);
    const result = storyPage(id, team, escapeHtml);
    const book = storyPage(id, null, escapeHtml);

    assert.match(epilogue, /data-story-team="t1"[^>]+>Читать историю/);
    assert.match(compact, /data-story-team="t1"[^>]+>Читать историю/);
    assert.doesNotMatch(compact, /<img\b/);
    for (const markup of [epilogue, result, book]) assert.ok(markup.includes(`src="./art/endings/${id}.webp"`));
    assert.ok(epilogue.includes(stories[id].text[0]));
    for (const page of [result, book]) {
      assert.ok(page.includes(`<h2 id="story-title">${ENDINGS[id].title}</h2>`));
      assert.ok(page.includes(`<h3>${stories[id].chapter}</h3>`));
      for (const paragraph of stories[id].text) assert.ok(page.includes(`<p class="story-text">${paragraph}</p>`));
      assert.ok(page.includes(stories[id].question));
    }
    assert.match(result, scenario.reason);
    assert.match(book, scenario.rule);
    assert.match(result, /Как получилась эта концовка/);
    assert.match(book, /Условия концовки/);
    assert.match(book, /<nav class="story-nav"/);
    assert.doesNotMatch(result, /<nav class="story-nav"/);
    assert.ok(result.includes(`Справедливость <b>${scenario.scores.fairness}/10</b>`));
    assert.ok(result.includes(`Забота <b>${scenario.scores.care}/10</b>`));
    assert.ok(result.includes(`Ответственность <b>${scenario.scores.responsibility}/10</b>`));
    if (team.needsTotal > 0) assert.ok(result.includes(`${team.needsMet} из ${team.needsTotal}`));
    else assert.match(result, /Команда ещё не вытянула карточки жителей/);
  });
}

test('the story uses the HTML escaper for the player-provided team name', t => {
  const unsafeName = '<Город "Берег"> & \'Огни\'';
  const { game } = lesson(t, unsafeName, false);
  const team = publicView(game, player, atMinute(31)).team;
  const esc = t.mock.fn(escapeHtml);
  const page = storyPage(team.ending.id, team, esc);
  assert.equal(esc.mock.calls.length, 1);
  assert.deepEqual(esc.mock.calls[0].arguments, [unsafeName]);
  assert.ok(page.includes('Команда «&lt;Город &quot;Берег&quot;&gt; &amp; &#39;Огни&#39;»'));
  assert.ok(!page.includes(unsafeName));
});

test('all six endings have a matching story and a WebP illustration', async () => {
  const ids = cases.map(({ id }) => id).sort();
  assert.deepEqual(Object.keys(ENDINGS).sort(), ids);
  assert.deepEqual(Object.keys(stories).sort(), ids);
  await Promise.all(ids.map(async id => {
    const image = await readFile(new URL(`../public/art/endings/${id}.webp`, import.meta.url));
    assert.equal(image.toString('ascii', 0, 4), 'RIFF', id);
    assert.equal(image.toString('ascii', 8, 12), 'WEBP', id);
    assert.equal(image.readUInt32LE(4) + 8, image.length, id);
  }));
});
