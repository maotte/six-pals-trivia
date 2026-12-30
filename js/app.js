// The screens. The rules live in game.js.
import { LEVELS, MAX_PLAYERS, parseSeason, pool, shuffle, pickQuestion, newGame, currentPlayer, answer } from './game.js';
import { FRIENDS, friend, LOGO } from './friends.js';

const SEASONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TIMERS = [0, 15, 30, 60];
const root = document.getElementById('app');
const cap = s => s[0].toUpperCase() + s.slice(1);

// Saved on this device only. The game still works when saving is not possible.
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('sixpals.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('sixpals.' + key, JSON.stringify(value)); } catch { /* full or blocked */ } },
};

let questions = [];
let setup = { count: 2, players: [], seasons: [1], level: 'easy', target: 10, timer: 0, ...store.get('setup', {}) };
let game = store.get('game', null);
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
const badge = (f, extra = '') => `<span class="badge ${extra}" style="--c:${f.color}">${f.icon}</span>`;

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
  return `${n} questions in this game.${tight ? ' Some may come back in a long game. Add seasons or choose Mixed for more.' : ''}`;
}

function showSetup(keepScroll = false) {
  const y = scrollY;
  const problem = setupProblem();
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  show(`
    <header class="brand">${LOGO}<div><h1 tabindex="-1">Six Pals</h1><p>The family trivia game about the TV series Friends</p></div></header>
    <div class="cols">
      <section><h2>How many players?</h2>
        <div class="seg">${Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map(n =>
          `<button data-count="${n}" aria-pressed="${n === setup.count}">${n}</button>`).join('')}</div>
        <h2>Who are you?</h2>
        <p class="hint">Tap in the order you will play.</p>
        <div class="friends">${FRIENDS.map(f => {
          const at = setup.players.indexOf(f.id);
          return `<button data-friend="${f.id}" style="--c:${f.color}" aria-pressed="${at >= 0}">${f.icon}<b>${f.name}</b>${at >= 0 ? `<i>${at + 1}</i>` : ''}</button>`;
        }).join('')}</div>
      </section>
      <section><h2>Which seasons have you seen?</h2>
        <p class="hint">Questions never give away a later season than the ones you choose.</p>
        <div class="seasons">${SEASONS.map(s => `<button data-season="${s}" aria-label="Season ${s}" aria-pressed="${setup.seasons.includes(s)}">${s}</button>`).join('')}</div>
        <div class="quick"><button data-all="1">All</button><button data-all="0">None</button></div>
        <h2>Level</h2>
        <div class="seg levels">${LEVELS.map(l => `<button data-level="${l}" aria-pressed="${l === setup.level}">${cap(l)}</button>`).join('')}</div>
        <div class="pair">
          <div><h2>Points to win</h2><div class="step"><button data-step="-1" aria-label="Fewer points">−</button><output>${setup.target}</output><button data-step="1" aria-label="More points">+</button></div></div>
          <div><h2>Timer</h2><div class="seg">${TIMERS.map(t => `<button data-timer="${t}" aria-pressed="${t === setup.timer}">${t ? t + 's' : 'Off'}</button>`).join('')}</div></div>
        </div>
      </section>
    </div>
    <footer class="bar">
      ${game ? '<button id="resume" class="second">Continue last game</button>' : ''}
      <button id="start" class="main" ${problem ? 'disabled' : ''}>${problem || 'Start the game'}</button>
      <p class="hint">${poolNote()}</p>
    </footer>
    <aside>${offlineReady ? '<p><b>Ready to play offline.</b></p>' : ''}
      ${standalone ? '' : '<p>On iPhone or iPad: open this page in Safari, tap Share, then Add to Home Screen. Open it there once while you are online.</p>'}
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
  on('[data-level]', b => change({ level: b.dataset.level }));
  on('[data-timer]', b => change({ timer: +b.dataset.timer }));
  on('[data-step]', b => change({ target: Math.min(50, Math.max(1, setup.target + +b.dataset.step)) }));
  on('#resume', nextTurn);
  on('#start', () => {
    const { players, seasons, level, target, timer } = setup;
    game = newGame({ players, seasons, level, target, timer });
    store.set('game', game);
    nextTurn();
  });
  if (keepScroll) scrollTo(0, y);
}

/* ---------- Playing ---------- */

function scores() {
  const now = currentPlayer(game);
  return `<div class="top"><button id="quit" aria-label="Stop the game">✕</button><ol class="scores">${game.players.map((p, i) => {
    const f = friend(p.friend);
    return `<li class="${i === now ? 'now' : ''} ${game.order.includes(i) ? '' : 'out'}" aria-label="${f.name}: ${p.score} points">${badge(f, 'small')}<b>${p.score}</b></li>`;
  }).join('')}</ol><span class="goal">First to ${game.settings.target}</span></div>`;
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
  if (game.players.length === 1) return ask();
  const f = friend(game.players[currentPlayer(game)].friend);
  show(`${scores()}${banner()}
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

  const f = friend(game.players[currentPlayer(game)].friend);
  const options = shuffle(q.answers);
  const right = q.answers[0];
  let done = false;
  show(`${scores()}${banner()}
    <article class="card">
      <p class="who">${badge(f, 'small')}<b>${f.name}</b><span>Season ${q.season} · ${cap(q.level)}</span></p>
      ${game.settings.timer ? '<div class="time"><i></i></div>' : ''}
      <h2 tabindex="-1">${q.question}</h2>
      <div class="answers">${options.map((o, i) => `<button data-a="${i}"><i>${'ABCD'[i]}</i><span>${o}</span></button>`).join('')}</div>
      <div class="result" role="status"></div>
    </article>`, 'play');
  bindQuit();

  const finish = chosen => {
    if (done) return;
    done = true;
    clearInterval(ticker);
    const correct = chosen === right;
    game = answer(game, correct);
    store.set('game', game);
    root.querySelectorAll('[data-a]').forEach(b => {
      const o = options[+b.dataset.a];
      b.disabled = true;
      if (o === right) { b.classList.add('right'); b.querySelector('i').textContent = '✓'; }
      else if (o === chosen) { b.classList.add('wrong'); b.querySelector('i').textContent = '✕'; }
      else b.classList.add('dim');
    });
    const say = correct ? 'Correct!' : chosen === null ? "Time's up." : 'Not this time.';
    root.querySelector('.result').innerHTML = `<p><b>${say}</b>${correct ? '' : ` The answer is: ${right}.`} <span>Episode ${q.episode}</span></p><button id="next" class="main">${game.phase === 'over' ? 'See the result' : 'Next'}</button>`;
    root.querySelector('.card').classList.add(correct ? 'yes' : 'no');
    on('#next', nextTurn);
    const next = root.querySelector('#next');
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  on('[data-a]', b => finish(options[+b.dataset.a]));

  if (game.settings.timer) {
    const total = game.settings.timer * 1000;
    const end = Date.now() + total;
    const barEl = root.querySelector('.time i');
    ticker = setInterval(() => {
      const left = end - Date.now();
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
    const key = `${s.level}-${s.target}`;
    const best = store.get('best', {});
    const record = best[key] === undefined || w.mistakes < best[key];
    if (record) store.set('best', { ...best, [key]: w.mistakes });
    text = `<p class="big">${s.target} points with ${w.mistakes} ${w.mistakes === 1 ? 'mistake' : 'mistakes'}</p>
      <p>${record ? 'Your best result at this level!' : `Your best is ${best[key]}. Try to beat it!`}</p>`;
  } else {
    const rank = game.players.map((p, i) => ({ ...p, i })).sort((a, b) => (b.i === game.winner) - (a.i === game.winner) || b.score - a.score);
    text = `<ol class="final">${rank.map(p => { const x = friend(p.friend); return `<li>${badge(x, 'small')}<b>${x.name}</b><span>${p.score}</span></li>`; }).join('')}</ol>`;
  }
  const bits = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${FRIENDS[i % 6].color};animation-delay:${(i % 9) * .22}s"></i>`).join('');
  const again = game.settings;
  show(`<div class="confetti" aria-hidden="true">${bits}</div>
    <div class="end" style="--c:${f.color}">${badge(f, 'huge')}<h1 tabindex="-1">${solo ? 'You did it!' : `${f.name} wins!`}</h1>${text}
    <button id="again" class="main">Play again</button><button id="change" class="second">Change the setup</button></div>`, 'over');
  game = null;
  store.set('game', null);
  on('#again', () => { game = newGame(again); store.set('game', game); nextTurn(); });
  on('#change', () => showSetup());
}

/* ---------- Start and offline ---------- */

document.getElementById('leave').addEventListener('close', e => { if (e.target.returnValue === 'stop') showSetup(); });

async function startOffline() {
  if (!('serviceWorker' in navigator)) return;
  const offerUpdate = worker => {
    const t = document.getElementById('update');
    t.hidden = false;
    t.querySelector('button').onclick = () => worker.postMessage('activate');
  };
  try {
    const hadWorker = !!navigator.serviceWorker.controller;
    const reg = await navigator.serviceWorker.register('sw.js');
    if (reg.waiting && hadWorker) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w); });
    });
    if (hadWorker) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    await navigator.serviceWorker.ready;
    offlineReady = true;
    navigator.storage?.persist?.();
    if (root.className === 'setup') showSetup(true);
  } catch { /* the game still works online */ }
}

try {
  questions = (await Promise.all(SEASONS.map(async s => {
    const r = await fetch(`data/season-${String(s).padStart(2, '0')}.txt`);
    if (!r.ok) throw new Error(`Season ${s} did not load`);
    return parseSeason(await r.text(), s);
  }))).flat();
  showSetup();
} catch {
  root.innerHTML = '<p class="fail">The questions did not load. Check your connection and open the game again.</p>';
}
startOffline();
