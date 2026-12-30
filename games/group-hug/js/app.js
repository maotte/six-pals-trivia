// The screens. The rules live in game.js.
import { shuffle } from '../../six-pals/js/game.js';
import { parsePuzzles, newGame, guess, hint, stars, isOver } from './game.js';
import { parseWords } from '../../six-pals/js/words.js';
import { startMatch, pairsFor } from '../../six-pals/js/match.js';
import { ART } from './art.js';
import { FRIENDS } from '../../six-pals/js/friends.js';
import { actor, crowd, burst, calm } from '../../../shared/cast.js';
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
const TEAM = FRIENDS.map(f => f.id); // everyone plays together, so all six cheer you on
const HUG = 1500; // how long a hug takes
const COLORS = ['#ffd257', '#7fd6c2', '#a9c4ff', '#ff9d8a']; // as in the style sheet
const heart = '♥\uFE0E'; // the text sign, not the emoji
const starRow = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
// How wide the longest part of each word is, in letter heights, measured in the font of this device.
function widths(list) {
  const ruler = document.createElement('span');
  ruler.className = 'ruler';
  root.querySelector('#board').append(ruler);
  const wide = part => { ruler.textContent = part; return ruler.getBoundingClientRect().width / 100; };
  const found = new Map(list.map(w => [w, Math.max(...w.split(/ |(?<=-)/).map(wide)).toFixed(3)]));
  ruler.remove();
  return found;
}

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
  const hearts = Object.values(store.get('hearts', {})).reduce((a, b) => a + b, 0);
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
      <p class="hint">${next ? `${solved} of ${open().length} puzzles solved${hearts ? ` · <span class="hearts">${heart} ${hearts}</span>` : ''}` : `You solved all ${solved} puzzles! ${season < 10 ? 'More open with the next season.' : 'Play any of them again below.'}`}</p>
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
  if (isOver(game)) return showEnd(); // stopped during the last hug
  show(`<div class="top"><button id="quit" aria-label="Back to all puzzles">✕</button><h1 tabindex="-1">Puzzle ${p.number}</h1><span id="count"></span></div>
    <div id="team"></div><p id="say" role="status"></p><div id="found"></div><div id="board" role="group" aria-label="Words"></div>
    ${learn ? '<div id="help" role="status"></div>' : ''}
    <div class="tools"><button id="mix" class="second">Mix</button><button id="clear" class="second">Clear</button><button id="hint" class="second"></button><button id="check" class="main"></button></div>`, 'play');
  on('#quit', () => showStart());
  on('#mix', () => { game = { ...game, order: shuffle(game.order) }; store.set('game', game); drawBoard(); });
  on('#clear', () => { picked = []; update(); });
  on('#hint', () => {
    if (!named()) return useHint();
    const d = document.getElementById('solve'); // Solve it is where Hint was, so a double tap must not give a group away
    d.returnValue = '';
    d.showModal();
  });
  on('#check', () => apply(guess(game, puzzle, picked)));
  team();
  drawFound();
  drawBoard();
  say(named() ?? 'Find four words that belong together.');
  explain(null);
}

function useHint() { const r = hint(game, puzzle); picked = []; apply(r); }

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
const team = (mood = '') => { root.querySelector('#team').innerHTML = crowd(TEAM, mood); };
const say = html => { root.querySelector('#say').innerHTML = html; };

/** The four words of a group slide together, two figures join them, and they burst into confetti. */
async function hug(group) {
  const board = root.querySelector('#board');
  const tiles = [...board.children].filter(b => puzzle.groups[group].words.includes(b.dataset.word));
  if (calm() || tiles.length < 4) return true;
  root.inert = true;
  const box = board.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  tiles.forEach((b, i) => {
    const r = b.getBoundingClientRect();
    const side = i % 2 ? 1 : -1, up = i > 1 ? 1 : -1;
    const to = (k, turn, size = 1) => `translate(${x + side * r.width / 2 * k - r.left - r.width / 2}px,${y + up * r.height / 2 * k - r.top - r.height / 2}px) rotate(${side * up * turn}deg) scale(${size})`;
    b.setAttribute('aria-pressed', false);
    b.classList.add('hug', `g${group}`);
    b.animate([
      { transform: 'none' }, { transform: to(1.1, 0), offset: .35 }, { transform: to(.78, 5, .94), offset: .5 },
      { transform: to(1, -3), offset: .6 }, { transform: to(.72, 6, .92), offset: .74 }, { transform: to(1, 0, 1.06), opacity: 1, offset: .82 },
      { transform: to(.4, 0, .3), opacity: 0 },
    ], { duration: HUG, easing: 'ease-in-out', fill: 'forwards' });
  });
  const layer = document.createElement('div');
  layer.className = 'huggers';
  layer.style.top = `${y - box.top}px`;
  layer.style.setProperty('--tile', `${tiles[0].offsetWidth}px`);
  layer.innerHTML = actor(TEAM[group], 'cheer') + actor(TEAM[group + 2], 'cheer');
  board.append(layer);
  setTimeout(() => burst(layer, [COLORS[group], '#fff', '#ffd257']), HUG * .8);
  await new Promise(done => setTimeout(done, HUG));
  root.inert = false;
  return board.isConnected;
}

async function apply({ result, group, game: after }) {
  const gain = (after.hearts ?? 0) - (game.hearts ?? 0);
  game = after;
  store.set('game', game);
  if (result === 'found') {
    picked = [];
    team('cheer');
    if (gain) say(`<b>${['A hug!', 'Two in a row!', 'Three in a row!', 'All four in a row!'][gain - 1]} <span class="hearts">+${gain} ${heart}</span></b>`);
    if (!await hug(group)) return;
    if (isOver(game)) return showEnd();
    drawFound();
    drawBoard();
    const left = `${4 - game.found.length} more to find.`;
    if (gain) say(`${root.querySelector('#say b').outerHTML}<span>${named() ?? left}</span>`);
    else say(named() ?? left);
    return;
  }
  if (result === 'named') { team('gasp'); say(named()); } else {
    team({ again: '', close: 'gasp', miss: 'slump' }[result]);
    say({ again: 'You tried these four before.', close: '<b class="away">One away!</b><span>Three of these four belong together.</span>', miss: 'Not a group. Try other words.' }[result]);
    root.querySelectorAll('#board [aria-pressed=true]').forEach(b => {
      b.classList.remove('miss', 'near');
      void b.offsetWidth; // start the shake again
      b.classList.add(result === 'close' ? 'near' : 'miss');
    });
  }
  update();
}

function drawFound() {
  root.querySelector('#found').innerHTML = game.found.map(i => `<div class="group g${i}"><b>${puzzle.groups[i].name}</b><span>${puzzle.groups[i].words.join(', ')}</span></div>`).join('');
}

function drawBoard() {
  const wide = widths(game.order);
  root.querySelector('#board').innerHTML = game.order.map(w => `<button data-word="${w}" style="--n:${wide.get(w)}"><span>${w}</span></button>`).join('');
  on('[data-word]', b => {
    const w = b.dataset.word;
    root.querySelectorAll('.near,.miss').forEach(x => x.classList.remove('near', 'miss'));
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
  root.querySelector('#count').innerHTML = `${starRow(stars(game))}<span class="hearts" aria-label="${game.hearts ?? 0} hearts">${heart} ${game.hearts ?? 0}</span>`;
}

/* ---------- The end ---------- */

function showEnd() {
  const n = stars(game);
  const done = store.get('done', {});
  store.set('done', { ...done, [puzzle.id]: Math.max(n, done[puzzle.id] ?? 0) });
  const hearts = game.hearts ?? 0;
  const best = store.get('hearts', {});
  store.set('hearts', { ...best, [puzzle.id]: Math.max(hearts, best[puzzle.id] ?? 0) });
  const count = (x, one, many) => `${x || 'no'} ${x === 1 ? one : many}`;
  const text = `${count(game.misses, 'miss', 'misses')} and ${count(game.hints, 'hint', 'hints')}`;
  game = null;
  store.set('game', null);
  const next = nextPuzzle();
  const learned = learn ? [...new Set(puzzle.groups.flatMap(g => g.words).map(helpFor).filter(Boolean))] : [];
  show(`<div class="won"><div id="team">${crowd(TEAM, 'cheer')}</div>${starRow(n)}<h1 tabindex="-1">${['', 'You did it!', 'Well done!', 'Brilliant!'][n]}</h1><p>Puzzle ${puzzle.number} solved with ${text}.</p>
      <p class="hearts">${heart} ${hearts} of 10 hearts${hearts === 10 ? ': all four groups in a row!' : ''}</p></div>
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

document.getElementById('solve').addEventListener('close', e => { if (e.target.returnValue === 'solve') useHint(); });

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
