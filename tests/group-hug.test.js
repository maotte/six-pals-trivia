import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePuzzles, newGame, guess, hint, stars, isOver } from '../games/group-hug/js/game.js';
import { parseWords } from '../games/six-pals/js/words.js';

const puzzles = parsePuzzles(readFileSync(new URL('../games/group-hug/data/puzzles.txt', import.meta.url), 'utf8'));
const help = parseWords(readFileSync(new URL('../games/group-hug/data/words.txt', import.meta.url), 'utf8'));
const words = p => p.groups.flatMap(g => g.words);

// Names that give away a later season. Each may appear only from the season given.
const SPOILERS = { Emily: 4, Joshua: 4, 'Frank Jr\\. Jr\\.': 5, Mike: 9, Emma: 8, Tag: 7, Mona: 8, Barbados: 9, Tulsa: 9, Erica: 10, 'London': 4, 'honeymoon': 8, 'groom': 7, 'Las Vegas': 5 };

test('there are four puzzles per season, each with four complete groups', () => {
  for (let s = 1; s <= 10; s++) assert.equal(puzzles.filter(p => p.season === s).length, 4, `season ${s}`);
  assert.equal(new Set(puzzles.map(p => p.id)).size, puzzles.length);
  for (const p of puzzles) {
    assert.equal(p.groups.length, 4, p.id);
    for (const g of p.groups) {
      assert.equal(g.words.length, 4, `${p.id} ${g.name}`);
      assert.ok(g.name && /[.!]$/.test(g.story), `${p.id} ${g.name}`);
      assert.doesNotMatch(g.name + g.words + g.story, /[<>]/, p.id);
      assert.doesNotMatch(g.words.join(), /"/, p.id);
    }
  }
});
test('no word appears twice in a puzzle', () => {
  for (const p of puzzles) assert.equal(new Set(words(p).map(w => w.toLowerCase())).size, 16, p.id);
});
test('no group of words is used in two puzzles', () => {
  const sets = puzzles.flatMap(p => p.groups.map(g => [...g.words].sort().join()));
  assert.equal(new Set(sets).size, sets.length);
});
test('puzzles do not name later storylines', () => {
  for (const p of puzzles) for (const [word, from] of Object.entries(SPOILERS)) {
    if (p.season < from) assert.ok(!new RegExp(`\\b${word}(?!\\w)`).test(JSON.stringify(p.groups)), `${p.id}: ${word}`);
  }
});
test('guesses: found, close, miss, and the same guess again is free', () => {
  const p = puzzles[0];
  const [a, b] = p.groups.map(g => g.words);
  let game = newGame(p);
  assert.deepEqual([...game.order].sort(), words(p).sort());
  let r = guess(game, p, [a[0], a[1], b[0], b[1]]);
  assert.equal(r.result, 'miss');
  r = guess(r.game, p, [a[0], a[1], a[2], b[0]]);
  assert.equal(r.result, 'close');
  r = guess(r.game, p, [b[0], a[2], a[1], a[0]]);
  assert.equal(r.result, 'again');
  assert.equal(r.game.misses, 2);
  r = guess(r.game, p, [...a].reverse());
  assert.equal(r.result, 'found');
  assert.equal(r.game.order.length, 12);
  assert.equal(r.game.misses, 2);
});
test('a hint names a group, the next one solves it, so nobody gets stuck', () => {
  const p = puzzles[0];
  let game = guess(newGame(p), p, p.groups[0].words).game;
  let r = hint(game, p);
  assert.deepEqual([r.result, r.group], ['named', 1]);
  r = hint(r.game, p);
  assert.deepEqual([r.result, r.group], ['found', 1]);
  game = r.game;
  for (let i = 0; i < 4; i++) game = hint(game, p).game;
  assert.ok(isOver(game));
  assert.equal(game.order.length, 0);
});
test('stars go down with misses and hints, but never to zero', () => {
  assert.deepEqual([0, 1, 2, 4, 5, 30].map(n => stars({ misses: n, hints: 0 })), [3, 3, 2, 2, 1, 1]);
  assert.equal(stars({ misses: 1, hints: 1 }), 2);
});
test('every word help is complete, appears once and is used in a puzzle', () => {
  const forms = help.flatMap(e => e.forms);
  assert.equal(new Set(forms).size, forms.length);
  const used = new Set(puzzles.flatMap(words).map(w => w.toLowerCase()));
  for (const e of help) {
    assert.ok(e.meaning && e.spanish, e.word);
    assert.doesNotMatch(e.word + e.meaning + e.spanish, /[<>]/, e.word);
    assert.ok(e.forms.some(f => used.has(f)), `${e.word} is not used`);
  }
});
test('every puzzle has enough words to practice', () => {
  const forms = new Set(help.flatMap(e => e.forms));
  for (const p of puzzles.filter(x => x.id !== '10-4')) assert.ok(words(p).filter(w => forms.has(w.toLowerCase())).length >= 3, p.id);
});
test('the help for a word does not give away the name of its group', () => {
  const small = new Set('with your they them from that this them people person things thing same start'.split(' '));
  const stems = s => (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !small.has(w)).map(w => w.slice(0, 5));
  for (const p of puzzles) for (const g of p.groups) for (const w of g.words) {
    const e = help.find(x => x.forms.includes(w.toLowerCase()));
    if (e) assert.ok(!stems(e.meaning).some(s => stems(g.name).includes(s)), `${p.id} ${g.name}: ${w}: ${e.meaning}`);
  }
});
test('groups in a row give more hearts, and a miss or a solved group ends the streak', () => {
  const p = puzzles[0];
  const [a, b, c, d] = p.groups.map(g => g.words);
  const all = [a, b, c, d].reduce((g, w) => guess(g, p, w).game, newGame(p));
  assert.equal(all.hearts, 10);
  let g = guess(guess(newGame(p), p, a).game, p, b).game;
  assert.equal(g.hearts, 3);
  g = guess(g, p, [c[0], c[1], c[2], d[0]]).game;
  assert.equal(g.streak, 0);
  g = guess(g, p, c).game;
  assert.equal(g.hearts, 4);
  g = hint(hint(g, p).game, p).game;
  assert.deepEqual([g.hearts, g.streak], [4, 0]);
});
test('a puzzle saved before there were hearts still works', () => {
  const p = puzzles[0];
  const { streak, hearts, ...old } = newGame(p);
  assert.equal(guess(old, p, p.groups[0].words).game.hearts, 1);
});
