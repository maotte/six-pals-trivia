// The list of games on the home page. To add a game, put it in its own folder
// under games/, add it here, and add its files to FILES in sw.js.
import { FRIENDS } from '../games/six-pals/js/friends.js';
import { ART } from '../games/group-hug/js/art.js';
import { WIDE } from '../games/what-happened-first/js/art.js';
import { WIDE as ROAD } from '../games/race/js/art.js';

const art = id => FRIENDS.find(f => f.id === id);

export const GAMES = [
  {
    name: 'Six Pals',
    text: 'How well do you remember every season?',
    facts: 'Trivia for 1 to 4 players',
    href: 'games/six-pals/index.html',
    picture: ['monica', 'joey', 'phoebe'].map(id => `<span style="background:${art(id).color}">${art(id).figure}</span>`).join(''),
  },
  {
    name: 'Group Hug',
    text: 'Which four words belong together?',
    facts: 'Word puzzles to solve together',
    href: 'games/group-hug/index.html',
    picture: `<span class="wide">${ART}</span>`,
  },
  {
    name: 'What Happened First?',
    text: 'Can you put the story in order?',
    facts: 'For 1 to 4 players, or one team',
    href: 'games/what-happened-first/index.html',
    picture: `<span class="wide mint">${WIDE}</span>`,
  },
  {
    name: 'Race Around New York',
    text: 'Roll the dado. Who gets home first?',
    facts: 'Board game for 1 to 4 players',
    href: 'games/race/index.html',
    picture: `<span class="wide peach">${ROAD}</span>`,
  },
];
