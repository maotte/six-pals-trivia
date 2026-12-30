import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMoments, open, when, newGame, deal, fits, put, canBet, currentPlayer } from '../games/what-happened-first/js/game.js';
import { PICTURES } from '../games/what-happened-first/js/pictures.js';
import { parseWords, wordHelp } from '../games/six-pals/js/words.js';

const read = f => readFileSync(new URL(`../games/${f}`, import.meta.url), 'utf8');
const moments = parseMoments(read('what-happened-first/data/moments.txt'));
const own = parseWords(read('what-happened-first/data/words.txt'));
const help = [...own, ...parseWords(read('six-pals/data/words.txt'))];
const EPISODES = [24, 24, 25, 24, 24, 25, 24, 24, 24, 18];
const find = id => moments.find(m => m.id === id);
const settings = { players: ['ross', 'joey'], season: 1, target: 3, learn: true };

// Each may appear only from the season given.
const SPOILERS = { Emily: 4, Emma: 8, Mike: 9, Tag: 7, Joshua: 4, Mona: 8, London: 4, Barbados: 9, Tulsa: 9, Erica: 10, engaged: 6, 'Las Vegas': 5, 'husband and wife': 5, 'Monica and Chandler': 4, pregnant: 8 };

test('there are 20 complete moments per season, in the order of the series', () => {
  for (let s = 1; s <= 10; s++) assert.equal(moments.filter(m => m.season === s).length, 20, `season ${s}`);
  assert.equal(new Set(moments.map(m => m.id)).size, 200);
  assert.equal(new Set(moments.map(m => m.text)).size, 200);
  moments.forEach((m, i) => {
    assert.match(m.text, /^[A-Z][^<>"]+\.$/, m.id);
    assert.doesNotMatch(m.text, /season|episode/i, m.id);
    assert.ok(m.first >= 1 && m.last >= m.first && m.last <= EPISODES[m.season - 1], m.id);
    if (i) assert.ok(m.at >= moments[i - 1].at, m.id);
  });
});
test('moments do not name later storylines', () => {
  for (const m of moments) for (const [word, from] of Object.entries(SPOILERS)) if (m.season < from) assert.ok(!new RegExp(`\\b${word}\\b`).test(m.text), `${m.id}: ${word}`);
});
test('a moment fits only in its own place, and either way next to one from the same episode', () => {
  const [a, b, c] = [{ at: 1 }, { at: 5 }, { at: 9 }];
  assert.deepEqual([0, 1, 2].map(i => fits([a, c], b, i)), [false, true, false]);
  assert.deepEqual([0, 1, 2].map(i => fits([a, b], { at: 5 }, i)), [false, true, true]);
  assert.deepEqual([0, 1].map(i => fits([b], a, i)), [true, false]);
});
test('a right moment stays in the line and scores, a wrong one goes away', () => {
  let game = { ...newGame(settings, moments), lines: [['1-10'], ['1-08']], card: '1-20' };
  let r = put(game, moments, 0);
  assert.equal(r.correct, false);
  assert.deepEqual(r.game.lines[0], ['1-10']);
  assert.equal(r.game.players[0].mistakes, 1);
  assert.equal(currentPlayer(r.game), 1);
  r = put({ ...r.game, card: '1-01' }, moments, 0);
  assert.equal(r.correct, true);
  assert.deepEqual(r.game.lines[1], ['1-01', '1-08']);
  assert.equal(r.game.players[1].score, 1);
  assert.equal(r.game.card, null);
});
test('new moments come from watched seasons, are not in the line, and are not too close at first', () => {
  for (let n = 0; n < 200; n++) {
    const game = newGame({ ...settings, season: 2 }, moments);
    const card = find(deal(game, moments).game.card);
    assert.ok(card.season <= 2);
    assert.ok(!game.asked.includes(card.id));
    assert.ok(Math.abs(card.at - find(game.lines[0][0]).at) >= 3);
  }
});
test('moments from an earlier game wait until the others are used', () => {
  const game = { ...newGame(settings, moments), lines: [['1-01'], ['1-02']], asked: ['1-01', '1-02'] };
  const ids = open(moments, 1).map(m => m.id);
  assert.equal(deal(game, moments, ids.filter(id => id !== '1-15')).game.card, '1-15');
  assert.deepEqual(deal(game, moments, [...ids, '2-01']).used, ['2-01']);
});
test('even the longest game with one season ends, with every line in order', () => {
  for (let n = 0; n < 40; n++) {
    let game = newGame({ players: ['ross', 'joey', 'monica', 'phoebe'], season: 1, target: 10 }, moments);
    let used = [];
    let turns = 0;
    while (game.phase !== 'over') {
      assert.ok(++turns < 2000);
      ({ game, used } = deal(game, moments, used));
      const line = game.lines[currentPlayer(game)].map(find);
      const place = Array.from({ length: line.length + 1 }, (_, i) => i).find(i => fits(line, find(game.card), i));
      assert.notEqual(place, undefined);
      const wrong = Math.random() < .15 ? (place ? 0 : line.length) : place;
      game = put(game, moments, wrong).game;
    }
    for (const l of game.lines) l.map(find).forEach((m, i, all) => { if (i) assert.ok(m.at >= all[i - 1].at); });
  }
});
test('a two-part story shows both episodes', () => {
  assert.equal(when(find('1-01')), 'Season 1, episode 1');
  assert.equal(when(find('9-20')), 'Season 9, episodes 23 and 24');
});
test('every word help is complete, appears once and is used in a moment', () => {
  const forms = help.flatMap(e => e.forms.map(f => f.toLowerCase()));
  assert.equal(new Set(forms).size, forms.length);
  const seen = new Set();
  for (const m of moments) {
    const pieces = wordHelp(help, { id: m.id, question: m.text, answers: [] })(m.text, false);
    assert.equal(pieces.map(p => p.text ?? p).join(''), m.text);
    for (const p of pieces) if (p.entry) seen.add(p.entry);
  }
  for (const e of own) {
    assert.ok(e.meaning && e.spanish, e.word);
    assert.ok(seen.has(e), `${e.word} is not used`);
  }
});
test('every moment has a picture, and every picture is used', () => {
  for (const m of moments) assert.ok(PICTURES.includes(m.picture), `${m.id}: ${m.picture}`);
  assert.deepEqual(PICTURES.filter(p => !moments.some(m => m.picture === p)), []);
});
const betting = score => {
  const game = { ...newGame({ ...settings, target: 5 }, moments), lines: [['1-08', '1-10'], ['1-09']], card: '1-20' };
  game.players[0].score = score;
  return game;
};
test('a bet needs a moment to lose, and there are none in sudden death', () => {
  assert.equal(canBet(betting(0)), false);
  assert.equal(canBet(betting(1)), true);
  assert.equal(canBet({ ...betting(1), phase: 'sudden' }), false);
  assert.equal(put(betting(0), moments, 2, { bet: true }).bonus, null);
});
test('a won bet brings an extra moment in the right place', () => {
  for (let n = 0; n < 50; n++) {
    const { bonus, game } = put(betting(1), moments, 2, { bet: true });
    assert.equal(game.players[0].score, 3);
    assert.equal(game.lines[0].length, 4);
    assert.ok(game.lines[0].includes(bonus) && find(bonus).season === 1);
    assert.ok(game.asked.includes(bonus));
    game.lines[0].map(find).forEach((m, i, all) => { if (i) assert.ok(m.at >= all[i - 1].at); });
  }
});
test('a lost bet takes one moment away', () => {
  const { lost, game } = put(betting(1), moments, 0, { bet: true });
  assert.ok(['1-08', '1-10'].includes(lost));
  assert.equal(game.players[0].score, 0);
  assert.equal(game.lines[0].length, 1);
  assert.ok(!game.lines[0].includes('1-20'));
});
