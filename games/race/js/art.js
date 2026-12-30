// The pictures of the race: the squares, the dado and the skyline, all drawn for this game.
const ink = '#2b1550', sun = '#ffd257';
const svg = inner => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
const stroke = (d, w = 4, c = ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const SQUARES = {
  start: { name: 'Start', color: '#fff8e6', icon: svg(`${stroke('M14 42V7')}<path d="M14 8h23l-6 8 6 8H14z" fill="#1f7a4d"/>`) },
  question: { name: 'Question', color: '#a9c4ff', text: 'Answer a question about the series.', icon: svg(`${stroke('M16 17q0-9 8.500-9T33 16q0 5-5 8-3.500 2-3.500 6', 5.500)}<circle cx="24.500" cy="39" r="3.500" fill="${ink}"/>`) },
  first: { name: 'Which came first?', color: '#7fd6c2', text: 'Choose the moment that came first.', icon: svg(`<circle cx="24" cy="24" r="17" fill="#fff8e6" stroke="${ink}" stroke-width="4"/>${stroke('M24 14v11l7 4')}`) },
  act: { name: 'Act it out', color: '#ff9f8c', text: 'No talking! The others guess.', icon: svg(`<circle cx="24" cy="10" r="6" fill="${ink}"/>${stroke('M24 20v12M8 14l16 8 16-8M24 32l-9 11M24 32l9 11', 5)}`) },
  describe: { name: 'Describe it', color: '#f3b3dc', text: 'Explain a word in English. The others guess.', icon: svg(`<path d="M8 8h32q4 0 4 4v18q0 4-4 4H25l-11 9v-9H8q-4 0-4-4V12q0-4 4-4z" fill="${ink}"/><g fill="#fff"><circle cx="14" cy="21" r="3"/><circle cx="24" cy="21" r="3"/><circle cx="34" cy="21" r="3"/></g>`) },
  surprise: { name: 'Surprise', color: sun, text: 'Good luck or bad luck?', icon: svg(`<path d="M27 3 9 27h12l-3 18 20-26H25z" fill="${ink}"/>`) },
  subway: { name: 'Subway', color: '#c9b3f2', text: 'Ride 3 squares ahead.', icon: svg(`<rect x="9" y="5" width="30" height="31" rx="8" fill="${ink}"/><rect x="14" y="11" width="20" height="11" rx="3" fill="#fff8e6"/><circle cx="16" cy="29" r="2.800" fill="${sun}"/><circle cx="32" cy="29" r="2.800" fill="${sun}"/>${stroke('M15 37l-5 7M33 37l5 7')}`) },
  home: { name: 'Home', color: '#fff8e6', icon: svg(`<path d="M24 5 4 23h6v20h28V23h6z" fill="#c4452f"/><rect x="19" y="28" width="10" height="15" fill="${sun}"/>`) },
};

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
export const DADO = `<span class="tilt"><span class="cube">${Object.entries(PIPS).map(([n, at]) =>
  `<span class="side s${n}">${at.map(a => `<i style="grid-area:${Math.ceil(a / 3)}/${(a - 1) % 3 + 1}"></i>`).join('')}</span>`).join('')}</span></span>`;

const flat = (x, y, turn, s) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><rect x="-15" y="-15" width="30" height="30" rx="8" fill="${sun}" stroke="${ink}" stroke-width="3"/><g fill="${ink}"><circle cx="-7" cy="-7" r="3"/><circle cx="7" cy="-7" r="3"/><circle r="3"/><circle cx="-7" cy="7" r="3"/><circle cx="7" cy="7" r="3"/></g></g>`;
const tower = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="90" fill="${c}"/>${[0, 1, 2].map(r => `<path d="M${x + 5} ${y + 9 + r * 10}h${w - 10}" stroke="${sun}" stroke-width="3" stroke-dasharray="4 4"/>`).join('')}`;
export const ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="race-round"><rect x="4" y="4" width="92" height="92" rx="24"/></clipPath></defs>
  <g clip-path="url(#race-round)"><path d="M0 0h100v100H0z" fill="#ff9f8c"/>${tower(8, 34, 24, '#5c3a96')}${tower(36, 18, 22, '#3b2063')}${tower(63, 40, 27, '#5c3a96')}<path d="M0 74h100v26H0z" fill="#7fd6c2"/></g>${flat(50, 70, -12, 1.350)}</svg>`;
export const WIDE = `<svg viewBox="0 0 240 80" aria-hidden="true">${tower(8, 34, 26, '#5c3a96')}${tower(38, 16, 22, '#3b2063')}${tower(66, 40, 30, '#7d5cb8')}${tower(148, 28, 24, '#5c3a96')}${tower(176, 12, 22, '#3b2063')}${tower(204, 38, 28, '#7d5cb8')}
  <path d="M0 64h240v16H0z" fill="#3b2063"/><path d="M6 72h230" stroke="#fff8e6" stroke-width="2.500" stroke-dasharray="10 8"/><g class="mv">${flat(121, 46, 12, 1.250)}</g></svg>`;
