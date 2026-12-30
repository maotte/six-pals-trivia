// The six player figures as living people, for all games: they cheer, slump and race.
// The drawings are in games/six-pals/js/figures.js, the movement is in cast.css.
import { friend } from '../games/six-pals/js/friends.js';

/** True when the device asks for less movement. */
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/** One figure. The mood is 'cheer', 'slump', 'wait', 'gasp' or nothing. */
export const actor = (id, mood = '') => `<span class="actor ${mood}" aria-hidden="true">${friend(id).figure}</span>`;

/** A row of figures that all feel the same. */
export const crowd = (ids, mood = '') => ids.map(id => actor(id, mood)).join('');

/**
 * The race: one lane for each player, with the finish at the points needed to win.
 * `last` is what just happened, { scores: [points before], missed: player }, or null to stand still.
 */
export function race(game, last, now = null) {
  const at = score => Math.min(1, score / game.settings.target);
  return `<ol class="race" style="--n:${game.settings.target}">${game.players.map((p, i) => {
    const f = friend(p.friend);
    const from = last ? last.scores[i] : p.score;
    const mood = p.score > from ? 'run' : p.score < from ? 'back slump' : last?.missed === i ? 'slump' : '';
    return `<li class="${i === now ? 'now' : ''} ${game.order.includes(i) ? '' : 'out'}" style="--c:${f.color};--from:${at(from)};--to:${at(p.score)}" aria-label="${f.name}: ${p.score} points">
      <span class="lane"><span class="runner ${mood}">${actor(p.friend, mood)}</span></span><b>${p.score}</b></li>`;
  }).join('')}</ol>`;
}

/** Paper bits that burst from the middle of a box. */
export function burst(box, colors, count = 22) {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    bit.className = 'bit';
    bit.style.background = colors[i % colors.length];
    box.append(bit);
    const turn = i / count * Math.PI * 2;
    const far = 60 + (i * 37) % 80;
    const x = Math.cos(turn) * far, y = Math.sin(turn) * far;
    bit.animate([
      { transform: 'translate(0,0) scale(.4)', opacity: 1 },
      { transform: `translate(${x}px,${y - 20}px) rotate(${i * 50}deg)`, opacity: 1, offset: .55 },
      { transform: `translate(${x * 1.15}px,${y + 70}px) rotate(${i * 90}deg)`, opacity: 0 },
    ], { duration: 900, easing: 'ease-out', fill: 'forwards' }).onfinish = () => bit.remove();
  }
}
