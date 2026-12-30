import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSeason } from '../js/game.js';
import { fingerprint, current } from '../tools/stamp.js';

const EPISODES = [24, 24, 25, 24, 24, 25, 24, 24, 24, 18];
const seasons = EPISODES.map((_, i) => parseSeason(readFileSync(new URL(`../data/season-${String(i + 1).padStart(2, '0')}.txt`, import.meta.url), 'utf8'), i + 1));
const all = seasons.flat();

// Words that give away a later season. Each may appear only from the season given.
const SPOILERS = { Emily: 4, Emma: 8, Mike: 9, engaged: 6, triplets: 5, Joshua: 4, Mona: 8, Barbados: 9, Tulsa: 9, Erica: 10, Charlie: 8, Parker: 8, Elizabeth: 6, 'Ross and Rachel are married': 5 };

test('at least 50 questions per season, with at least 12 at every level', () => {
  seasons.forEach((qs, i) => {
    assert.ok(qs.length >= 50, `season ${i + 1}`);
    for (const l of ['starter', 'easy', 'medium', 'hard']) assert.ok(qs.filter(q => q.level === l).length >= 12, `season ${i + 1} ${l}`);
  });
});
test('every question is complete, unique and in a real episode', () => {
  assert.equal(new Set(all.map(q => q.id)).size, all.length);
  assert.equal(new Set(all.map(q => q.question + q.season)).size, all.length);
  for (const q of all) {
    assert.equal(q.answers.length, 4, q.id);
    assert.equal(new Set(q.answers.map(a => a.toLowerCase())).size, 4, q.id);
    assert.ok(['starter', 'easy', 'medium', 'hard'].includes(q.level), q.id);
    assert.ok(q.episode >= 1 && q.episode <= EPISODES[q.season - 1], q.id);
    assert.match(q.question, /\?$/, q.id);
    assert.doesNotMatch(q.question + q.answers.join(), /[<>]/, q.id);
  }
});
test('questions do not name later storylines', () => {
  for (const q of all) for (const [word, from] of Object.entries(SPOILERS)) {
    if (q.season < from) assert.ok(!new RegExp(`\\b${word}\\b`).test(q.question + ' ' + q.answers.join(' ')), `${q.id}: ${word}`);
  }
});
test('the offline version stamp is up to date (run: npm run stamp)', () => assert.equal(current(), fingerprint()));
