import { FIGURES } from './figures.js';

// The six players to choose from: a name, a color a small icon and a figure
// (figures.js), all drawn for this game. The icon is for places too small for a figure.

const svg = (id, inner) => `<svg class="ic ic-${id}" viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;

export const FRIENDS = [
  { id: 'monica', name: 'Monica', color: '#ff8f7a', icon: svg('monica', `
    <g class="mv"><path d="M16 36c-8-1-11-14-1-17 2-10 15-13 20-6 9-4 18 4 14 13 4 6-1 11-5 11v12H18z" fill="#fff"/>
    <path d="M26 30v9M33 28v11M40 30v9" stroke="#d9cfe6" stroke-width="2.5" stroke-linecap="round"/></g>
    <rect x="16" y="45" width="30" height="9" rx="3" fill="#3b2063"/>`) },
  { id: 'ross', name: 'Ross', color: '#7fd1a6', icon: svg('ross', `
    <path d="M6 50c10 0 12-6 14-12 3-8 9-10 15-9l3-13c1-6 6-8 11-7 6 1 9 4 8 8-1 3-5 4-10 4l-2 17c-1 7-4 10-7 12v6h-6v-5H22v5h-6v-7c-3 2-6 3-10 1z" fill="#1f6b48"/>
    <path d="M20 33l3-6 4 4 3-6 4 5" fill="#ffd257"/>
    <circle class="mv" cx="48" cy="14" r="2.4" fill="#fff"/>`) },
  { id: 'rachel', name: 'Rachel', color: '#f7a8cf', icon: svg('rachel', `
    <g class="mv"><path d="M23 24v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#3b2063" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M13 22h38l4 33H9z" fill="#c2347f"/><path d="M32 45c-9-6-9-14-3-14 2 0 3 2 3 3 0-1 1-3 3-3 6 0 6 8-3 14z" fill="#fff"/></g>`) },
  { id: 'chandler', name: 'Chandler', color: '#8fbdf5', icon: svg('chandler', `
    <g class="mv"><path d="M14 44C4 34 6 20 12 16c8 2 10 10 11 14 1-10 4-17 9-21 5 4 8 11 9 21 1-4 3-12 11-14 6 4 8 18-2 28z" fill="#2a4fa3"/>
    <path d="M23 44c-1-14 2-27 9-35 7 8 10 21 9 35z" fill="#ffd257"/>
    <circle cx="12" cy="15" r="4" fill="#fff"/><circle cx="32" cy="8" r="4" fill="#fff"/><circle cx="52" cy="15" r="4" fill="#fff"/></g>
    <rect x="12" y="44" width="40" height="9" rx="4" fill="#3b2063"/>`) },
  { id: 'joey', name: 'Joey', color: '#ffb35c', icon: svg('joey', `
    <g class="mv"><path d="M8 18c14-9 34-9 48 0L32 58z" fill="#ffd977"/><path d="M8 18c14-9 34-9 48 0l-3 5c-13-7-29-7-42 0z" fill="#b5651d"/>
    <circle cx="25" cy="27" r="4.5" fill="#c8362b"/><circle cx="39" cy="28" r="4.5" fill="#c8362b"/><circle cx="32" cy="41" r="4.5" fill="#c8362b"/></g>`) },
  { id: 'phoebe', name: 'Phoebe', color: '#f4e06d', icon: svg('phoebe', `
    <g class="mv"><path d="M37 27L52 9l5 5-16 17z" fill="#3b2063"/>
    <path d="M36 25c-6-5-12-2-13 3-1 4-5 3-9 6-7 5-7 14-1 20s16 6 20-1c3-4 2-8 6-9 6-2 7-9 1-14z" fill="#b5531f"/>
    <circle cx="27" cy="39" r="5.5" fill="#3b2063"/><path d="M19 48L50 14" stroke="#fff" stroke-width="1.4"/></g>`) },
].map(f => ({ ...f, figure: FIGURES[f.id] }));

export const friend = id => FRIENDS.find(f => f.id === id);

export const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5c16 0 27 10 27 23S48 51 32 51c-3 0-6 0-8-1L11 59l2-14C8 41 5 35 5 28 5 15 16 5 32 5z" fill="#ffd257"/><circle cx="23" cy="24" r="3.6" fill="#3b2063"/><circle cx="41" cy="24" r="3.6" fill="#3b2063"/><path d="M20 34c5 8 19 8 24 0" fill="none" stroke="#3b2063" stroke-width="4.5" stroke-linecap="round"/></svg>`;
