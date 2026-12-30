// The screens. The rules live in game.js.
import { shuffle } from '../../six-pals/js/game.js';
import { parsePuzzles, newGame, guess, hint, stars, isOver } from './game.js';
import { parseWords } from '../../six-pals/js/words.js';
import { startMatch, pairsFor } from '../../six-pals/js/match.js';
import { ART } from './art.js';
import { startOffline } from '../../../shared/offline.js';
import { canSpeak, speak, SPEAKER } from '../../../shared/speak.js';

const SEASONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const root = document.getElementById('app');

// Saved on this device only. The game still works when saving is not possible.
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = {
  get: (key, fallback) => read('grouphug.' + key, fallback),
  set(key, value) { try { localStorage.setItem('grouphug.' + key, JSON.stringify(value)); } catch { /* full or blocked */ } },
};

let puzzles = [];
let puzzle = null;
let words = new Map(); // word help, by word in small letters
let learn = store.get('learn', true);
let game = store.get('game', null);
let picked = [];
let offlineReady = false;
// The first time, start from the seasons chosen in Six Pals.
let season = store.get('season', null) ?? Math.max(1, ...(read('sixpals.setup', {}).seasons ?? []));

const on = (selector, fn) => root.querySelectorAll(selector).forEach(el => el.addEventListener('click', () => fn(el)));
const starRow = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
// The width of the longest part of a word, in letters. M and W are wide, and I, L, T, F, J and R are narrow.
const width = part => [...part].reduce((n, c) => n + (/[mw]/i.test(c) ? 1.6 : /[iltfjr]/.test(c) ? .65 : 1.08), 0);
const longest = word => Math.max(6, ...word.split(/[ -]/).map(width)).toFixed(1);

function show(html, screen) {
  root.className = screen;
  root.innerHTML = html;
  scrollTo(0, 0);
  root.querySelector('h1,h2')?.focus({ preventScroll: true });
}

const cap = s => s[0].toUpperCase() + s.slice(1);
const helpFor = word => words.get(word.toLowerCase());

/* ---------- Choosing a puzzle ---------- */

const open = () => puzzles.filter(p => p.season <= season);
const nextPuzzle = () => { const done = store.get('done', {}); return open().find(p => !done[p.id]); };

function showStart(keepScroll = false) {
  const y = scrollY;
  const done = store.get('done', {});
  const next = nextPuzzle();
  const saved = game && open().find(p => p.id === game.id);
  const solved = open().filter(p => done[p.id]).length;
  show(`
    <a class="home" href="../../index.html">‹ All games</a>
    <header class="brand">${ART}<div><h1 tabindex="-1">Group Hug</h1><p>Sort 16 words into four hidden groups. Solve it together!</p></div></header>
    <h2>How far have you watched?</h2>
    <p class="hint">Puzzles never give away a later season.</p>
    <div class="seasons">${SEASONS.map(s => `<button data-season="${s}" aria-label="Up to season ${s}" aria-pressed="${s === season}">${s}</button>`).join('')}</div>
    <h2>Learn English</h2>
    <p class="hint">Tap a word to see what it means, also in Spanish.</p>
    <div class="seg"><button data-learn="1" aria-pressed="${learn}">On</button><button data-learn="0" aria-pressed="${!learn}">Off</button></div>
    <div class="go">
      ${saved ? `<button id="resume" class="main">Continue puzzle ${saved.number}</button>` : ''}
      ${next && next !== saved ? `<button id="next" class="${saved ? 'second' : 'main'}">Play puzzle ${next.number}</button>` : ''}
      <p class="hint">${next ? `${solved} of ${open().length} puzzles solved` : `You solved all ${solved} puzzles! ${season < 10 ? 'More open with the next season.' : 'Play any of them again below.'}`}</p>
    </div>
    <h2>All puzzles</h2>
    <div class="shelf">${SEASONS.filter(s => s <= season).map(s => `<div><b>Season ${s}</b>${puzzles.filter(p => p.season === s).map(p =>
      `<button data-puzzle="${p.id}" aria-label="Puzzle ${p.number}${done[p.id] ? `, solved with ${done[p.id]} of 3 stars` : ''}" class="${done[p.id] ? 'done' : ''}">${p.number}${done[p.id] ? starRow(done[p.id]) : ''}</button>`).join('')}</div>`).join('')}</div>
    <aside>${offlineReady ? '<p><b>Ready to play offline.</b></p>' : ''}<p>A fan-made game. Not connected to the makers of the series.</p></aside>`, 'start');
  on('[data-season]', b => { season = +b.dataset.season; store.set('season', season); showStart(true); });
  on('[data-learn]', b => { learn = b.dataset.learn === '1'; store.set('learn', learn); showStart(true); });
  on('#resume', () => play(saved, true));
  on('#next', () => play(next));
  on('[data-puzzle]', b => play(puzzles.find(p => p.id === b.dataset.puzzle), game?.id === b.dataset.puzzle));
  if (keepScroll) scrollTo(0, y);
}

/* ---------- Playing ---------- */

function play(p, resume = false) {
  puzzle = p;
  picked = [];
  if (!resume) game = newGame(p);
  store.set('game', game);
  show(`<div class="top"><button id="quit" aria-label="Back to all puzzles">✕</button><h1 tabindex="-1">Puzzle ${p.number}</h1><span id="count"></span></div>
    <p id="say" role="status"></p><div id="found"></div><div id="board" role="group" aria-label="Words"></div>
    ${learn ? '<div id="help" role="status"></div>' : ''}
    <div class="tools"><button id="mix" class="second">Mix</button><button id="clear" class="second">Clear</button><button id="hint" class="second"></button><button id="check" class="main"></button></div>`, 'play');
  on('#quit', () => showStart());
  on('#mix', () => { game = { ...game, order: shuffle(game.order) }; store.set('game', game); drawBoard(); });
  on('#clear', () => { picked = []; update(); });
  on('#hint', () => { const r = hint(game, puzzle); picked = []; apply(r); });
  on('#check', () => apply(guess(game, puzzle, picked)));
  drawFound();
  drawBoard();
  say(named() ?? 'Find four words that belong together.');
  explain(null);
}

/** Learn English: show the meaning of the word that was tapped. */
function explain(word) {
  const box = root.querySelector('#help');
  if (!box) return;
  const entry = word && helpFor(word);
  box.innerHTML = !word ? '<p>Tap a word to see what it means.</p>'
    : `<p><b>${word}</b>${entry ? ` <span lang="es">${entry.spanish}</span><br>${cap(entry.meaning)}.` : ''}</p>${canSpeak() ? `<button id="listen" aria-label="Listen to ${word}">${SPEAKER}</button>` : ''}`;
  on('#listen', () => speak(word));
}

function named() {
  const i = game.named.find(g => !game.found.includes(g));
  return i === undefined ? null : `Look for: <b>${puzzle.groups[i].name}</b>`;
}
const say = html => { root.querySelector('#say').innerHTML = html; };

function apply({ result, group, game: after }) {
  game = after;
  store.set('game', game);
  if (result === 'found') {
    picked = [];
    if (isOver(game)) return showEnd();
    drawFound();
    drawBoard();
    say(named() ?? `Yes! ${4 - game.found.length} more to find.`);
    return;
  }
  if (result === 'named') say(named());
  else {
    say({ again: 'You tried these four before.', close: '<b>So close!</b> Three of these belong together.', miss: 'Not a group. Try other words.' }[result]);
    root.querySelectorAll('#board [aria-pressed=true]').forEach(b => {
      b.classList.remove('miss');
      void b.offsetWidth; // start the shake again
      b.classList.add('miss');
    });
  }
  update();
}

function drawFound() {
  root.querySelector('#found').innerHTML = game.found.map(i => `<div class="group g${i}"><b>${puzzle.groups[i].name}</b><span>${puzzle.groups[i].words.join(', ')}</span></div>`).join('');
}

function drawBoard() {
  root.querySelector('#board').innerHTML = game.order.map(w => `<button data-word="${w}" style="--n:${longest(w)}"><span>${w}</span></button>`).join('');
  on('[data-word]', b => {
    const w = b.dataset.word;
    if (picked.includes(w)) picked = picked.filter(x => x !== w);
    else if (picked.length < 4) picked = [...picked, w];
    update();
    explain(w);
  });
  update();
}

function update() {
  root.querySelectorAll('[data-word]').forEach(b => b.setAttribute('aria-pressed', picked.includes(b.dataset.word)));
  const check = root.querySelector('#check');
  check.disabled = picked.length < 4;
  check.textContent = picked.length < 4 ? `Choose ${4 - picked.length} more` : 'Check';
  root.querySelector('#clear').disabled = !picked.length;
  root.querySelector('#hint').textContent = named() ? 'Solve it' : 'Hint';
  root.querySelector('#count').innerHTML = starRow(stars(game));
}

/* ---------- The end ---------- */

function showEnd() {
  const n = stars(game);
  const done = store.get('done', {});
  store.set('done', { ...done, [puzzle.id]: Math.max(n, done[puzzle.id] ?? 0) });
  const count = (x, one, many) => `${x || 'no'} ${x === 1 ? one : many}`;
  const text = `${count(game.misses, 'miss', 'misses')} and ${count(game.hints, 'hint', 'hints')}`;
  game = null;
  store.set('game', null);
  const next = nextPuzzle();
  const learned = learn ? [...new Set(puzzle.groups.flatMap(g => g.words).map(helpFor).filter(Boolean))] : [];
  show(`<div class="won">${starRow(n)}<h1 tabindex="-1">${['', 'You did it!', 'Well done!', 'Brilliant!'][n]}</h1><p>Puzzle ${puzzle.number} solved with ${text}.</p></div>
    <div id="found">${puzzle.groups.map((g, i) => `<div class="group g${i}"><b>${g.name}</b><span>${g.words.join(', ')}</span><p>${g.story}</p></div>`).join('')}</div>
    ${learned.length > 1 ? `<section class="learned"><details><summary>${learned.length} English words from this puzzle</summary>
      <ul>${learned.map(e => `<li><b>${cap(e.word)}</b> <span lang="es">${e.spanish}</span><small>${cap(e.meaning)}.</small></li>`).join('')}</ul></details>
      ${pairsFor(learned).length > 1 ? '<button id="practice" class="second">Practice: find the pairs</button>' : ''}<div id="match"></div></section>` : ''}
    <div class="go">${next ? `<button id="next" class="main">Play puzzle ${next.number}</button>` : ''}<button id="all" class="second">All puzzles</button></div>`, 'over');
  on('#next', () => play(next));
  on('#all', () => showStart());
  on('#practice', b => {
    const box = root.querySelector('#match');
    startMatch(box, learned);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    b.textContent = 'Practice again';
  });
}

/* ---------- Start and offline ---------- */

try {
  const r = await fetch('data/puzzles.txt');
  if (!r.ok) throw new Error('The puzzles did not load');
  puzzles = parsePuzzles(await r.text());
  const w = await fetch('data/words.txt');
  if (!w.ok) throw new Error('The words did not load');
  words = new Map(parseWords(await w.text()).flatMap(e => e.forms.map(f => [f.toLowerCase(), e])));
  showStart();
} catch {
  root.innerHTML = '<p class="fail">The puzzles did not load. Check your connection and open the game again.</p>';
}
startOffline(() => {
  offlineReady = true;
  if (root.className === 'start') showStart(true);
});
