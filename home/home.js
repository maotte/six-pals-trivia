import { GAMES } from './games.js';
import { LOGO } from './logo.js';
import { startOffline, installed } from '../shared/offline.js';

document.getElementById('logo').innerHTML = LOGO;
document.getElementById('games').insertAdjacentHTML('afterbegin', GAMES.map(g => `
  <a class="game" href="${g.href}">
    <span class="picture" aria-hidden="true">${g.picture}</span>
    <span class="about"><b>${g.name}</b><span>${g.text}</span><small>${g.facts}</small></span>
    <span class="play">Play</span>
  </a>`).join(''));
document.getElementById('install').hidden = !!installed();
startOffline(() => { document.getElementById('ready').hidden = false; });
