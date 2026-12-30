import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, answer, currentPlayer, pickQuestion, pool, offerSteal, settleSteal } from '../games/six-pals/js/game.js';

const start = (n, target = 2) => newGame({ players: ['ross', 'joey', 'monica', 'phoebe'].slice(0, n), seasons: [1], target, timer: 0 });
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
  for (let i = 0; i < 12; i++) { const r = pickQuestion(qs, used); used = [...r.used, r.question.id]; seen.add(r.question.id); }
  assert.equal(seen.size, 12);
  const r = pickQuestion(qs, used, [...seen]);
  assert.notEqual(r.question.id, [...seen].at(-1));
  assert.deepEqual(r.used, ['other']);
});
test('the pool mixes all levels, but a game saved with a level keeps it', () => {
  const qs = [{ id: 'a', season: 1, level: 'easy' }, { id: 'b', season: 2, level: 'easy' }, { id: 'c', season: 1, level: 'hard' }];
  assert.deepEqual(pool(qs, { seasons: [1], level: 'easy' }).map(q => q.id), ['a']);
  assert.deepEqual(pool(qs, { seasons: [1] }).map(q => q.id), ['a', 'c']);
});
test('a missed question stays away in this game and can return in the next', () => {
  const qs = [{ id: 'missed' }, { id: 'new' }];
  for (let i = 0; i < 20; i++) assert.equal(pickQuestion(qs, [], ['missed']).question.id, 'new');
  assert.equal(pickQuestion(qs, ['new'], []).question.id, 'missed');
});

const miss = g => offerSteal(g, 'q1', 'wrong', ['a', 'b', 'wrong', 'd']);
test('after a miss, the next player can steal the question for a point and keeps their own turn', () => {
  let g = miss(start(3));
  assert.equal(g.steal.by, 1);
  assert.equal(currentPlayer(g), 0);
  g = settleSteal(g, true);
  assert.deepEqual(g.players.map(p => p.score), [0, 1, 0]);
  assert.equal(g.players[0].mistakes, 1);
  assert.equal(g.players[1].steals, 1);
  assert.equal(currentPlayer(g), 1);
  assert.equal(g.steal, undefined);
});
test('a failed steal costs nothing, and the first player can steal from the last', () => {
  const g = miss(play(start(2), '0'));
  assert.equal(g.steal.by, 0);
  assert.deepEqual(settleSteal(g, false).players.map(p => [p.score, p.mistakes]), [[0, 1], [0, 1]]);
});
test('there are no steals alone or in sudden death', () => {
  assert.equal(miss(start(1)), null);
  assert.equal(miss(play(start(2), '1111')), null);
});
test('a steal can reach the target, and the most points win the final round', () => {
  let g = play(start(3), '010');                  // 0, 1, 0
  g = settleSteal(miss(g), true);                 // player 1 has 2 points before their own turn
  assert.equal(g.phase, 'final');
  g = play(g, '10');
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 1);
  assert.equal(g.players[1].score, 3);
});
