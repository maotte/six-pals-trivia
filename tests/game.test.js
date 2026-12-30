import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, answer, currentPlayer, pickQuestion, pool } from '../js/game.js';

const start = (n, target = 2) => newGame({ players: ['ross', 'joey', 'monica', 'phoebe'].slice(0, n), seasons: [1], level: 'mixed', target, timer: 0 });
const play = (g, s) => [...s].reduce((x, c) => answer(x, c === '1'), g);

test('players take turns and a wrong answer costs no points', () => {
  const g = play(start(3), '10');
  assert.equal(currentPlayer(g), 2);
  assert.deepEqual(g.players.map(p => p.score), [1, 0, 0]);
  assert.equal(g.players[1].mistakes, 1);
});
test('the others finish the round before the winner is called', () => {
  let g = play(start(3), '1101');
  assert.equal(g.phase, 'final');
  g = play(g, '0');
  assert.equal(g.phase, 'final');
  g = play(g, '1');
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 0);
});
test('a tie goes to sudden death between the tied players only', () => {
  let g = play(start(3), '110110');
  assert.equal(g.phase, 'sudden');
  assert.deepEqual(g.order, [0, 1]);
  g = play(g, '00');
  assert.deepEqual(g.order, [0, 1]);
  g = play(g, '11');
  assert.deepEqual(g.order, [0, 1]);
  g = play(g, '01');
  assert.equal(g.winner, 1);
  assert.equal(g.players[1].score, 2);
});
test('sudden death drops players step by step', () => {
  const g = play(start(3), '111111' + '110');
  assert.deepEqual(g.order, [0, 1]);
  assert.equal(play(g, '10').winner, 0);
});
test('solo ends at the target and counts mistakes', () => {
  const g = play(start(1, 3), '10101');
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 0);
  assert.equal(g.players[0].mistakes, 2);
});
test('no question repeats until all are used', () => {
  const qs = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i }));
  let used = ['other'];
  const seen = new Set();
  for (let i = 0; i < 12; i++) { const r = pickQuestion(qs, used); used = r.used; seen.add(r.question.id); }
  assert.equal(seen.size, 12);
  const r = pickQuestion(qs, used, [...seen]);
  assert.notEqual(r.question.id, [...seen].at(-1));
  assert.deepEqual(r.used, ['other', r.question.id]);
});
test('the pool follows the seasons and the level', () => {
  const qs = [{ id: 'a', season: 1, level: 'easy' }, { id: 'b', season: 2, level: 'easy' }, { id: 'c', season: 1, level: 'hard' }];
  assert.deepEqual(pool(qs, { seasons: [1], level: 'easy' }).map(q => q.id), ['a']);
  assert.deepEqual(pool(qs, { seasons: [1], level: 'mixed' }).map(q => q.id), ['a', 'c']);
});
