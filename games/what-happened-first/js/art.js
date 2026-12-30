// Smiling cards on a line, in order: the picture of this game.
const ink = '#3b2063';
const card = (x, y, turn, color, mark) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-17" y="-24" width="34" height="48" rx="9" fill="${color}" stroke="${ink}" stroke-width="3"/>
  <text y="-3" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif" font-weight="900" font-size="19" fill="${ink}">${mark}</text>
  <circle cx="-6" cy="6" r="2.1" fill="${ink}"/><circle cx="6" cy="6" r="2.1" fill="${ink}"/><path d="M-5 12q5 5 10 0" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/></g>`;

export const ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M6 82h82m-9-8 9 8-9 8" fill="none" stroke="#ffd257" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  ${card(22, 44, -7, '#7fd6c2', 1)}${card(79, 44, 7, '#ff8f7a', 3)}<g class="mv">${card(50, 36, 0, '#ffd257', 2)}</g></svg>`;
export const WIDE = `<svg viewBox="0 0 240 80" aria-hidden="true"><path d="M14 70h210m-9-7 9 7-9 7" fill="none" stroke="#5c3a96" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  ${card(42, 36, -5, '#7fd6c2', 1)}${card(148, 36, 4, '#a9c4ff', 3)}${card(200, 36, -4, '#ff8f7a', 4)}<g class="mv">${card(95, 31, 5, '#ffd257', '?')}</g></svg>`;
