import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSeason } from '../games/six-pals/js/game.js';
import { parseWords, wordHelp, helped } from '../games/six-pals/js/words.js';
import { pairsFor } from '../games/six-pals/js/match.js';

const read = f => readFileSync(new URL(`../games/six-pals/data/${f}`, import.meta.url), 'utf8');
const words = parseWords(read('words.txt'));
const questions = Array.from({ length: 10 }, (_, i) => parseSeason(read(`season-${String(i + 1).padStart(2, '0')}.txt`), i + 1)).flat();

test('every word is complete, appears once and is used in a question', () => {
  const forms = words.flatMap(w => w.forms);
  assert.equal(new Set(forms).size, forms.length);
  const text = questions.map(q => [q.question, ...q.answers].join(' ')).join(' ').toLowerCase();
  for (const w of words) {
    assert.ok(w.meaning && w.spanish, w.word);
    assert.doesNotMatch(w.word + w.meaning + w.spanish, /[<>]/, w.word);
    for (const f of w.forms) assert.ok(text.includes(f.toLowerCase()), `${f} is not used`);
  }
});
test('cutting a text into pieces keeps the text the same', () => {
  for (const q of questions) {
    const cut = wordHelp(words, q);
    const join = p => p.map(x => x.text ?? x).join('');
    assert.equal(join(cut(q.question, false)), q.question);
    for (const a of q.answers) assert.equal(join(cut(a, true)), a);
  }
});
test('help does not repeat the question in an answer, or an answer in the question', () => {
  const list = parseWords('bee | an animal that makes honey | abeja\nprize | a cup | premio');
  const cut = wordHelp(list, { question: 'Which animal makes honey for a prize?', answers: ['A bee', 'A cup', 'A cat', 'A dog'] });
  assert.deepEqual(cut('A bee', true), ['A bee']);
  assert.equal(wordHelp(list, { question: 'What stings Phoebe?', answers: ['A bee'] })('A bee', true)[1].entry.word, 'bee');
});
test('a matching round has at most five different pairs', () => {
  const pairs = pairsFor([...words.slice(0, 9), { word: 'copy', spanish: words[0].spanish }]);
  assert.equal(pairs.length, 5);
  assert.equal(new Set(pairs.map(p => p.spanish)).size, 5);
});
test('every word can be seen in at least one question', () => {
  const seen = new Set();
  for (const q of questions) {
    const cut = wordHelp(words, q);
    for (const p of [...cut(q.question, false), ...q.answers.flatMap(a => cut(a, true))]) if (p.entry) seen.add(p.entry.word);
  }
  assert.deepEqual(words.filter(w => !seen.has(w.word)).map(w => w.word), []);
});

test('the help button of an answer names each word with help once', () => {
  const list = parseWords('cup | a thing to drink from | taza\nbee | an insect | abeja');
  const cut = wordHelp(list, { question: 'What does Joey see?', answers: ['A cup, a bee and a cup'] });
  assert.deepEqual(helped(cut('A cup, a bee and a cup', true)), ['cup', 'bee']);
  assert.deepEqual(helped(cut('A dog', true)), []);
});
