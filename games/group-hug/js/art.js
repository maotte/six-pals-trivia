// Four word tiles in a hug: the picture of this game.
const tile = (x, y, turn, color) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-21" y="-21" width="42" height="42" rx="11" fill="${color}" stroke="#3b2063" stroke-width="3"/>
  <circle cx="-7" cy="-3" r="2.4" fill="#3b2063"/><circle cx="7" cy="-3" r="2.4" fill="#3b2063"/><path d="M-6 5q6 6 12 0" fill="none" stroke="#3b2063" stroke-width="2.6" stroke-linecap="round"/></g>`;

export const ART = `<svg viewBox="0 0 100 100" aria-hidden="true">${tile(30, 31, -8, '#ffd257')}${tile(70, 30, 7, '#ff8f7a')}${tile(29, 70, 6, '#7fd6c2')}${tile(71, 70, -6, '#a9c4ff')}</svg>`;
