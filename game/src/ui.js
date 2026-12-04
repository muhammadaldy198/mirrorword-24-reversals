// Mirrorword interface: renders engine state, runs the round timer,
// and wires keyboard and mouse controls.
// The side panel always shows the rules, so every screenshot carries them.
import {
  ROUNDS, ROUND_SECONDS, newGame, currentPair, submitAnswer,
  useHint, skipRound, timeOut, advance, grade,
} from "./engine.js";

const el = (id) => document.getElementById(id);
let state = newGame();
let timer = null;
let locked = false;

function tiles(word, filled, correct) {
  return [...word].map((letter, i) => {
    const cls = correct ? "tile correct" : filled ? "tile filled" : "tile";
    const shown = filled || correct ? letter : "?";
    return `<div class="${cls}">${shown}</div>`;
  }).join("");
}

function render(feedback = "", kind = "") {
  const [source, answer, clue] = currentPair(state);
  el("clue").textContent = `“${clue}”`;
  el("source").innerHTML = tiles(source, true, false);
  const typed = el("input").value.trim().toLowerCase();
  const preview = answer.split("").map((letter, i) => typed[i] || letter).join("");
  el("answer").innerHTML = answer.split("").map((letter, i) => {
    const has = i < typed.length || i < state.revealed;
    const shown = i < typed.length ? typed[i] : i < state.revealed ? letter : "?";
    return `<div class="tile${has ? " filled" : ""}">${shown}</div>`;
  }).join("");
  void preview;
  el("score").textContent = state.score;
  el("streak").textContent = state.streak;
  el("round").textContent = `${Math.min(state.round + 1, ROUNDS)} / ${ROUNDS}`;
  el("time").textContent = state.secondsLeft;
  el("timerfill").style.width = `${(state.secondsLeft / ROUND_SECONDS) * 100}%`;
  el("timerfill").style.background = state.secondsLeft <= 10 ? "#e4572e" : "#1f8a8c";
  el("pips").innerHTML = Array.from({ length: ROUNDS }, (_, i) => {
    const done = state.history[i];
    const cls = done ? (done.result === "solved" ? "pip done" : "pip missed")
      : i === state.round ? "pip now" : "pip";
    return `<div class="${cls}"></div>`;
  }).join("");
  const fb = el("feedback");
  fb.textContent = feedback;
  fb.className = `feedback ${kind}`;
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

function startTimer() {
  stopTimer();
  timer = setInterval(() => {
    if (locked || state.finished) return;
    state.secondsLeft -= 1;
    if (state.secondsLeft <= 0) {
      const answer = timeOut(state);
      finishRound(`Time! It flips to ${answer.toUpperCase()}.`, "bad");
    } else {
      render(el("feedback").textContent, el("feedback").className.replace("feedback", "").trim());
    }
  }, 1000);
}

function finishRound(message, kind) {
  locked = true;
  stopTimer();
  render(message, kind);
  setTimeout(() => {
    locked = false;
    el("input").value = "";
    if (advance(state)) showResults();
    else { render(); startTimer(); el("input").focus(); }
  }, 1600);
}

function showResults() {
  el("results").hidden = false;
  el("grade").textContent = grade(state);
  el("summary").textContent =
    `Score ${state.score} · solved ${state.solved}/${ROUNDS} · ` +
    `best streak ${state.bestStreak} · hints used ${state.hintsUsed}`;
  el("review").innerHTML = state.history.map((h) =>
    `<li>${h.source.toUpperCase()} &rarr; <b>${h.answer.toUpperCase()}</b>` +
    `<br><small>${h.result}${h.points ? ` · +${h.points}` : ""}</small></li>`
  ).join("");
  el("results").scrollIntoView({ behavior: "smooth" });
}

function restart() {
  state = newGame();
  locked = false;
  el("results").hidden = true;
  el("input").value = "";
  render("New deck shuffled — flip the first word!", "good");
  startTimer();
  el("input").focus();
}

el("form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (locked || state.finished) return;
  const result = submitAnswer(state, el("input").value);
  if (result.kind === "correct") {
    finishRound(`Yes! +${result.points} points.`, "good");
  } else if (result.kind === "revealed") {
    finishRound(`Out of tries — it flips to ${result.answer.toUpperCase()}.`, "bad");
  } else if (result.kind === "wrong") {
    el("answer").classList.remove("shake");
    void el("answer").offsetWidth;
    el("answer").classList.add("shake");
    render(`Not quite — ${result.left} ${result.left === 1 ? "try" : "tries"} left.`, "bad");
    el("input").select();
  }
});

el("input").addEventListener("input", () => {
  if (!locked) render(el("feedback").textContent, el("feedback").className.replace("feedback", "").trim());
});
el("hint").addEventListener("click", () => {
  if (locked || state.finished) return;
  const shown = useHint(state);
  render(shown ? `Hint: it starts with ${shown.toUpperCase()}…` : "No more hints this round.", "");
  el("input").focus();
});
el("skip").addEventListener("click", () => {
  if (locked || state.finished) return;
  finishRound(`Skipped — it flips to ${skipRound(state).toUpperCase()}.`, "bad");
});
el("restart").addEventListener("click", restart);
el("again").addEventListener("click", restart);
document.addEventListener("keydown", (event) => {
  if (document.activeElement === el("input")) return;
  if (event.key.toLowerCase() === "h") el("hint").click();
  if (event.key.toLowerCase() === "s") el("skip").click();
});

render("Flip the first word!", "good");
startTimer();
el("input").focus();
