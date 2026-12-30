// Small people for the player screens, all built from the same simple body.
// What tells them apart is the color, the pose and the item, not the face.
// Parts with class "mv" move; the movement itself is in shared/cast.css.

const INK = '#3b2063', SKIN = '#e8b48f', SUN = '#ffd257';

const limb = (d, color, w = 7) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${SKIN}"/>`;
const head = `<rect x="44" y="34" width="8" height="9" fill="${SKIN}"/><circle cx="48" cy="26" r="12" fill="${SKIN}"/>
  <circle cx="44" cy="27" r="1.5" fill="${INK}"/><circle cx="52" cy="27" r="1.5" fill="${INK}"/>
  <path class="smile" d="M43.5 31.500q4.5 4 9 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
  <path class="frown" display="none" d="M44 34q4-4 8 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
const cap = color => `<path d="M35.5 24a12.5 12.5 0 0 1 25 0z" fill="${color}"/>`;
const legs = color => limb('M43 66V87', color, 8) + limb('M53 66V87', color, 8)
  + limb('M40 90h4M52 90h4', INK, 6);
const top = color => `<path d="M37 48q0-7 7-7h8q7 0 7 7v21H37z" fill="${color}"/>`;

const figure = (id, inner) => `<svg class="fig fig-${id}" viewBox="0 0 96 96" aria-hidden="true">${inner}</svg>`;

export const FIGURES = {
  // Cooking: a tall white hat, an apron and a pan with something flying out of it.
  monica: figure('monica', `${legs(INK)}${top('#c4452f')}
    <path d="M40 50h16l2 24H38z" fill="#fff"/>${limb('M42 42v9M54 42v9', '#fff', 2.5)}
    ${limb('M39 47L30 60', '#c4452f')}${hand(29, 62)}
    ${head}<path d="M37 20c-7-2-6-13 3-12 3-6 13-6 16 0 9-1 10 10 3 12v3H37z" fill="#fff"/>
    ${limb('M57 47L69 56', '#c4452f')}${hand(70, 56)}
    ${limb('M72 56h5', INK, 3.5)}<path d="M76 52h17q0 9-8.5 9T76 52z" fill="${INK}"/>
    <circle class="mv" cx="84.5" cy="43" r="5" fill="${SUN}"/>`),

  // Studying dinosaurs: a sun hat, a field vest and a small dinosaur for company.
  ross: figure('ross', `${legs('#8a5a2b')}${top('#fff')}
    <path d="M37 48q0-7 6-7l2 28h-8zM59 48q0-7-6-7l-2 28h8z" fill="#1f6b48"/>
    ${limb('M57 47L67 58', '#fff')}${hand(69, 60)}
    ${head}<path d="M31 21q17-6 34 0" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><path d="M38 19q1-11 10-11t10 11z" fill="#8a5a2b"/>
    ${limb('M39 47L31 38', '#fff')}${hand(29, 35)}<circle cx="24" cy="27" r="7" fill="#dff3ff" stroke="${INK}" stroke-width="2.5"/>
    <g class="mv"><path d="M66 92v-9q0-9 9-9l4-11q2-5 8-4 6 1 5 6-1 3-7 3l-1 14v10h-5v-6h-7v6z" fill="#1f6b48"/><circle cx="86" cy="63" r="1.4" fill="#fff"/></g>`),

  // Shopping: a big bag in each hand, one held up high.
  rachel: figure('rachel', `${legs('#6b2a86')}${top('#fff')}<path d="M37 60h22l4 14H33z" fill="#6b2a86"/>
    ${limb('M39 47L27 58', '#fff')}${hand(25, 60)}
    <path d="M20 68v-3a5 5 0 0 1 10 0v3" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M13 67h24l2 21H11z" fill="#c2347f"/><path d="M25 82c-6-4-6-9-2-9 1 0 2 1 2 2 0-1 1-2 2-2 4 0 4 5-2 9z" fill="#fff"/>
    ${head}${cap(INK)}
    ${limb('M57 47L70 36', '#fff')}${hand(72, 34)}
    <g class="mv"><path d="M68 42v-3a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M63 41h19l2 17H61z" fill="${SUN}"/></g>`),

  // Joking: a hat with bells and three balls in the air.
  chandler: figure('chandler', `${legs(INK)}${top('#2a4fa3')}<path d="M48 41h4q7 0 7 7v21H48z" fill="${SUN}"/>
    ${limb('M39 47L28 56L21 50', '#2a4fa3')}${hand(20, 48)}${limb('M57 47L68 56L75 50', SUN)}${hand(76, 48)}
    ${head}<path d="M36 21C27 20 24 13 27 8c7 0 10 4 12 7 1-6 5-10 9-12 4 2 8 6 9 12 2-3 5-7 12-7 3 5 0 12-9 13z" fill="#2a4fa3"/><path d="M41 21q0-12 7-18 7 6 7 18z" fill="${SUN}"/>
    <circle cx="26" cy="8" r="3" fill="#fff"/><circle cx="70" cy="8" r="3" fill="#fff"/><circle cx="48" cy="4" r="3" fill="#fff"/>
    <g class="mv"><circle cx="17" cy="35" r="4.5" fill="#c8362b"/><circle cx="79" cy="35" r="4.5" fill="#fff"/><circle cx="84" cy="22" r="4.5" fill="${INK}"/></g>`),

  // Eating: a very large slice of pizza held up like a prize.
  joey: figure('joey', `${legs('#2a4fa3')}${top('#8c2f1b')}<path d="M37 55h22v6H37z" fill="#fff"/>
    ${limb('M39 47L30 57L38 63', '#8c2f1b')}${hand(40, 63)}
    ${head}${cap(INK)}
    ${limb('M57 47L69 41', '#8c2f1b')}${hand(71, 40)}
    <g class="mv"><path d="M60 13q14-8 30 0L74 45z" fill="#ffe39a"/><path d="M60 13q14-8 30 0l-2 4.500q-13-6-26 0z" fill="#b5651d"/>
    <circle cx="70" cy="22" r="3" fill="#c8362b"/><circle cx="80" cy="22" r="3" fill="#c8362b"/><circle cx="75" cy="32" r="3" fill="#c8362b"/></g>`),

  // Making music: a guitar across the body and notes in the air.
  phoebe: figure('phoebe', `${legs(INK)}${top('#1f7a6d')}${head}${cap(INK)}
    ${limb('M57 47L70 50', '#1f7a6d')}
    <path d="M50 60L78 40l4 5-28 21z" fill="${INK}"/><path d="M52 55c-5-4-10-2-12 2-1 3-4 2-7 5-5 5-4 12 1 16s13 3 16-3c2-3 1-5 4-7 5-3 3-9-2-13z" fill="#b5531f"/><circle cx="43" cy="68" r="4" fill="${INK}"/>
    ${hand(70, 49)}${limb('M39 47L30 57L38 64', '#1f7a6d')}${hand(41, 65)}
    <g class="mv">${limb('M74 27V15l9-3v12', INK, 2.5)}<circle cx="71.5" cy="27" r="3.5" fill="${INK}"/><circle cx="80.5" cy="24" r="3.5" fill="${INK}"/></g>`),
};
