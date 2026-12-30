// The screens. The rules live in game.js.
import { MAX_PLAYERS, parseSeason, pool, shuffle, pickQuestion, newGame, currentPlayer, answer, offerSteal, settleSteal } from './game.js';
import { FRIENDS, friend, LOGO } from './friends.js';
import { parseWords, wordHelp, helped } from './words.js';
import { startMatch, pairsFor } from './match.js';
import { startOffline, installed } from '../../../shared/offline.js';
import { actor, race, burst } from '../../../shared/cast.js';
import { canSpeak, speak, SPEAKER } from '../../../shared/speak.js';

const SEASONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TIMERS = [0, 15, 30, 60];
const MISSED_COME_BACK = true; // may a missed question return in a later game?
const root = document.getElementById('app');
const cap = s => s[0].toUpperCase() + s.slice(1);

// Saved on this device only. The game still works when saving is not possible.
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('sixpals.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('sixpals.' + key, JSON.stringify(value)); } catch { /* full or blocked */ } },
};

let questions = [];
let words = [];
let setup = { count: 2, players: [], seasons: [1], target: 10, timer: 0, learn: true, ...store.get('setup', {}) };
delete setup.level; // saved by the first version, which let you choose one
let game = store.get('game', null);
let last = null; // what just happened, for the race: { scores, missed }
let ticker = null;
let offlineReady = false;

function show(html, screen) {
  clearInterval(ticker);
  root.className = screen;
  root.innerHTML = html;
  scrollTo(0, 0);
  root.querySelector('h1,h2')?.focus({ preventScroll: true });
}
const on = (selector, fn) => root.querySelectorAll(selector).forEach(el => el.addEventListener('click', () => fn(el)));
const badge = (f, size) => `<span class="badge ${size}" style="--c:${f.color}">${size === 'huge' ? f.figure : f.icon}</span>`;

/* ---------- Setup ---------- */

function setupProblem() {
  if (setup.players.length < setup.count) {
    const left = setup.count - setup.players.length;
    return `Choose ${left} more ${left === 1 ? 'friend' : 'friends'}`;
  }
  return setup.seasons.length ? '' : 'Choose at least one season';
}

function poolNote() {
  const n = pool(questions, setup).length;
  if (!n) return '';
  const tight = n < setup.count * setup.target * 1.5;
  return `${n} questions in this game.${tight ? ' Some may come back in a long game. Add seasons for more.' : ''}`;
}

function showSetup(keepScroll = false) {
  const y = scrollY;
  const problem = setupProblem();
  show(`
    <a class="home" href="../../index.html">‹ All games</a>
    <header class="brand">${LOGO}<div><h1 tabindex="-1">Six Pals</h1><p>The family trivia game about the TV series Friends</p></div></header>
    <div class="cols">
      <section><h2>How many players?</h2>
        <div class="seg">${Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map(n =>
          `<button data-count="${n}" aria-pressed="${n === setup.count}">${n}</button>`).join('')}</div>
        <h2>Who are you?</h2>
        <p class="hint">Tap in the order you will play.</p>
        <div class="friends">${FRIENDS.map(f => {
          const at = setup.players.indexOf(f.id);
          return `<button data-friend="${f.id}" style="--c:${f.color}" aria-pressed="${at >= 0}">${f.figure}<b>${f.name}</b>${at >= 0 ? `<i>${at + 1}</i>` : ''}</button>`;
        }).join('')}</div>
      </section>
      <section><h2>Which seasons have you seen?</h2>
        <p class="hint">Questions never give away a later season than the ones you choose.</p>
        <div class="seasons">${SEASONS.map(s => `<button data-season="${s}" aria-label="Season ${s}" aria-pressed="${setup.seasons.includes(s)}">${s}</button>`).join('')}</div>
        <div class="quick"><button data-all="1">All</button><button data-all="0">None</button></div>
        <div class="pair">
          <div><h2>Points to win</h2><div class="step"><button data-step="-1" aria-label="Fewer points">−</button><output>${setup.target}</output><button data-step="1" aria-label="More points">+</button></div></div>
          <div><h2>Timer</h2><div class="seg">${TIMERS.map(t => `<button data-timer="${t}" aria-pressed="${t === setup.timer}">${t ? t + 's' : 'Off'}</button>`).join('')}</div></div>
        </div>
        <h2>Learn English</h2>
        <p class="hint">Tap an underlined word to see what it means, also in Spanish.</p>
        <div class="seg"><button data-learn="1" aria-pressed="${setup.learn}">On</button><button data-learn="0" aria-pressed="${!setup.learn}">Off</button></div>
      </section>
    </div>
    <footer class="bar">
      ${game ? '<button id="resume" class="second">Continue last game</button>' : ''}
      <button id="start" class="main" ${problem ? 'disabled' : ''}>${problem || 'Start the game'}</button>
      <p class="hint">${poolNote()}</p>
    </footer>
    <aside>${offlineReady ? '<p><b>Ready to play offline.</b></p>' : ''}
      ${installed() ? '' : '<p>On iPhone or iPad: open this page in Safari, tap Share, then Add to Home Screen. Open it there once while you are online.</p>'}
      <p>A fan-made game. Not connected to the makers of the series.</p></aside>`, 'setup');

  const change = patch => { setup = { ...setup, ...patch }; store.set('setup', setup); showSetup(true); };
  on('[data-count]', b => { const count = +b.dataset.count; change({ count, players: setup.players.slice(0, count) }); });
  on('[data-friend]', b => {
    const id = b.dataset.friend;
    if (setup.players.includes(id)) change({ players: setup.players.filter(p => p !== id) });
    else if (setup.players.length < setup.count) change({ players: [...setup.players, id] });
    else change({ players: [...setup.players.slice(0, -1), id] });
  });
  on('[data-season]', b => {
    const s = +b.dataset.season;
    change({ seasons: setup.seasons.includes(s) ? setup.seasons.filter(x => x !== s) : [...setup.seasons, s].sort((a, z) => a - z) });
  });
  on('[data-all]', b => change({ seasons: b.dataset.all === '1' ? [...SEASONS] : [] }));
  on('[data-learn]', b => change({ learn: b.dataset.learn === '1' }));
  on('[data-timer]', b => change({ timer: +b.dataset.timer }));
  on('[data-step]', b => change({ target: Math.min(50, Math.max(1, setup.target + +b.dataset.step)) }));
  on('#resume', () => { last = null; nextTurn(); });
  on('#start', () => {
    const { players, seasons, target, timer, learn } = setup;
    game = newGame({ players, seasons, target, timer, learn });
    store.set('game', game);
    last = null;
    nextTurn();
  });
  if (keepScroll) scrollTo(0, y);
}

/* ---------- Learn English ---------- */

const helpBox = document.getElementById('help');
const listen = document.getElementById('help-listen');
listen.innerHTML = `${SPEAKER} Listen`;
listen.hidden = !canSpeak();
listen.addEventListener('click', () => speak(document.getElementById('help-word').textContent));
const learning = () => game.settings.learn ?? setup.learn;
const tapped = list => (list ?? []).map(w => words.find(e => e.word === w)).filter(Boolean);

// The text of a question or answer, with a button for each word that has help.
function helpText(pieces) {
  return pieces.map(p => typeof p === 'string' ? p : `<button class="word" data-word="${p.entry.word}">${p.text}</button>`).join('');
}

// The text of an answer. Its help has a button of its own, so that a tap on the answer always chooses it.
function answerText(pieces) {
  const list = helped(pieces);
  return `<span>${pieces.map(p => p.text ?? p).join('')}</span>${list.length ? `<button class="ask" data-words="${list.join('|')}" aria-label="Help with ${list.join(' and ')}">?</button>` : ''}`;
}
const tipFor = (question, answers) => question.some(p => p.entry) ? 'Tap an underlined word for help.' : answers.flat().some(p => p.entry) ? 'Tap ? for help with a word.' : '';

function explain(word, more = []) {
  nextWords = more;
  document.getElementById('help-next').textContent = more.length ? 'Next word' : 'Got it';
  const entry = words.find(e => e.word === word);
  if (!(game.words ?? []).includes(word)) {
    game = { ...game, words: [...(game.words ?? []), word] };
    store.set('game', game);
  }
  document.getElementById('help-word').textContent = entry.word;
  document.getElementById('help-meaning').textContent = `${cap(entry.meaning)}.`;
  document.getElementById('help-spanish').textContent = entry.spanish;
  helpBox.returnValue = '';
  helpBox.showModal();
}
helpBox.addEventListener('click', e => { if (e.target === helpBox) helpBox.close('stop'); });
// An answer can have more than one word with help. They come one after the other.
let nextWords = [];
helpBox.addEventListener('cancel', () => { nextWords = []; });
helpBox.addEventListener('close', () => { if (helpBox.returnValue !== 'stop' && nextWords.length) explain(nextWords[0], nextWords.slice(1)); });

/* ---------- Playing ---------- */

function scores(now = currentPlayer(game)) {
  return `<div class="top"><button id="quit" aria-label="Stop the game">✕</button><ol class="scores">${game.players.map((p, i) => {
    const f = friend(p.friend);
    return `<li class="${i === now ? 'now' : ''} ${game.order.includes(i) ? '' : 'out'}" aria-label="${f.name}: ${p.score} points">${badge(f, 'small')}<b>${p.score}</b></li>`;
  }).join('')}</ol><span class="goal">First to ${game.settings.target}</span></div>`;
}

function raceTop() {
  return `<div class="top"><button id="quit" aria-label="Stop the game">✕</button><h1>The race to ${game.settings.target}</h1><span class="goal"></span></div>${race(game, last, currentPlayer(game))}`;
}

function banner() {
  if (game.players.length === 1) return '';
  if (game.phase === 'final') return '<p class="banner">Final round! Everyone finishes their turn.</p>';
  if (game.phase === 'sudden') return '<p class="banner">It is a tie! Sudden death: a wrong answer can put you out.</p>';
  return '';
}

function bindQuit() {
  on('#quit', () => {
    const d = document.getElementById('leave');
    d.returnValue = '';
    d.showModal();
  });
}

function nextTurn() {
  if (game.phase === 'over') return showEnd();
  if (game.steal) { // stopped in the middle of a steal
    const q = questions.find(x => x.id === game.steal.question);
    if (q) return play(q, game.steal.options, true);
    game = settleSteal(game, false);
  }
  if (game.players.length === 1) return ask();
  const f = friend(game.players[currentPlayer(game)].friend);
  show(`${raceTop()}${banner()}
    <div class="pass" style="--c:${f.color}"><p>Pass the device to</p>${badge(f, 'huge')}<h2 tabindex="-1">${f.name}</h2>
    <button id="ready" class="main">I'm ready</button></div>`, 'play');
  bindQuit();
  on('#ready', ask);
}

function ask() {
  const picked = pickQuestion(pool(questions, game.settings), store.get('used', []), game.asked);
  const q = picked.question;
  store.set('used', picked.used);
  game = { ...game, asked: [...game.asked, q.id] };
  store.set('game', game);

  play(q, shuffle(q.answers));
}

/** Show a question to the player who has the turn, or to the one who steals it. */
function play(q, options, stealing = false) {
  const { by, tried } = stealing ? game.steal : { by: currentPlayer(game) };
  const f = friend(game.players[by].friend);
  const solo = game.players.length === 1;
  const right = q.answers[0];
  let done = false;
  const cut = learning() ? wordHelp(words, q) : text => [text];
  const card = { question: cut(q.question, false), options: options.map(o => cut(o, true)) };
  const hint = game.words?.length ? '' : tipFor(card.question, card.options);
  show(`${solo ? raceTop() : scores(by)}${banner()}
    <article class="card">
      <p class="who">${badge(f, 'small')}<b>${f.name}</b><span>${stealing ? 'Steal for 1 point' : `Season ${q.season} · ${cap(q.level)}`}</span></p>
      ${game.settings.timer ? '<div class="time"><i></i></div>' : ''}
      <h2 tabindex="-1">${helpText(card.question)}</h2>
      ${hint ? `<p class="tip">${hint}</p>` : ''}
      <div class="answers">${card.options.map((o, i) => `<div class="answer ${stealing && options[i] === tried ? 'tried' : ''}"><button data-a="${i}" ${stealing && options[i] === tried ? 'disabled' : ''} aria-label="${'ABCD'[i]}: ${options[i]}"></button><i>${'ABCD'[i]}</i>${answerText(o)}</div>`).join('')}</div>
    </article>
    <footer class="bar result" role="status"></footer>`, 'play');
  bindQuit();

  const finish = chosen => {
    if (done) return;
    done = true;
    clearInterval(ticker);
    const correct = chosen === right;
    if (correct || !MISSED_COME_BACK) store.set('used', [...new Set([...store.get('used', []), q.id])]);
    const scoresBefore = game.players.map(p => p.score);
    const missed = stealing || !correct ? currentPlayer(game) : null;
    const offer = stealing || correct ? null : offerSteal(game, q.id, chosen, options);
    game = offer ?? (stealing ? settleSteal(game, correct) : answer(game, correct));
    store.set('game', game);
    last = { scores: scoresBefore, missed };
    root.querySelectorAll('[data-a]').forEach(b => {
      const o = options[+b.dataset.a];
      const row = b.parentElement;
      if (row.classList.contains('tried')) return;
      b.disabled = true;
      // After a miss, the right answer stays secret: only the chosen button changes.
      if (correct && o === right) { row.classList.add('right'); row.querySelector('i').textContent = '✓'; }
      else if (o === chosen) { row.classList.add('wrong'); row.querySelector('i').textContent = '✕'; }
      else row.classList.add('dim');
    });
    const say = correct ? (stealing ? 'Stolen! One point for you.' : 'Correct!') : chosen === null ? "Time's up." : stealing ? 'No steal this time.' : 'Not this time.';
    const thief = offer && friend(game.players[offer.steal.by].friend);
    root.querySelector('.result').innerHTML = `<div class="react">${actor(f.id, correct ? 'cheer' : 'slump')}<p><b>${say}</b> <span>Season ${q.season}, episode ${q.episode}</span>${offer ? `<b class="thief">${thief.name}, can you steal it?</b>` : ''}</p>${offer ? actor(thief.id, 'wait') : ''}</div>
      ${offer ? `<div class="choice"><button id="skip" class="second">No, thanks</button><button id="next" class="main">Steal it</button></div>`
      : `<button id="next" class="main">${game.phase === 'over' ? 'See the result' : 'Next'}</button>`}`;
    root.querySelector('.card').classList.add(correct ? 'yes' : 'no');
    if (correct) {
      const box = root.querySelector('.react');
      box.style.position = 'relative';
      burst(box, FRIENDS.map(x => x.color));
    }
    on('#next', offer ? () => play(q, options, true) : nextTurn);
    on('#skip', () => { game = settleSteal(game, false); store.set('game', game); nextTurn(); });
    // In a game alone there is no screen between the turns, so the race moves here.
    if (solo) root.querySelector('.race').outerHTML = race(game, last, 0);
    root.querySelector('#next').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'smooth' }); // the question stays in view, above the bar
  };
  on('[data-a]', b => finish(options[+b.dataset.a]));
  on('[data-word]', b => explain(b.dataset.word));
  on('[data-words]', b => { const [first, ...more] = b.dataset.words.split('|'); explain(first, more); });

  if (game.settings.timer) {
    const total = game.settings.timer * 1000;
    let left = total;
    let seen = Date.now();
    const barEl = root.querySelector('.time i');
    ticker = setInterval(() => {
      const now = Date.now();
      if (!helpBox.open) left -= now - seen; // the clock waits while you read
      seen = now;
      barEl.style.width = Math.max(0, left / total * 100) + '%';
      barEl.classList.toggle('low', left < 5000);
      if (left <= 0) finish(null);
    }, 100);
  }
}

/* ---------- The end ---------- */

function showEnd() {
  const solo = game.players.length === 1;
  const w = game.players[game.winner];
  const f = friend(w.friend);
  let text;
  if (solo) {
    const s = game.settings;
    const key = `${s.level ?? 'mixed'}-${s.target}`;
    const best = store.get('best', {});
    const record = best[key] === undefined || w.mistakes < best[key];
    if (record) store.set('best', { ...best, [key]: w.mistakes });
    text = `<p class="big">${s.target} points with ${w.mistakes} ${w.mistakes === 1 ? 'mistake' : 'mistakes'}</p>
      <p>${record ? 'Your best result so far!' : `Your best is ${best[key]}. Try to beat it!`}</p>`;
  } else {
    const rank = game.players.map((p, i) => ({ ...p, i })).sort((a, b) => (b.i === game.winner) - (a.i === game.winner) || b.score - a.score);
    text = `<ol class="final">${rank.map(p => { const x = friend(p.friend); return `<li>${badge(x, 'small')}<b>${x.name}</b>${p.steals ? `<small>${p.steals} ${p.steals === 1 ? 'steal' : 'steals'}</small>` : ''}<span>${p.score}</span></li>`; }).join('')}</ol>`;
  }
  const bits = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${FRIENDS[i % 6].color};animation-delay:${(i % 9) * .22}s"></i>`).join('');
  const again = game.settings;
  const learned = learning() ? tapped(game.words) : [];
  show(`<div class="confetti" aria-hidden="true">${bits}</div>
    <div class="end" style="--c:${f.color}">${badge(f, 'huge')}<h1 tabindex="-1">${solo ? 'You did it!' : `${f.name} wins!`}</h1>${text}
    <button id="again" class="main">Play again</button><button id="change" class="second">Change the setup</button>
    ${learned.length ? `<section class="learned"><h2>Your words from this game</h2>
      <ul>${learned.map(e => `<li><b>${e.word}</b> <span lang="es">${e.spanish}</span><small>${cap(e.meaning)}.</small></li>`).join('')}</ul>
      ${pairsFor(learned).length > 1 ? '<button id="practice" class="second">Practice: find the pairs</button>' : ''}</section><section id="match" class="learned"></section>` : ''}</div>`, 'over');
  game = null;
  store.set('game', null);
  on('#again', () => { last = null; game = newGame(again); store.set('game', game); nextTurn(); });
  on('#change', () => showSetup());
  on('#practice', () => {
    const box = root.querySelector('#match');
    startMatch(box, learned);
    box.scrollIntoView({ behavior: 'smooth' });
    root.querySelector('#practice').textContent = 'Practice again';
  });
}

/* ---------- Start and offline ---------- */

document.getElementById('leave').addEventListener('close', e => { if (e.target.returnValue === 'stop') showSetup(); });

try {
  questions = (await Promise.all(SEASONS.map(async s => {
    const r = await fetch(`data/season-${String(s).padStart(2, '0')}.txt`);
    if (!r.ok) throw new Error(`Season ${s} did not load`);
    return parseSeason(await r.text(), s);
  }))).flat();
  const w = await fetch('data/words.txt');
  if (!w.ok) throw new Error('The words did not load');
  words = parseWords(await w.text());
  showSetup();
} catch {
  root.innerHTML = '<p class="fail">The questions did not load. Check your connection and open the game again.</p>';
}
startOffline(() => {
  offlineReady = true;
  if (root.className === 'setup') showSetup(true);
});
