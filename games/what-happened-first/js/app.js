// The screens. The rules live in game.js, and the players come from Six Pals.
import { parseMoments, open, when, newGame, deal, put, canBet, currentPlayer } from './game.js';
import { ART } from './art.js';
import { picture } from './pictures.js';
import { MAX_PLAYERS } from '../../six-pals/js/game.js';
import { FRIENDS, friend } from '../../six-pals/js/friends.js';
import { parseWords, wordHelp } from '../../six-pals/js/words.js';
import { startMatch, pairsFor } from '../../six-pals/js/match.js';
import { startOffline } from '../../../shared/offline.js';
import { actor, race, burst } from '../../../shared/cast.js';
import { canSpeak, speak, SPEAKER } from '../../../shared/speak.js';

const SEASONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TARGETS = [3, 5, 7, 10];
const root = document.getElementById('app');
const cap = s => s[0].toUpperCase() + s.slice(1);

// Saved on this device only. The game still works when saving is not possible.
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = {
  get: (key, fallback) => read('whathappened.' + key, fallback),
  set(key, value) { try { localStorage.setItem('whathappened.' + key, JSON.stringify(value)); } catch { /* full or blocked */ } },
};

let moments = [];
let words = [];
// The first time, start from the players and seasons chosen in the other games.
const six = read('sixpals.setup', {});
let setup = {
  count: six.count ?? 2, players: six.players ?? [], target: 5, learn: true,
  season: read('grouphug.season', null) ?? Math.max(1, ...(six.seasons ?? [])), ...store.get('setup', {}),
};
let game = store.get('game', null);
let last = null; // what just happened, for the race: { scores, missed }
let offlineReady = false;

const save = () => store.set('game', game);
const find = id => moments.find(m => m.id === id);
const on = (selector, fn) => root.querySelectorAll(selector).forEach(el => el.addEventListener('click', () => fn(el)));
const badge = (f, size) => `<span class="badge ${size}" style="--c:${f.color}">${size === 'huge' ? f.figure : f.icon}</span>`;
const placed = (m, extra = '') => `<li class="placed ${extra}" data-id="${m.id}"><div class="print">${picture(m.picture)}<p><span>${m.text}</span><small>${when(m)}</small></p></div></li>`;

function show(html, screen) {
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
  show(`
    <a class="home" href="../../index.html">‹ All games</a>
    <header class="brand">${ART}<div><h1 tabindex="-1">What Happened First?</h1><p>Put moments from the series in the right order</p></div></header>
    <div class="cols">
      <section><h2>How many players?</h2>
        <div class="seg">${Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map(n =>
          `<button data-count="${n}" aria-pressed="${n === setup.count}">${n}</button>`).join('')}</div>
        <p class="hint">Do you want to play as one team? Choose 1.</p>
        <h2>Who are you?</h2>
        <p class="hint">Tap in the order you will play.</p>
        <div class="friends">${FRIENDS.map(f => {
          const at = setup.players.indexOf(f.id);
          return `<button data-friend="${f.id}" style="--c:${f.color}" aria-pressed="${at >= 0}">${f.figure}<b>${f.name}</b>${at >= 0 ? `<i>${at + 1}</i>` : ''}</button>`;
        }).join('')}</div>
      </section>
      <section><h2>How far have you watched?</h2>
        <p class="hint">The game never gives away a later season.</p>
        <div class="seasons">${SEASONS.map(s => `<button data-season="${s}" aria-label="Up to season ${s}" aria-pressed="${s === setup.season}">${s}</button>`).join('')}</div>
        <h2>Moments to win</h2>
        <div class="seg">${TARGETS.map(t => `<button data-target="${t}" aria-pressed="${t === setup.target}">${t}</button>`).join('')}</div>
        <h2>Learn English</h2>
        <p class="hint">Tap an underlined word to see what it means, also in Spanish.</p>
        <div class="seg"><button data-learn="1" aria-pressed="${setup.learn}">On</button><button data-learn="0" aria-pressed="${!setup.learn}">Off</button></div>
      </section>
    </div>
    <footer class="bar">
      ${game ? '<button id="resume" class="second">Continue last game</button>' : ''}
      <button id="start" class="main" ${problem ? 'disabled' : ''}>${problem || 'Start the game'}</button>
      <p class="hint">${open(moments, setup.season).length} moments in this game</p>
    </footer>
    <aside>${offlineReady ? '<p><b>Ready to play offline.</b></p>' : ''}<p>A fan-made game. Not connected to the makers of the series.</p></aside>`, 'setup');

  const change = next => { setup = { ...setup, ...next }; store.set('setup', setup); showSetup(true); };
  on('[data-count]', b => change({ count: +b.dataset.count, players: setup.players.slice(0, +b.dataset.count) }));
  on('[data-friend]', b => {
    const id = b.dataset.friend;
    if (setup.players.includes(id)) change({ players: setup.players.filter(p => p !== id) });
    else change({ players: [...setup.players.slice(0, setup.count - 1), id] });
  });
  on('[data-season]', b => change({ season: +b.dataset.season }));
  on('[data-target]', b => change({ target: +b.dataset.target }));
  on('[data-learn]', b => change({ learn: b.dataset.learn === '1' }));
  on('#resume', () => { last = null; nextTurn(); });
  on('#start', () => {
    const { players, season, target, learn } = setup;
    start({ players, season, target, learn });
  });
  if (keepScroll) scrollTo(0, y);
}

function start(settings) {
  last = null;
  game = newGame(settings, moments);
  save();
  nextTurn();
}

/* ---------- Learn English ---------- */

const helpBox = document.getElementById('help');
const listen = document.getElementById('help-listen');
listen.innerHTML = `${SPEAKER} Listen`;
listen.hidden = !canSpeak();
listen.addEventListener('click', () => speak(document.getElementById('help-word').textContent));
helpBox.addEventListener('click', e => { if (e.target === helpBox) helpBox.close(); });

function helpText(m) {
  if (!game.settings.learn) return m.text;
  return wordHelp(words, { id: m.id, question: m.text, answers: [] })(m.text, false)
    .map(p => typeof p === 'string' ? p : `<button class="word" data-word="${p.entry.word}">${p.text}</button>`).join('');
}

function explain(word) {
  const entry = words.find(e => e.word === word);
  if (!(game.words ?? []).includes(word)) {
    game = { ...game, words: [...(game.words ?? []), word] };
    save();
  }
  document.getElementById('help-word').textContent = entry.word;
  document.getElementById('help-meaning').textContent = `${cap(entry.meaning)}.`;
  document.getElementById('help-spanish').textContent = entry.spanish;
  helpBox.showModal();
}

/* ---------- Playing ---------- */

function top(racing = false) {
  const now = currentPlayer(game);
  const text = game.players.length === 1 ? ''
    : game.phase === 'final' ? 'Final round! Everyone finishes their turn.'
    : game.phase === 'sudden' ? 'It is a tie! Sudden death: a wrong place can put you out.' : '';
  return `<div class="top"><button id="quit" aria-label="Stop the game">✕</button>${racing ? `<h1>The race to ${game.settings.target}</h1>` : `<ol class="scores">${game.players.map((p, i) => {
    const f = friend(p.friend);
    return `<li class="${i === now ? 'now' : ''} ${game.order.includes(i) ? '' : 'out'}" aria-label="${f.name}: ${p.score} points">${badge(f, 'small')}<b>${p.score}</b></li>`;
  }).join('')}</ol>`}<span class="goal">${racing ? '' : `First to ${game.settings.target}`}</span></div>${racing ? race(game, last, now) : ''}${text ? `<p class="banner">${text}</p>` : ''}`;
}

const bindQuit = () => on('#quit', () => {
  const d = document.getElementById('leave');
  d.returnValue = '';
  d.showModal();
});

function nextTurn() {
  if (game.phase === 'over') return showEnd();
  if (game.players.length === 1) return ask();
  const f = friend(game.players[currentPlayer(game)].friend);
  show(`${top(true)}
    <div class="pass" style="--c:${f.color}"><p>Pass the device to</p>${badge(f, 'huge')}<h2 tabindex="-1">${f.name}</h2>
    <button id="ready" class="main">I'm ready</button></div>`, 'play');
  bindQuit();
  on('#ready', ask);
}

function ask() {
  if (!game.card) { // after a stop, the same moment comes back
    const dealt = deal(game, moments, store.get('used', []));
    game = dealt.game;
    store.set('used', dealt.used);
    save();
  }
  const who = currentPlayer(game);
  const f = friend(game.players[who].friend);
  const m = find(game.card);
  const line = game.lines[who].map(find);
  const learn = game.settings.learn;
  const name = i => line.length === 1 ? (i ? 'After this' : 'Before this') : i === 0 ? 'Before all of these' : i === line.length ? 'After all of these' : 'In between';
  const label = i => i === 0 ? `Before: ${line[0].text}` : i === line.length ? `After: ${line.at(-1).text}` : `Between: ${line[i - 1].text} And: ${line[i].text}`;
  const gap = i => `<li><button class="gap" data-gap="${i}" aria-pressed="false" aria-label="${label(i)}">${name(i)}</button></li>`;
  const text = helpText(m);
  const bets = canBet(game);
  show(`${top(game.players.length === 1)}
    <article class="moment">
      <p class="who">${badge(f, 'small')}<b>When did this happen?</b>${learn && canSpeak() ? `<button class="say" aria-label="Listen">${SPEAKER}</button>` : ''}</p>
      <div class="print">${picture(m.picture)}<h2 tabindex="-1">${text}</h2></div>
      ${text !== m.text && !game.words?.length ? '<p class="tip">Tap an underlined word for help.</p>' : ''}
    </article>
    <p class="ends"><span>↑ Earlier</span></p>
    <ol class="line">${gap(0)}${line.map((x, i) => placed(x) + gap(i + 1)).join('')}</ol>
    <p class="ends"><span>↓ Later</span></p>
    <footer class="bar"><div class="react">${actor(f.id, 'wait')}<p class="result" role="status">${bets ? 'Are you sure? Bet a moment!' : 'Where does it go?'}</p></div>
      <div class="checks"><button id="check" class="main" disabled>Choose a place</button>${bets ? '<button id="bet" class="main" hidden>I\'m sure!<small>Right: +2 · Wrong: −1</small></button>' : ''}</div></footer>`, 'play');
  bindQuit();
  on('.say', () => speak(m.text));
  on('[data-word]', b => explain(b.dataset.word));

  let place = null;
  const check = root.querySelector('#check');
  on('[data-gap]', b => {
    place = +b.dataset.gap;
    root.querySelectorAll('[data-gap]').forEach(x => {
      const chosen = x === b;
      x.setAttribute('aria-pressed', chosen);
      x.textContent = chosen ? 'Here!' : name(+x.dataset.gap);
    });
    check.disabled = false;
    check.innerHTML = bets ? 'Check<small>Right: +1</small>' : 'Check';
    if (bets) root.querySelector('#bet').hidden = false;
  });
  const settle = bet => {
    const scores = game.players.map(p => p.score);
    const { correct, bonus, lost, game: after } = put(game, moments, place, { bet, used: store.get('used', []) });
    last = { scores, missed: correct ? null : who };
    game = after;
    save();
    const chosen = root.querySelector(`[data-gap="${place}"]`);
    root.querySelectorAll('[data-gap]').forEach(x => { x.disabled = true; if (x !== chosen) x.parentElement.classList.add('shut'); });
    if (correct) {
      store.set('used', [...new Set([...store.get('used', []), m.id, ...(bonus ? [bonus] : [])])]);
      chosen.parentElement.outerHTML = placed(m, 'new');
      if (bonus) { // the extra moment hangs itself in its own place
        const mine = after.lines[who];
        const html = placed(find(bonus), 'new extra');
        const before = root.querySelector(`.placed[data-id="${mine[mine.indexOf(bonus) + 1]}"]`);
        if (before) before.insertAdjacentHTML('beforebegin', html);
        else root.querySelector('.line').insertAdjacentHTML('beforeend', html);
      }
    } else {
      // The right place stays secret, because this moment can come back later.
      chosen.classList.add('wrong');
      chosen.textContent = 'Not here';
      if (lost) root.querySelector(`.placed[data-id="${lost}"]`).classList.add('lost');
    }
    root.querySelector('.moment').classList.add('gone');
    root.querySelector('.result').innerHTML = bonus ? '<b>Yes! You win the bet.</b> Here is an extra moment.'
      : correct ? '<b>Yes! It stays in your line.</b>'
      : lost ? '<b>Oh no, you lose the bet.</b> One moment falls off your line. The right place stays secret.'
      : '<b>Not this time.</b> The right place stays secret.';
    const react = root.querySelector('.react');
    react.querySelector('.actor').outerHTML = actor(f.id, correct ? 'cheer' : 'slump');
    if (correct) burst(react, FRIENDS.map(x => x.color));
    // In a game alone there is no screen between the turns, so the race moves here.
    if (game.players.length === 1) root.querySelector('.race').outerHTML = race(game, last, 0);
    const next = document.createElement('button');
    next.id = 'next';
    next.className = 'main';
    next.textContent = game.phase === 'over' ? 'See the result' : 'Next';
    next.addEventListener('click', nextTurn);
    root.querySelector('.checks').replaceChildren(next);
    next.focus({ preventScroll: true });
    root.querySelector('.new,.wrong').scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  check.addEventListener('click', () => settle(false));
  on('#bet', () => settle(true));
}

/* ---------- The end ---------- */

function showEnd() {
  const solo = game.players.length === 1;
  const w = game.players[game.winner];
  const f = friend(w.friend);
  const again = game.settings;
  let text;
  if (solo) {
    const best = store.get('best', {});
    const key = `${again.season}-${again.target}`;
    const record = best[key] === undefined || w.mistakes < best[key];
    if (record) store.set('best', { ...best, [key]: w.mistakes });
    text = `<p class="big">${w.score} moments with ${w.mistakes} ${w.mistakes === 1 ? 'mistake' : 'mistakes'}</p>
      <p>${record ? 'Your best result so far!' : `Your best is ${best[key]}. Try to beat it!`}</p>`;
  } else {
    const rank = game.players.map((p, i) => ({ ...p, i })).sort((a, b) => (b.i === game.winner) - (a.i === game.winner) || b.score - a.score);
    text = `<ol class="final">${rank.map(p => { const x = friend(p.friend); return `<li>${badge(x, 'small')}<b>${x.name}</b><span>${p.score}</span></li>`; }).join('')}</ol>`;
  }
  const story = game.lines[game.winner].map(find);
  const learned = again.learn ? (game.words ?? []).map(x => words.find(e => e.word === x)).filter(Boolean) : [];
  const bits = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${FRIENDS[i % 6].color};animation-delay:${(i % 9) * .22}s"></i>`).join('');
  show(`<div class="confetti" aria-hidden="true">${bits}</div>
    <div class="end" style="--c:${f.color}">${badge(f, 'huge')}<h1 tabindex="-1">${solo ? 'You did it!' : `${f.name} wins!`}</h1>${text}
    <button id="again" class="main">Play again</button><button id="change" class="second">Change the setup</button>
    <details class="story"><summary>${solo ? 'Your' : `${f.name}'s`} story in the right order</summary><ol class="line">${story.map(m => placed(m)).join('')}</ol></details>
    ${learned.length ? `<section class="learned"><h2>Your words from this game</h2>
      <ul>${learned.map(e => `<li><b>${e.word}</b> <span lang="es">${e.spanish}</span><small>${cap(e.meaning)}.</small></li>`).join('')}</ul>
      ${pairsFor(learned).length > 1 ? '<button id="practice" class="second">Practice: find the pairs</button>' : ''}</section><section id="match" class="learned"></section>` : ''}</div>`, 'over');
  game = null;
  save();
  on('#again', () => start(again));
  on('#change', () => showSetup());
  on('#practice', b => {
    const box = root.querySelector('#match');
    startMatch(box, learned);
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
  const [m, own, shared] = await Promise.all(['data/moments.txt', 'data/words.txt', '../six-pals/data/words.txt'].map(load));
  moments = parseMoments(m);
  words = [...parseWords(own), ...parseWords(shared)];
  showSetup();
} catch {
  root.innerHTML = '<p class="fail">The game did not load. Check your connection and open it again.</p>';
}
startOffline(() => {
  offlineReady = true;
  if (root.className === 'setup') showSetup(true);
});
