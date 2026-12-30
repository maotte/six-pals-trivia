import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WIDTH, ROWS, parseCards, parseSurprises, board, spot, place, newGame, rollDado, move, settle, draw, surprisesFor, drawPair } from '../games/race/js/game.js';
import { SQUARES } from '../games/race/js/art.js';
import { NUMBERS } from '../games/race/js/say.js';
import { parseMoments } from '../games/what-happened-first/js/game.js';
import { parseWords, wordHelp } from '../games/six-pals/js/words.js';

const read = f => readFileSync(new URL(`../games/${f}`, import.meta.url), 'utf8');
const cards = parseCards(read('race/data/cards.txt'));
const surprises = parseSurprises(read('race/data/surprises.txt'));
const moments = parseMoments(read('what-happened-first/data/moments.txt'));
const own = parseWords(read('race/data/words.txt'));
const settings = { players: ['ross', 'joey', 'monica'], length: 'short', season: 1 };
const at = (...list) => { const g = newGame(settings); list.forEach((n, i) => { g.players[i].at = n; }); return g; };
const places = g => g.players.map(p => p.at);

test('the road goes from start to home, one step at a time', () => {
  for (const length of Object.keys(ROWS)) {
    const b = board({ ...settings, length });
    assert.equal(b.length, ROWS[length] * WIDTH);
    assert.deepEqual([b[0], b.at(-1)], ['start', 'home']);
    assert.ok(b.every(t => SQUARES[t]));
    for (let i = 1; i < b.length; i++) {
      const [p, q] = [spot(i - 1), spot(i)];
      assert.equal(Math.abs(p.row - q.row) + Math.abs(p.col - q.col), 1);
    }
    assert.equal(place(0, length), 'Battery Park');
    assert.equal(place(b.length - 1, length), 'the Upper East Side');
  }
});
test('alone, no square or surprise needs another player', () => {
  const b = board({ ...settings, players: ['ross'] });
  assert.ok(!b.includes('act') && !b.includes('describe'));
  assert.ok(surprisesFor(surprises, 1).every(s => !['all', 'swap'].includes(s.effect)));
});
test('the dado gives every number from 1 to 6, and nothing else', () => {
  assert.deepEqual([0, .2, .4, .6, .8, .999].map(r => rollDado(() => r)), [1, 2, 3, 4, 5, 6]);
  assert.equal(NUMBERS.length, 7);
});
test('a roll moves the player and opens the square; the card ends the turn', () => {
  const r = move(newGame(settings), 3);
  assert.deepEqual(r.moves, [{ who: 0, from: 0, to: 3 }]);
  assert.equal(r.game.pending.type, 'surprise');
  assert.equal(r.game.turn, 0);
  const s = settle(r.game, 2);
  assert.deepEqual(places(s.game), [5, 0, 0]);
  assert.equal(s.game.turn, 1);
  assert.equal(s.game.pending, null);
});
test('nobody goes back past the start', () => assert.deepEqual(places(settle(at(1, 4, 4), -3).game), [0, 4, 4]));
test('roll again keeps the turn, and a missed turn is missed once', () => {
  assert.equal(settle(at(5, 5, 5), 'again').game.turn, 0);
  let r = settle(at(5, 5, 5), 'skip');
  r = settle(r.game, 0);
  r = settle(r.game, 0);
  assert.deepEqual(r.skipped, [0]);
  assert.equal(r.game.turn, 1);
  assert.equal(r.game.players[0].skip, 0);
});
test('alone, a missed turn counts as a turn', () => {
  const r = settle(newGame({ ...settings, players: ['ross'] }), 'skip');
  assert.equal(r.game.turn, 0);
  assert.equal(r.game.players[0].turns, 1);
});
test('swap is with the player just ahead, and the leader goes 1 ahead', () => {
  assert.deepEqual(places(settle(at(3, 9, 6), 'swap').game), [6, 9, 3]);
  assert.deepEqual(places(settle(at(9, 3, 6), 'swap').game), [10, 3, 6]);
});
test('the first one home wins at once, and the player with the turn goes first', () => {
  const home = ROWS.short * WIDTH - 1;
  let r = move(at(home - 2, 1, 1), 6);
  assert.equal(r.game.winner, 0);
  assert.equal(r.game.pending, null);
  assert.equal(settle(at(home - 1, home - 1, 1), 'all').game.winner, 0);
  r = settle(at(2, home - 1, 1), 'all');
  assert.equal(r.game.winner, 1);
  assert.deepEqual(places(r.game), [3, home, 1]);
});
test('cards: new ones first, then ones from an earlier game, then all', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(draw(list, ['a'], ['b']).id, 'c');
  assert.equal(draw(list, ['a', 'c'], ['b']).id, 'b');
  assert.ok(draw(list, ['a', 'b', 'c']));
});
test('two moments are in order, not close, and from watched seasons', () => {
  const list = moments.filter(m => m.season === 1);
  for (let n = 0; n < 300; n++) {
    const [a, b] = drawPair(list, []);
    assert.ok(b.at - a.at >= 8);
  }
});
test('every card and surprise is complete and appears once', () => {
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length);
  for (const c of cards) {
    assert.ok(['act', 'describe'].includes(c.type) && c.word && c.meaning, c.id);
    assert.ok(c.spanish || /^[A-Z]/.test(c.word), c.id);
  }
  assert.equal(new Set(surprises.map(s => s.id)).size, surprises.length);
  for (const s of surprises) assert.ok(typeof s.effect === 'number' || ['again', 'skip', 'all', 'swap'].includes(s.effect), s.id);
});
test('every word help is used on a surprise card', () => {
  const seen = new Set(surprises.flatMap(s => wordHelp(own, { id: s.id, question: s.text, answers: [] })(s.text, false)).map(p => p.entry));
  for (const e of own) assert.ok(e.meaning && e.spanish && seen.has(e), e.word);
});
test('every race ends, and a normal one is not too long', () => {
  let turns = 0;
  for (let n = 0; n < 200; n++) {
    let g = newGame({ ...settings, length: 'normal' });
    while (g.winner === null) {
      g = move(g, rollDado()).game;
      assert.ok(g.players[g.turn].turns < 100);
      if (g.winner !== null) break;
      const { type } = g.pending;
      g = settle(g, type === 'surprise' ? draw(surprises, []).effect : type === 'subway' ? 3 : Math.random() < .6 ? 2 : 0).game;
    }
    turns += g.players[g.winner].turns;
  }
  assert.ok(turns / 200 > 4 && turns / 200 < 12, `${turns / 200} turns`);
});
