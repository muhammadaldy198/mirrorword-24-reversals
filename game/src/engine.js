// Mirrorword game engine: rounds, scoring, streaks, hints and grades.
// Pure state and rules only; ui.js renders whatever this returns.
import { PAIRS } from "./pairs.js";

export const ROUNDS = 10;
export const ROUND_SECONDS = 40;

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function newGame() {
  return {
    deck: shuffled(PAIRS).slice(0, ROUNDS),
    round: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    attempts: 0,
    hintsUsed: 0,
    revealed: 0,
    secondsLeft: ROUND_SECONDS,
    finished: false,
    history: [],
  };
}

export function currentPair(state) {
  return state.deck[state.round];
}

export function submitAnswer(state, raw) {
  const [source, answer] = currentPair(state);
  const guess = raw.trim().toLowerCase();
  if (!guess) return { kind: "empty" };
  state.attempts += 1;
  if (guess === answer) {
    const points = 100 + state.secondsLeft * 2 + state.streak * 15;
    state.score += points;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.solved += 1;
    state.history.push({ source, answer, result: "solved", points });
    return { kind: "correct", points };
  }
  state.streak = 0;
  if (state.attempts >= 3) {
    state.history.push({ source, answer, result: "missed", points: 0 });
    return { kind: "revealed", answer };
  }
  return { kind: "wrong", left: 3 - state.attempts };
}

export function useHint(state) {
  const [, answer] = currentPair(state);
  if (state.revealed >= answer.length - 1) return null;
  state.revealed += 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 30);
  return answer.slice(0, state.revealed);
}

export function skipRound(state) {
  const [source, answer] = currentPair(state);
  state.streak = 0;
  state.history.push({ source, answer, result: "skipped", points: 0 });
  return answer;
}

export function timeOut(state) {
  const [source, answer] = currentPair(state);
  state.streak = 0;
  state.history.push({ source, answer, result: "timeout", points: 0 });
  return answer;
}

export function advance(state) {
  state.round += 1;
  state.attempts = 0;
  state.revealed = 0;
  state.secondsLeft = ROUND_SECONDS;
  if (state.round >= ROUNDS) state.finished = true;
  return state.finished;
}

export function grade(state) {
  if (state.solved === ROUNDS) return "S — Mirror Master";
  if (state.solved >= 8) return "A — Reversal Royalty";
  if (state.solved >= 6) return "B — Backwards Brain";
  if (state.solved >= 4) return "C — Letter Flipper";
  return "D — Forward Thinker";
}
