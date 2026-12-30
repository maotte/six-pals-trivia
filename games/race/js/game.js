// The rules of the race. No screen code in here, so it can be tested on its own.

export const WIDTH = 6; // squares in one street
export const ROWS = { short: 4, normal: 6, long: 8 };
export const BONUS = 2; // squares for a right answer or a good act
export const RIDE = 3;  // squares for the subway
const PATTERN = ['question', 'act', 'surprise', 'first', 'question', 'subway', 'question', 'describe', 'surprise', 'question'];
const ALONE = { act: 'question', describe: 'first' }; // nobody is there to guess
const PLACES = ['Battery Park', 'Chinatown', 'SoHo', 'the Village', 'Union Square', 'Times Square', 'Central Park', 'the Upper East Side'];

const lines = text => text.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('|').map(p => p.trim()));
export const parseCards = text => lines(text).map(([type, word, meaning, spanish = '']) => ({ id: `${type}:${word}`, type, word, meaning, spanish }));
export const parseSurprises = text => lines(text).map(([effect, words]) => ({ id: words, effect: Number(effect) || effect, text: words }));
const pickFrom = (list, random) => list[Math.floor(random() * list.length)];

/** The squares from start to home. Alone, there are only squares that need no other player. */
export function board({ length, players }) {
  const count = ROWS[length] * WIDTH;
  return Array.from({ length: count }, (_, i) => {
    if (i === 0) return 'start';
    if (i === count - 1) return 'home';
    const type = PATTERN[(i - 1) % PATTERN.length];
    return players.length === 1 ? ALONE[type] ?? type : type;
  });
}
/** Column and street of a square. Every second street goes back, so the road is one long line. */
export function spot(i) {
  const row = Math.floor(i / WIDTH);
  const col = i % WIDTH;
  return { row, col: row % 2 ? WIDTH - 1 - col : col };
}
export function place(i, length) {
  const rows = ROWS[length];
  return PLACES[Math.round(Math.floor(i / WIDTH) * (PLACES.length - 1) / (rows - 1))];
}

/** settings: { players: [friendId], season, length, learn, voice } */
export const newGame = settings => ({
  settings,
  players: settings.players.map(friend => ({ friend, at: 0, skip: 0, turns: 0 })),
  turn: 0,
  pending: null, // the square to play now: { type, id }
  winner: null,
  asked: [],
  words: [],
});

export const rollDado = (random = Math.random) => 1 + Math.floor(random() * 6);

// Moves players, the one whose turn it is first. The first one home wins.
function go(g, steps) {
  const home = ROWS[g.settings.length] * WIDTH - 1;
  const moves = [];
  for (const [who, to] of steps) {
    if (g.winner !== null) break;
    const p = g.players[who];
    const from = p.at;
    p.at = Math.max(0, Math.min(home, to));
    if (p.at !== from) moves.push({ who, from, to: p.at });
    if (p.at === home) g.winner = who;
  }
  return moves;
}

/** Move by the number on the dado. Returns the new game and the moves to show. */
export function move(game, number) {
  const g = structuredClone(game);
  const p = g.players[g.turn];
  p.turns++;
  const moves = go(g, [[g.turn, p.at + number]]);
  g.pending = g.winner === null ? { type: board(g.settings)[p.at], id: null } : null;
  return { game: g, moves };
}

/**
 * Finish the square with a result: a number of squares, or again, skip, all or swap.
 * Then the turn goes on. `skipped` tells who missed a turn on the way.
 */
export function settle(game, effect) {
  const g = structuredClone(game);
  const me = g.turn;
  const at = g.players[me].at;
  let steps = [];
  if (typeof effect === 'number') steps = [[me, at + effect]];
  if (effect === 'all') steps = [me, ...g.players.keys()].filter((w, i) => i === 0 || w !== me).map(w => [w, g.players[w].at + 1]);
  if (effect === 'swap') {
    const other = ahead(g);
    steps = other === null ? [[me, at + 1]] : [[me, g.players[other].at], [other, at]];
  }
  const moves = go(g, steps);
  g.pending = null;
  const skipped = [];
  if (effect === 'skip') g.players[me].skip++;
  if (g.winner === null && effect !== 'again') {
    g.turn = (me + 1) % g.players.length;
    while (g.players[g.turn].skip > 0) {
      g.players[g.turn].skip--;
      g.players[g.turn].turns++;
      skipped.push(g.turn);
      g.turn = (g.turn + 1) % g.players.length;
    }
  }
  return { game: g, moves, skipped };
}

/** The player just ahead of the one whose turn it is, or null for the leader. */
export function ahead(game) {
  const at = game.players[game.turn].at;
  const front = game.players.map((p, i) => ({ i, at: p.at })).filter(p => p.at > at).sort((a, b) => a.at - b.at);
  return front[0]?.i ?? null;
}

/** Pick a card that was not seen in this game, and best also not in an earlier one (`used`). */
export function draw(cards, asked, used = [], random = Math.random) {
  const fresh = cards.filter(c => !asked.includes(c.id));
  const best = fresh.filter(c => !used.includes(c.id));
  return pickFrom(best.length ? best : fresh.length ? fresh : cards, random);
}
export const surprisesFor = (list, players) => players > 1 ? list : list.filter(s => s.effect !== 'all' && s.effect !== 'swap');

/** Two moments for "Which came first?", far enough apart to be fair. The earlier one comes first. */
export function drawPair(moments, asked, random = Math.random) {
  const a = draw(moments, asked, [], random);
  const far = moments.filter(m => Math.abs(m.at - a.at) >= 8);
  const b = draw(far, asked, [], random);
  return a.at < b.at ? [a, b] : [b, a];
}
