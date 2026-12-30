// The rules of the game. No screen code in here, so it can be tested on its own.

export const MAX_PLAYERS = 4;

/** Turn one season file into question objects. The first answer is the right one. */
export function parseSeason(text, season) {
  return text.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(line => {
    const [id, episode, level, question, ...answers] = line.split('|').map(p => p.trim());
    return { id, season, episode: Number(episode), level, question, answers };
  });
}

/**
 * The questions from the chosen seasons, all levels together.
 * A game saved by the first version can still hold a level; it keeps that level.
 */
export function pool(questions, { seasons, level = 'mixed' }) {
  return questions.filter(q => seasons.includes(q.season) && (level === 'mixed' || q.level === level));
}

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick a question that is not used up and was not asked in this game.
 * When there is none left, all questions come back, first the ones not asked in this game.
 * Returns the question and the list of used ids. The caller adds the question
 * to that list once it is used up.
 */
export function pickQuestion(candidates, used, askedThisGame = [], random = Math.random) {
  if (!candidates.length) throw new Error('No questions for these settings');
  let free = candidates.filter(q => !used.includes(q.id) && !askedThisGame.includes(q.id));
  let nextUsed = used;
  if (!free.length) {
    const ids = new Set(candidates.map(q => q.id));
    nextUsed = used.filter(id => !ids.has(id));
    free = candidates.filter(q => !askedThisGame.includes(q.id));
    if (!free.length) {
      const last = askedThisGame.at(-1);
      free = candidates.length > 1 ? candidates.filter(q => q.id !== last) : candidates;
    }
  }
  const question = free[Math.floor(random() * free.length)];
  return { question, used: nextUsed };
}

/** settings: { players: [friendId], seasons: [n], target, timer } */
export function newGame(settings) {
  return {
    settings,
    players: settings.players.map(friend => ({ friend, score: 0, mistakes: 0 })),
    order: settings.players.map((_, i) => i), // who plays in this round
    turn: 0,                                   // position in order
    phase: 'play',                             // play | final | sudden | over
    hits: [],                                  // who was right in this round
    winner: null,
    asked: [],
  };
}

export const currentPlayer = game => game.order[game.turn];

/** Record an answer and move on to the next turn. Returns a new game. */
export function answer(game, correct) {
  if (game.phase === 'over') return game;
  const g = structuredClone(game);
  const who = currentPlayer(g);
  const p = g.players[who];
  if (correct) {
    g.hits.push(who);
    if (g.phase !== 'sudden') p.score++;
  } else {
    p.mistakes++;
  }
  if (g.phase === 'play' && p.score >= g.settings.target) g.phase = 'final';

  g.turn++;
  if (g.turn < g.order.length) return g;

  // The round is over.
  let leaders = null;
  if (g.phase === 'final') {
    leaders = g.order.filter(i => g.players[i].score >= g.settings.target);
  } else if (g.phase === 'sudden') {
    leaders = g.hits.length ? g.hits : g.order;
  }
  g.turn = 0;
  g.hits = [];
  if (leaders?.length === 1) {
    g.phase = 'over';
    g.winner = leaders[0];
  } else if (leaders) {
    g.phase = 'sudden';
    g.order = leaders;
  }
  return g;
}
