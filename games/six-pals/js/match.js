// The matching round on the end screen: put each English word with its Spanish one.
// It is only for fun and practice, and never changes who won.
import { shuffle } from './game.js';

const MOST = 5;

/** Words for one round, without two that have the same Spanish. */
export function pairsFor(entries) {
  const seen = new Set();
  return shuffle(entries).filter(e => !seen.has(e.spanish) && seen.add(e.spanish)).slice(0, MOST);
}

export function startMatch(box, entries) {
  const pairs = pairsFor(entries);
  const column = (list, side) => `<div>${list.map(e => `<button data-side="${side}" data-word="${e.word}"${side === 'es' ? ' lang="es"' : ''}>${side === 'es' ? e.spanish : e.word}</button>`).join('')}</div>`;
  box.innerHTML = `<h2 tabindex="-1">Find the pairs</h2><p class="hint">Tap an English word, then the same word in Spanish.</p><p class="big" role="status"></p>
    <div class="match">${column(pairs, 'en')}${column(shuffle(pairs), 'es')}</div>`;
  const status = box.querySelector('[role=status]');
  let picked = null, found = 0, misses = 0;
  const mark = (button, on) => { button.setAttribute('aria-pressed', on); };

  box.querySelectorAll('.match button').forEach(b => b.addEventListener('click', () => {
    if (!picked || picked.dataset.side === b.dataset.side) {
      if (picked) mark(picked, false);
      picked = picked === b ? null : b;
      if (picked) mark(b, true);
      return;
    }
    const first = picked;
    picked = null;
    mark(first, false);
    if (first.dataset.word === b.dataset.word) {
      for (const x of [first, b]) { x.disabled = true; x.classList.add('found'); }
      found++;
      status.textContent = found < pairs.length ? 'Yes, that is a pair!'
        : misses === 0 ? '★ ★ ★ All right the first time!' : '★ You found them all!';
    } else {
      misses++;
      status.textContent = 'Not a pair. Try again.';
      for (const x of [first, b]) { x.classList.remove('miss'); void x.offsetWidth; x.classList.add('miss'); }
    }
  }));
  box.querySelector('h2').focus({ preventScroll: true });
}
