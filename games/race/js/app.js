// The screens of the race. The rules live in game.js, and the players come from Six Pals.
import { WIDTH, ROWS, BONUS, RIDE, parseCards, parseSurprises, board, spot, place, newGame, rollDado, move, settle, ahead, draw, surprisesFor, drawPair } from './game.js';
import { SQUARES, DADO, ART } from './art.js';
import { NUMBERS, wakeVoice, sayNumber } from './say.js';
import { MAX_PLAYERS, parseSeason, shuffle } from '../../six-pals/js/game.js';
import { FRIENDS, friend } from '../../six-pals/js/friends.js';
import { parseWords, wordHelp, helped } from '../../six-pals/js/words.js';
import { startMatch, pairsFor } from '../../six-pals/js/match.js';
import { parseMoments } from '../../what-happened-first/js/game.js';
import { actor, burst } from '../../../shared/cast.js';
import { startOffline } from '../../../shared/offline.js';
import { canSpeak, speak, SPEAKER } from '../../../shared/speak.js';

const SEASONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LENGTHS = { short: 'Short', normal: 'Normal', long: 'Long' };
const LOOK = 1200; // how long you see the square before its card opens
const CLOCK = 60; // seconds to act or describe
const root = document.getElementById('app');
const cap = s => s[0].toUpperCase() + s.slice(1);
const squares = n => `${n} ${n === 1 ? 'square' : 'squares'}`;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const wait = ms => new Promise(done => setTimeout(done, calm.matches ? Math.min(ms, 60) : ms));

// Saved on this device only. The game still works when saving is not possible.
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = {
  get: (key, fallback) => read('race.' + key, fallback),
  set(key, value) { try { localStorage.setItem('race.' + key, JSON.stringify(value)); } catch { /* full or blocked */ } },
};

let questions = [], moments = [], cards = [], surprises = [], words = [];
// The first time, start from the players and seasons chosen in the other games.
const six = read('sixpals.setup', {});
let setup = {
  count: six.count ?? 2, players: six.players ?? [], length: 'normal', learn: true, voice: true,
  season: read('whathappened.setup', {}).season ?? read('grouphug.season', null) ?? Math.max(1, ...(six.seasons ?? [])), ...store.get('setup', {}),
};
let game = store.get('game', null);
let offlineReady = false;
let view = 0; // goes up with every new screen, so that an old animation stops
let ticker = null;

const save = () => store.set('game', game);
const on = (selector, fn) => root.querySelectorAll(selector).forEach(el => el.addEventListener('click', () => fn(el)));
const badge = (f, size) => `<span class="badge ${size}" style="--c:${f.color}">${size === 'huge' ? f.figure : f.icon}</span>`;
const who = i => friend(game.players[i].friend);

function show(html, screen) {
  view++;
  clearInterval(ticker);
  root.className = screen;
  root.innerHTML = html;
  scrollTo(0, 0);
  root.querySelector('h1,h2')?.focus({ preventScroll: true });
}

/* ---------- Setup ---------- */

function showSetup(keepScroll = false) {
  const y = scrollY;
  const left = setup.count - setup.players.length;
  const problem = left > 0 ? `Choose ${left} more ${left === 1 ? 'friend' : 'friends'}` : '';
  const kinds = [...new Set(board({ length: 'normal', players: Array(setup.count) }))].filter(t => SQUARES[t].text);
  const choice = (name, value, label) => `<button data-set="${name}" data-value="${value}" aria-pressed="${String(setup[name]) === String(value)}">${label}</button>`;
  show(`
    <a class="home" href="../../index.html">‹ All games</a>
    <header class="brand">${ART}<div><h1 tabindex="-1">Race Around New York</h1><p>Roll the dado and be the first one home</p></div></header>
    <div class="cols">
      <section><h2>How many players?</h2>
        <div class="seg">${Array.from({ length: MAX_PLAYERS }, (_, i) => choice('count', i + 1, i + 1)).join('')}</div>
        <h2>Who are you?</h2>
        <p class="hint">Tap in the order you will play.</p>
        <div class="friends">${FRIENDS.map(f => {
          const at = setup.players.indexOf(f.id);
          return `<button data-friend="${f.id}" style="--c:${f.color}" aria-pressed="${at >= 0}">${f.figure}<b>${f.name}</b>${at >= 0 ? `<i>${at + 1}</i>` : ''}</button>`;
        }).join('')}</div>
      </section>
      <section><h2>How far have you watched?</h2>
        <p class="hint">The game never gives away a later season.</p>
        <div class="seasons">${SEASONS.map(s => `<button data-set="season" data-value="${s}" aria-label="Up to season ${s}" aria-pressed="${s === setup.season}">${s}</button>`).join('')}</div>
        <h2>How long is the race?</h2>
        <div class="seg">${Object.entries(LENGTHS).map(([k, v]) => choice('length', k, v)).join('')}</div>
        <div class="two"><div><h2>Learn English</h2><div class="seg">${choice('learn', true, 'On')}${choice('learn', false, 'Off')}</div></div>
        <div><h2>Dado speaks</h2><div class="seg">${choice('voice', true, 'On')}${choice('voice', false, 'Off')}</div></div></div>
        <p class="hint below">Learn English adds help in Spanish to the cards and the dado.</p>
        <details class="kinds"><summary>What the squares mean</summary><ul>${kinds.map(t => `<li><span class="tile" style="--t:${SQUARES[t].color}">${SQUARES[t].icon}</span><span><b>${SQUARES[t].name}</b>${SQUARES[t].text}</span></li>`).join('')}</ul></details>
      </section>
    </div>
    <footer class="bar">
      ${game ? '<button id="resume" class="second">Continue last game</button>' : ''}
      <button id="start" class="main" ${problem ? 'disabled' : ''}>${problem || 'Start the race'}</button>
    </footer>
    <aside>${offlineReady ? '<p><b>Ready to play offline.</b></p>' : ''}<p>A fan-made game. Not connected to the makers of the series.</p></aside>`, 'setup');

  const change = next => {
    const open = root.querySelector('.kinds').open;
    setup = { ...setup, ...next };
    store.set('setup', setup);
    showSetup(true);
    root.querySelector('.kinds').open = open;
  };
  on('[data-set]', b => {
    const { set, value } = b.dataset;
    if (set === 'count') change({ count: +value, players: setup.players.slice(0, +value) });
    else change({ [set]: set === 'length' ? value : JSON.parse(value) });
  });
  on('[data-friend]', b => {
    const id = b.dataset.friend;
    if (setup.players.includes(id)) change({ players: setup.players.filter(p => p !== id) });
    else change({ players: [...setup.players.slice(0, setup.count - 1), id] });
  });
  on('#resume', () => showBoard());
  on('#start', () => {
    const { players, season, length, learn, voice } = setup;
    start({ players, season, length, learn, voice });
  });
  if (keepScroll) scrollTo(0, y);
}

function start(settings) {
  game = newGame(settings);
  save();
  showBoard();
}

/* ---------- Learn English ---------- */

const helpBox = document.getElementById('help');
const listen = document.getElementById('help-listen');
listen.innerHTML = `${SPEAKER} Listen`;
listen.hidden = !canSpeak();
listen.addEventListener('click', () => speak(document.getElementById('help-word').textContent));
helpBox.addEventListener('click', e => { if (e.target === helpBox) helpBox.close('stop'); });
// An answer can have more than one word with help. They come one after the other.
let nextWords = [];
helpBox.addEventListener('cancel', () => { nextWords = []; });
helpBox.addEventListener('close', () => { if (helpBox.returnValue !== 'stop' && nextWords.length) explain(nextWords[0], nextWords.slice(1)); });

const lookUp = word => words.find(e => e.word === word) ?? cards.find(c => c.word === word && c.spanish);
function learned(word) {
  if (!game.words.includes(word)) game = { ...game, words: [...game.words, word] };
  save();
}
const helpText = pieces => pieces.map(p => typeof p === 'string' ? p : `<button class="word" data-word="${p.entry.word}">${p.text}</button>`).join('');
const cutter = card => game.settings.learn ? wordHelp(words, card) : text => [text];

// The text of an answer. Its help has a button of its own, so that a tap on the answer always chooses it.
function answerText(pieces) {
  const list = helped(pieces);
  return `<span>${pieces.map(p => p.text ?? p).join('')}</span>${list.length ? `<button class="ask" data-words="${list.join('|')}" aria-label="Help with ${list.join(' and ')}">?</button>` : ''}`;
}
const tipFor = (question, answers) => question.some(p => p.entry) ? 'Tap an underlined word for help.' : answers.flat().some(p => p.entry) ? 'Tap ? for help with a word.' : '';

function explain(word, more = []) {
  nextWords = more;
  document.getElementById('help-next').textContent = more.length ? 'Next word' : 'Got it';
  const entry = lookUp(word);
  learned(word);
  document.getElementById('help-word').textContent = entry.word;
  document.getElementById('help-meaning').textContent = `${cap(entry.meaning)}.`;
  document.getElementById('help-spanish').textContent = entry.spanish;
  helpBox.returnValue = '';
  helpBox.showModal();
}

/* ---------- The board ---------- */

function top() {
  const home = ROWS[game.settings.length] * WIDTH - 1;
  return `<div class="top"><button id="quit" aria-label="Stop the game">✕</button><ol class="scores">${game.players.map((p, i) =>
    `<li class="${i === game.turn ? 'now' : ''}" aria-label="${who(i).name}: ${squares(home - p.at)} to go">${badge(who(i), 'small')}<b>${home - p.at}</b></li>`).join('')}</ol><span class="goal">squares to go</span></div>`;
}
const bindQuit = () => on('#quit', () => {
  const d = document.getElementById('leave');
  d.returnValue = '';
  d.showModal();
});

/** The middle of a square, and a little to the side when more players stand there. */
function stand(i, at) {
  const rows = ROWS[game.settings.length];
  const { row, col } = spot(at[i]);
  const here = at.flatMap((x, n) => x === at[i] ? [n] : []);
  const n = here.indexOf(i);
  const dx = here.length === 1 ? 0 : n % 2 ? .21 : -.21;
  const dy = here.length < 3 ? 0 : n < 2 ? -.2 : .2;
  return `left:${(col + .5 + dx) / WIDTH * 100}%;top:${(rows - 1 - row + .5 + dy) / rows * 100}%;--z:${here.length === 1 ? 1 : .68}`;
}

function drawBoard(at) {
  const rows = ROWS[game.settings.length];
  const road = Array.from({ length: rows }, (_, r) => {
    const y = (rows - 1 - r) * 100 + 50;
    return r % 2 ? `L550 ${y}L50 ${y}` : `${r ? 'L' : 'M'}50 ${y}L550 ${y}`;
  }).join('');
  // An arrow between every two squares, because every second street goes back.
  const arrows = Array.from({ length: rows * WIDTH - 1 }, (_, i) => {
    const [a, b] = [spot(i), spot(i + 1)];
    const x = (a.col + b.col + 1) * 50, y = (rows * 2 - 1 - a.row - b.row) * 50;
    return `<path class="arrow" d="M-5-9 5 0-5 9" transform="translate(${x} ${y}) rotate(${b.row > a.row ? -90 : b.col > a.col ? 0 : 180})"/>`;
  }).join('');
  return `<div class="board" style="--rows:${rows}"><svg class="road" viewBox="0 0 600 ${rows * 100}" aria-hidden="true"><path d="${road}"/>${arrows}</svg>
    ${board(game.settings).map((t, i) => {
      const { row, col } = spot(i);
      return `<span class="tile ${t}" style="--t:${SQUARES[t].color};left:${(col + .5) / WIDTH * 100}%;top:${(rows - row - .5) / rows * 100}%">${SQUARES[t].icon}</span>`;
    }).join('')}
    ${game.players.map((p, i) => `<span class="token ${i === game.turn ? 'mine' : ''}" data-token="${i}" style="--c:${who(i).color};${stand(i, at)}">${who(i).figure}</span>`).join('')}</div>`;
}

// Walks the players from square to square. Stops when another screen opens.
async function walk(moves, at) {
  const mine = view;
  const settleDown = () => root.querySelectorAll('[data-token]').forEach(t => { t.style.cssText = `--c:${who(+t.dataset.token).color};${stand(+t.dataset.token, at)}`; });
  const together = moves.length > 1;
  for (const m of moves) {
    const token = root.querySelector(`[data-token="${m.who}"]`);
    token.classList.add('walking');
    while (at[m.who] !== m.to) {
      at[m.who] = together ? m.to : at[m.who] + Math.sign(m.to - at[m.who]);
      settleDown();
      token.querySelector('svg').animate?.([{ transform: 'none' }, { transform: 'translateY(-35%)' }, { transform: 'none' }], calm.matches ? 1 : 240);
      await wait(270);
      if (view !== mine) return false;
    }
    token.classList.remove('walking');
  }
  return true;
}

/**
 * The board with the dado. After a card, `moves` and `skipped` tell what still has to be shown.
 * A game that was stopped on a square goes on with that square.
 */
async function showBoard(moves = [], skipped = []) {
  const at = game.players.map(p => p.at);
  for (const m of moves) at[m.who] = m.from;
  const f = who(game.turn);
  const solo = game.players.length === 1;
  const over = game.winner !== null;
  const note = skipped.length ? `${skipped.map(i => who(i).name).join(' and ')} ${solo ? 'missed a turn.' : `${skipped.length > 1 ? 'miss' : 'misses'} this turn.`}` : '';
  show(`${top()}<div class="table">${drawBoard(at)}
    <section class="panel" style="--c:${f.color}">
      <div class="say-turn"><h2 tabindex="-1">${solo ? 'Your turn' : `${f.name}'s turn`}</h2><p class="where">${note || `You are in ${place(game.players[game.turn].at, game.settings.length)}.`}</p></div>
      <button class="dado" aria-label="Roll the dado" disabled>${DADO}</button>
      <div class="told" role="status"></div>
    </section></div>`, 'play');
  bindQuit();
  const mine = view;
  const told = root.querySelector('.told');
  if (moves.length) {
    await wait(300);
    if (view !== mine || !await walk(moves, at)) return;
  }
  if (over) { await wait(500); if (view === mine) showEnd(); return; }
  if (game.pending) return arrive(told);
  told.innerHTML = '<p class="hint">Tap or swipe the dado to roll.</p>';
  const dado = root.querySelector('.dado');
  dado.disabled = false;
  dado.classList.add('ready');

  let rolled = false;
  const roll = async () => {
    if (rolled || view !== mine) return;
    rolled = true;
    dado.classList.remove('ready');
    dado.disabled = true;
    removeEventListener('pointerup', swiped);
    const { voice, learn } = game.settings;
    if (voice) wakeVoice();
    told.innerHTML = '';
    const n = rollDado();
    const result = move(game, n);
    game = result.game; // saved at once: closing the game does not give a second try
    save();
    dado.classList.add(`to${n}`, 'rolling');
    await wait(1150);
    if (view !== mine) return;
    dado.classList.remove('rolling');
    if (voice) sayNumber(n, learn);
    told.innerHTML = `<p class="number"><b>${n}</b> ${NUMBERS[n][0]}${learn ? ` · <span lang="es">${NUMBERS[n][1]}</span>` : ''}</p>`;
    await wait(650);
    if (view !== mine || !await walk(result.moves, at)) return;
    if (game.winner !== null) { await wait(500); if (view === mine) showEnd(); return; }
    arrive(told);
  };
  // A swipe that starts on the dado can end anywhere on the screen.
  let from = null;
  const swiped = e => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 24) roll(); from = null; };
  dado.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY }; addEventListener('pointerup', swiped, { once: true }); });
  dado.addEventListener('click', roll);
}

// Shows the square for a moment. Then its card opens by itself.
async function arrive(told) {
  const mine = view;
  const s = SQUARES[game.pending.type];
  root.querySelector('.dado').hidden = true;
  root.querySelector('.where').textContent = `You are in ${place(game.players[game.turn].at, game.settings.length)}.`;
  told.innerHTML = `<p class="landed"><span class="tile" style="--t:${s.color}">${s.icon}</span><span><b>${s.name}</b>${s.text}</span></p>`;
  await new Promise(done => setTimeout(done, LOOK));
  if (view === mine) showCard();
}

/* ---------- The cards ---------- */

const known = () => ({ questions: questions.filter(q => q.season <= game.settings.season), moments: moments.filter(m => m.season <= game.settings.season) });

// Chooses the card once. After a stop, the same card comes back.
function takeCard() {
  const { type } = game.pending;
  if (game.pending.id) return;
  let id;
  if (type === 'first') id = drawPair(known().moments, game.asked).map(m => m.id);
  else {
    const list = type === 'question' ? known().questions : type === 'surprise' ? surprisesFor(surprises, game.players.length) : cards.filter(c => c.type === type);
    const ids = new Set(list.map(c => c.id));
    let used = store.get('used', []);
    if (list.every(c => used.includes(c.id))) store.set('used', used = used.filter(x => !ids.has(x)));
    id = draw(list, game.asked, used).id;
    if (type !== 'question') store.set('used', [...used, id]); // a question counts once it is answered well
  }
  game = { ...game, pending: { type, id }, asked: [...game.asked, id].flat() };
  save();
}

function finish(effect) {
  const result = settle(game, effect);
  game = result.game;
  save();
  return () => showBoard(result.moves, result.skipped);
}

function card(inner) {
  const s = SQUARES[game.pending.type];
  const f = who(game.turn);
  show(`${top()}<article class="card" style="--t:${s.color}"><p class="who">${badge(f, 'small')}<b>${f.name}</b><span class="kind">${s.icon}${s.name}</span></p>${inner}</article>`, 'play');
  bindQuit();
  on('[data-word]', b => explain(b.dataset.word));
  on('[data-words]', b => { const [first, ...more] = b.dataset.words.split('|'); explain(first, more); });
}

function showCard() {
  if (game.pending.type !== 'subway') takeCard();
  const { type, id } = game.pending;
  if (type === 'question') {
    const q = questions.find(x => x.id === id);
    const cut = cutter(q);
    choose(q.question, cut(q.question, false), shuffle(q.answers).map(a => ({ text: a, pieces: cut(a, true), right: a === q.answers[0] })), () => store.set('used', [...store.get('used', []), id]));
  } else if (type === 'first') {
    const [a, b] = id.map(x => moments.find(m => m.id === x));
    const option = m => ({ text: m.text, pieces: cutter({ id: m.id, question: m.text, answers: [] })(m.text, false), right: m === a });
    choose('Which of these came first?', ['Which of these came first?'], shuffle([a, b]).map(option));
  } else if (type === 'act' || type === 'describe') perform(cards.find(c => c.id === id));
  else if (type === 'subway') tell('The subway is here. Get in!', RIDE);
  else {
    const s = surprises.find(x => x.id === id);
    tell(s.text, s.effect);
  }
}

function choose(title, pieces, options, whenRight = () => {}) {
  const tip = game.words.length ? '' : tipFor(pieces, options.map(o => o.pieces));
  card(`<h2 tabindex="-1">${helpText(pieces)}</h2>${tip ? `<p class="tip">${tip}</p>` : ''}
    <div class="answers">${options.map((o, i) => `<div class="answer"><button data-a="${i}"></button><i>${'ABCD'[i]}</i>${answerText(o.pieces)}</div>`).join('')}</div>
    <div class="result" role="status"></div>`);
  root.querySelectorAll('[data-a]').forEach((b, i) => b.setAttribute('aria-label', `${'ABCD'[i]}: ${options[i].text}`));
  on('[data-a]', b => {
    const correct = options[+b.dataset.a].right;
    if (correct) whenRight();
    root.querySelectorAll('[data-a]').forEach(x => { x.disabled = true; if (x !== b) x.parentElement.classList.add('dim'); });
    // After a miss, the right answer stays secret, as in Six Pals.
    b.parentElement.classList.add(correct ? 'right' : 'wrong');
    b.parentElement.querySelector('i').textContent = correct ? '✓' : '✕';
    root.querySelector('.card').classList.add(correct ? 'yes' : 'no');
    done(correct ? `<b>Correct!</b> Go ${squares(BONUS)} ahead.` : '<b>Not this time.</b> You stay here.', correct ? BONUS : 0);
  });
}

function done(text, effect) {
  const f = who(game.turn);
  const next = finish(effect);
  root.querySelector('.result').innerHTML = `<div class="react">${actor(f.id, effect ? 'cheer' : 'slump')}<p>${text}</p></div><button id="next" class="main">Back to the board</button>`;
  if (effect) burst(root.querySelector('.react'), FRIENDS.map(x => x.color));
  on('#next', next);
  const b = root.querySelector('#next');
  b.focus({ preventScroll: true });
  b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

const EFFECTS = { again: 'You can roll again.', skip: 'You miss your next turn.', all: 'Everybody goes 1 square ahead.' };
function tell(text, effect) {
  const front = ahead(game);
  const means = typeof effect === 'number' ? `Go ${squares(Math.abs(effect))} ${effect > 0 ? 'ahead' : 'back'}.`
    : EFFECTS[effect] ?? (front === null ? 'You are in front already, so go 1 square ahead.' : `Change places with ${who(front).name}.`);
  card(`<div class="big-icon">${SQUARES[game.pending.type].icon}</div><h2 tabindex="-1">${helpText(cutter({ id: text, question: text, answers: [] })(text, false))}</h2>
    <p class="means">${means}</p>${game.settings.learn && canSpeak() ? `<button class="listen">${SPEAKER} Listen</button>` : ''}
    <button id="next" class="main">${effect === 'again' ? 'Roll again' : 'OK'}</button>`);
  on('.listen', () => speak(text));
  on('#next', () => finish(effect)());
}

/** Act or describe: only the player looks at the card, and the others guess. */
function perform(c) {
  const act = c.type === 'act';
  const f = who(game.turn);
  card(`<h2 tabindex="-1">Only ${f.name} may look!</h2>
    <p class="rule">${act ? 'Act out what is on the card. Do not talk.' : 'Explain what is on the card in English. Do not say the word.'} The others guess.</p>
    <button id="look" class="main">Show my card</button>`);
  on('#look', () => {
    const { learn } = game.settings;
    if (learn && c.spanish) learned(c.word);
    card(`<div class="secret"><h2 tabindex="-1">${c.word}</h2>${learn ? `<p>${cap(c.meaning)}.</p>${c.spanish ? `<p class="es" lang="es">${c.spanish}</p>` : ''}` : ''}</div>
      <button id="hide" class="second">Hide the card</button>
      <div class="time"><i></i></div>
      <div class="result"><p class="clock" role="status">Did they guess it?</p><div class="two"><button id="no" class="second">No</button><button id="yes" class="main">Yes!</button></div></div>`);
    on('#hide', b => { b.textContent = root.querySelector('.secret').classList.toggle('hidden') ? 'Show the card' : 'Hide the card'; });
    const end = yes => {
      clearInterval(ticker);
      root.querySelector('.time').remove();
      root.querySelector('#hide').remove();
      root.querySelector('.secret').classList.remove('hidden');
      done(yes ? `<b>Well done!</b> Go ${squares(BONUS)} ahead.` : '<b>Nice try!</b> You stay here.', yes ? BONUS : 0);
    };
    on('#yes', () => end(true));
    on('#no', () => end(false));
    const began = Date.now();
    const bar = root.querySelector('.time i');
    ticker = setInterval(() => {
      const left = CLOCK - (Date.now() - began) / 1000;
      bar.style.width = `${Math.max(0, left / CLOCK * 100)}%`;
      bar.classList.toggle('low', left < 10);
      if (left <= 0) {
        clearInterval(ticker);
        root.querySelector('.clock').textContent = 'Time is up! Did they guess it?';
      }
    }, 200);
  });
}

/* ---------- The end ---------- */

function showEnd() {
  const solo = game.players.length === 1;
  const w = game.players[game.winner];
  const f = friend(w.friend);
  const again = game.settings;
  const home = ROWS[again.length] * WIDTH - 1;
  let text;
  if (solo) {
    const best = store.get('best', {});
    const record = best[again.length] === undefined || w.turns < best[again.length];
    if (record) store.set('best', { ...best, [again.length]: w.turns });
    text = `<p class="big">Home in ${w.turns} ${w.turns === 1 ? 'turn' : 'turns'}</p><p>${record ? 'Your best race so far!' : `Your best is ${best[again.length]}. Try to beat it!`}</p>`;
  } else {
    const rank = [...game.players].sort((a, b) => b.at - a.at);
    text = `<ol class="final">${rank.map(p => { const x = friend(p.friend); return `<li>${badge(x, 'small')}<b>${x.name}</b><span>${p.at === home ? 'Home' : `${home - p.at} to go`}</span></li>`; }).join('')}</ol>`;
  }
  const list = again.learn ? game.words.map(lookUp).filter(Boolean) : [];
  const bits = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${FRIENDS[i % 6].color};animation-delay:${(i % 9) * .22}s"></i>`).join('');
  show(`<div class="confetti" aria-hidden="true">${bits}</div>
    <div class="end" style="--c:${f.color}">${badge(f, 'huge')}<h1 tabindex="-1">${solo ? 'You are home!' : `${f.name} is home first!`}</h1>${text}
    <button id="again" class="main">Race again</button><button id="change" class="second">Change the setup</button>
    ${list.length ? `<section class="learned"><h2>Your words from this game</h2>
      <ul>${list.map(e => `<li><b>${e.word}</b> <span lang="es">${e.spanish}</span><small>${cap(e.meaning)}.</small></li>`).join('')}</ul>
      ${pairsFor(list).length > 1 ? '<button id="practice" class="second">Practice: find the pairs</button>' : ''}</section><section id="match" class="learned"></section>` : ''}</div>`, 'over');
  game = null;
  save();
  on('#again', () => start(again));
  on('#change', () => showSetup());
  on('#practice', b => {
    const box = root.querySelector('#match');
    startMatch(box, list);
    box.scrollIntoView({ behavior: 'smooth' });
    b.textContent = 'Practice again';
  });
}

/* ---------- Start and offline ---------- */

document.getElementById('leave').addEventListener('close', e => { if (e.target.returnValue === 'stop') showSetup(); });

try {
  const load = async file => {
    const r = await fetch(file);
    if (!r.ok) throw new Error(`${file} did not load`);
    return r.text();
  };
  const [c, s, m, ...rest] = await Promise.all(['data/cards.txt', 'data/surprises.txt', '../what-happened-first/data/moments.txt', 'data/words.txt', '../what-happened-first/data/words.txt', '../six-pals/data/words.txt',
    ...SEASONS.map(n => `../six-pals/data/season-${String(n).padStart(2, '0')}.txt`)].map(load));
  cards = parseCards(c);
  surprises = parseSurprises(s);
  moments = parseMoments(m);
  const seen = new Set(); // the first help for a word wins
  words = rest.slice(0, 3).flatMap(parseWords).filter(e => !seen.has(e.word) && seen.add(e.word));
  questions = rest.slice(3).flatMap((text, i) => parseSeason(text, i + 1));
  showSetup();
} catch {
  root.innerHTML = '<p class="fail">The game did not load. Check your connection and open it again.</p>';
}
startOffline(() => {
  offlineReady = true;
  if (root.className === 'setup') showSetup(true);
});
