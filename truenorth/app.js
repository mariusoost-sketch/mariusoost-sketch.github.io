import { createInsight, insightPlainText } from "./insight.js";

const NEEDS = [
  {
    id: "certainty",
    name: "Certainty",
    kind: "Personality need",
    icon: "anchor",
    definition: "You need to feel safe and to know what's coming.",
    note: "Its opposite is variety. The two eat each other when you swing from one to the other. In the middle, you can feel safe without closing the door on change."
  },
  {
    id: "variety",
    name: "Variety",
    kind: "Personality need",
    icon: "spark",
    definition: "You need change, surprise and stimulation.",
    note: "Its opposite is certainty. Surprise and safety eat each other at the extremes. In the middle, both can breathe."
  },
  {
    id: "significance",
    name: "Significance",
    kind: "Personality need",
    icon: "star",
    definition: "You need to feel that you matter.",
    note: "Its opposite is love and connection. Significance asks you to stand apart. Connection asks you to belong."
  },
  {
    id: "connection",
    name: "Love and connection",
    kind: "Personality need",
    icon: "hearts",
    definition: "You need to feel close to others and feel like you belong.",
    note: "Connection requires you to belong; significance requires that you stand apart. They eat each other only when one is banished."
  },
  {
    id: "growth",
    name: "Growth",
    kind: "Need of the soul",
    icon: "sprout",
    definition: "You need to expand and become.",
    note: "Growth does not fight the other needs. It underpins them. In the middle, it can grow underneath everything."
  },
  {
    id: "contribution",
    name: "Contribution",
    kind: "Need of the soul",
    icon: "hand",
    definition: "You need to give beyond yourself.",
    note: "Contribution does not fight the other needs. With growth, it is the ground they stand on."
  }
];

const LEVELS = [
  {
    id: "self",
    name: "Self",
    kind: "Where you stand",
    icon: "self",
    definition: "Who you are as a strategic actor: your identity, values, strengths and current reality. The place you look out from.",
    note: "Everything else on the landscape is seen from here. Before the board and the peak, there is the person who looks."
  },
  {
    id: "chessboard",
    name: "Chessboard",
    kind: "The terrain",
    icon: "board",
    definition: "The changing terrain of events, other players and conditions you must manoeuvre through, adapting as you go.",
    note: "The board does not stay still. You meet what is actually there, and you change your move as the position changes."
  },
  {
    id: "mountaintop",
    name: "Mountaintop",
    kind: "The peak you choose",
    icon: "peak",
    definition: "Your major, challenging but achievable goal for the medium to long term. The peak you choose to climb.",
    note: "A mountaintop is chosen. It is hard, and it can be reached. It is not the purpose that outlasts every summit."
  },
  {
    id: "star",
    name: "Star",
    kind: "The guiding light",
    icon: "guidestar",
    definition: "Your enduring purpose, a guiding light you steer by but never finally reach. From each summit it shows you the next mountain.",
    note: "The star is not a goal you complete. It is the light that tells you which peak is worth the climb, and which one comes after."
  }
];

const STORAGE_KEY = "cusp-true-north-v2";

const state = {
  seen: [false, false, false, false, false, false],
  landSeen: [false, false, false, false],
  statement: "",
  move: "",
  hasAnswered: false,
  sawOverview: false,
  revealedStatement: "",
  revealedMove: "",
  hasRevealed: false
};

let view = { screen: "welcome", need: 0 };
let armTimer = 0;
let currentInsight = null;
let lastPointer = false;
let backing = false;

const yesBtn = document.getElementById("yes");
const backBtn = document.getElementById("back");
const needNext = document.getElementById("need-next");
const landNext = document.getElementById("land-next");
const statement = document.getElementById("statement");
const moveField = document.getElementById("move");
const statusEl = document.getElementById("status");
const fallback = document.getElementById("share-fallback");
const shareText = document.getElementById("share-text");
const dialog = document.getElementById("confirm-restart");

document.addEventListener("pointerdown", () => { lastPointer = true; }, true);
document.addEventListener("keydown", () => { lastPointer = false; }, true);

function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      seen: state.seen,
      landSeen: state.landSeen,
      statement: state.statement,
      move: state.move,
      hasAnswered: state.hasAnswered,
      sawOverview: state.sawOverview,
      revealedStatement: state.revealedStatement,
      revealedMove: state.revealedMove,
      hasRevealed: state.hasRevealed
    }));
  } catch (err) {
    /* Private mode can refuse storage. The reflection still runs. */
  }
}

function restore() {
  try {
    const data = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (!data || typeof data !== "object") return;
    if (Array.isArray(data.seen) && data.seen.length === 6) {
      state.seen = data.seen.map(Boolean);
    }
    if (Array.isArray(data.landSeen) && data.landSeen.length === 4) {
      state.landSeen = data.landSeen.map(Boolean);
    }
    if (typeof data.statement === "string") state.statement = data.statement;
    if (typeof data.move === "string") state.move = data.move;
    if (typeof data.hasAnswered === "boolean") state.hasAnswered = data.hasAnswered;
    if (typeof data.sawOverview === "boolean") state.sawOverview = data.sawOverview;
    if (typeof data.revealedStatement === "string") state.revealedStatement = data.revealedStatement;
    if (typeof data.revealedMove === "string") state.revealedMove = data.revealedMove;
    if (typeof data.hasRevealed === "boolean") state.hasRevealed = data.hasRevealed;
  } catch (err) {
    /* Ignore a damaged saved session. */
  }
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function parseHash() {
  const raw = (location.hash || "#/").replace(/^#/, "");
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  const need = path.match(/^\/need\/([1-6])\/?$/);
  if (need) return { screen: "need", need: Number(need[1]) - 1 };
  const level = path.match(/^\/landscape\/([1-4])\/?$/);
  if (level) return { screen: "land", need: Number(level[1]) - 1 };
  if (path.startsWith("/landscape/overview")) return { screen: "land-overview", need: 0 };
  if (path.startsWith("/landscape/move")) return { screen: "land-move", need: 0 };
  if (path === "/landscape" || path.startsWith("/landscape/")) return { screen: "land-intro", need: 0 };
  if (path.startsWith("/framework")) return { screen: "framework", need: 0 };
  if (path.startsWith("/reflect")) return { screen: "reflect", need: 0 };
  if (path.startsWith("/insight")) return { screen: "insight", need: 0 };
  return { screen: "welcome", need: 0 };
}

function hrefFor(target) {
  if (target.screen === "need") return `#/need/${target.need + 1}`;
  if (target.screen === "land") return `#/landscape/${target.need + 1}`;
  if (target.screen === "land-intro") return "#/landscape";
  if (target.screen === "land-overview") return "#/landscape/overview";
  if (target.screen === "land-move") return "#/landscape/move";
  if (target.screen === "welcome") return "#/";
  return `#/${target.screen}`;
}

function gate(target) {
  const firstNeed = state.seen.findIndex((seen) => !seen);
  const needsDone = firstNeed === -1;
  const firstLevel = state.landSeen.findIndex((seen) => !seen);
  const levelsDone = firstLevel === -1;
  const later = ["land-intro", "land", "land-overview", "land-move", "insight"];

  if (target.screen === "welcome") return { screen: "welcome", need: 0 };
  if (target.screen === "need") {
    const max = needsDone ? 5 : firstNeed;
    return { screen: "need", need: Math.min(Math.max(target.need || 0, 0), max) };
  }
  if (!needsDone) return { screen: "need", need: Math.max(firstNeed, 0) };
  if (target.screen === "framework") return { screen: "framework", need: 0 };
  if (target.screen === "reflect") return { screen: "reflect", need: 0 };
  if (!state.hasAnswered && later.includes(target.screen)) return { screen: "reflect", need: 0 };
  if (target.screen === "land") {
    const max = levelsDone ? 3 : firstLevel;
    return { screen: "land", need: Math.min(Math.max(target.need || 0, 0), max) };
  }
  if (target.screen === "land-intro") return { screen: "land-intro", need: 0 };
  if (!levelsDone && (target.screen === "land-overview" || target.screen === "land-move" || target.screen === "insight")) {
    return { screen: "land", need: Math.max(firstLevel, 0) };
  }
  if ((target.screen === "land-move" || target.screen === "insight") && !state.sawOverview) {
    return { screen: "land-overview", need: 0 };
  }
  if (target.screen === "insight" && !state.hasRevealed) return { screen: "land-move", need: 0 };
  if (target.screen === "land-overview" || target.screen === "land-move" || target.screen === "insight") {
    return { screen: target.screen, need: 0 };
  }
  return { screen: "welcome", need: 0 };
}

function logicalPrev(target) {
  if (target.screen === "need") {
    if (target.need > 0) return { screen: "need", need: target.need - 1 };
    return { screen: "welcome", need: 0 };
  }
  if (target.screen === "framework") return { screen: "need", need: 5 };
  if (target.screen === "reflect") return { screen: "framework", need: 0 };
  if (target.screen === "land-intro") return { screen: "reflect", need: 0 };
  if (target.screen === "land") {
    if (target.need > 0) return { screen: "land", need: target.need - 1 };
    return { screen: "land-intro", need: 0 };
  }
  if (target.screen === "land-overview") return { screen: "land", need: 3 };
  if (target.screen === "land-move") return { screen: "land-overview", need: 0 };
  if (target.screen === "insight") return { screen: "land-move", need: 0 };
  return null;
}

function depth() {
  return history.state && history.state.app === "truenorth" ? history.state.depth || 0 : 0;
}

function goForward(target) {
  const next = gate(target);
  if (next.screen === view.screen && next.need === view.need && location.hash === hrefFor(next)) return;
  const payload = { app: "truenorth", screen: next.screen, need: next.need, depth: depth() + 1 };
  history.pushState(payload, "", hrefFor(next));
  render(next, { focus: true });
}

function goBack() {
  const prev = logicalPrev(view);
  if (!prev || backing) return;
  if (depth() > 0) {
    backing = true;
    history.back();
    return;
  }
  const payload = { app: "truenorth", screen: prev.screen, need: prev.need, depth: 0 };
  history.pushState(payload, "", hrefFor(prev));
  render(prev, { focus: true });
}

function setBack(show) {
  backBtn.disabled = !show;
  backBtn.style.visibility = show ? "visible" : "hidden";
  backBtn.setAttribute("aria-hidden", show ? "false" : "true");
  if (show) backBtn.removeAttribute("tabindex");
  else backBtn.setAttribute("tabindex", "-1");
}

function titleFor(target) {
  if (target.screen === "need") return `${NEEDS[target.need].name} · True North`;
  if (target.screen === "framework") return "The framework · True North";
  if (target.screen === "reflect") return "Your statement · True North";
  if (target.screen === "land-intro") return "The strategic landscape · True North";
  if (target.screen === "land") return `${LEVELS[target.need].name} · True North`;
  if (target.screen === "land-overview") return "The landscape · True North";
  if (target.screen === "land-move") return "One big move · True North";
  if (target.screen === "insight") return "Your guru insight · True North";
  return "Discover your True North";
}

function iconSvg(name) {
  return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
}

function updateDots(activeIndex) {
  const firstUnseen = state.seen.findIndex((seen) => !seen);
  const buttons = document.querySelectorAll("#dots button");
  buttons.forEach((btn, index) => {
    const current = activeIndex === index;
    const reachable = state.seen[index] || index === firstUnseen || (firstUnseen === -1 && current);
    const open = state.seen[index] || index === firstUnseen || firstUnseen === -1;
    btn.disabled = !open;
    btn.classList.toggle("is-current", current);
    btn.classList.toggle("is-seen", state.seen[index]);
    if (current) btn.setAttribute("aria-current", "step");
    else btn.removeAttribute("aria-current");
    const name = NEEDS[index].name;
    btn.setAttribute("aria-label", reachable || open
      ? (current ? `${name}, current need` : name)
      : `${name}, not yet`);
  });
}

function armNeed(index) {
  window.clearTimeout(armTimer);
  const note = document.getElementById("need-wait");
  const apply = (ready) => {
    needNext.setAttribute("aria-disabled", ready ? "false" : "true");
    needNext.classList.toggle("is-waiting", !ready);
    note.textContent = ready ? "When you are ready, continue." : "Take a moment with this need.";
  };
  if (state.seen[index]) {
    apply(true);
    return;
  }
  apply(false);
  const delay = reducedMotion() ? 200 : 500;
  armTimer = window.setTimeout(() => apply(true), delay);
}

function fillNeed(index) {
  const need = NEEDS[index];
  document.getElementById("need-count").textContent = `Need ${index + 1} of 6`;
  document.getElementById("need-credit").hidden = index !== 0;
  document.getElementById("need-icon").innerHTML = iconSvg(need.icon);
  document.getElementById("need-kind").textContent = need.kind;
  const title = document.getElementById("need-title");
  title.textContent = need.name;
  document.getElementById("need-def").textContent = need.definition;
  document.getElementById("need-body").textContent = need.note;
  needNext.textContent = index === 5 ? "See the framework" : "Continue";
  updateDots(index);
  armNeed(index);
}

function updateLandDots(activeIndex) {
  const firstUnseen = state.landSeen.findIndex((seen) => !seen);
  document.querySelectorAll("#land-dots button").forEach((btn, index) => {
    const current = activeIndex === index;
    const open = state.landSeen[index] || index === firstUnseen || firstUnseen === -1;
    btn.disabled = !open;
    btn.classList.toggle("is-current", current);
    btn.classList.toggle("is-seen", state.landSeen[index]);
    if (current) btn.setAttribute("aria-current", "step");
    else btn.removeAttribute("aria-current");
    const name = LEVELS[index].name;
    btn.setAttribute("aria-label", open
      ? (current ? `${name}, current level` : name)
      : `${name}, not yet`);
  });
}

function armLand(index) {
  window.clearTimeout(armTimer);
  const note = document.getElementById("land-wait");
  const apply = (ready) => {
    landNext.setAttribute("aria-disabled", ready ? "false" : "true");
    landNext.classList.toggle("is-waiting", !ready);
    note.textContent = ready ? "When you are ready, continue." : "Take a moment with this level.";
  };
  if (state.landSeen[index]) {
    apply(true);
    return;
  }
  apply(false);
  const delay = reducedMotion() ? 200 : 500;
  armTimer = window.setTimeout(() => apply(true), delay);
}

function fillLand(index) {
  const level = LEVELS[index];
  document.getElementById("land-count").textContent = `Level ${index + 1} of 4`;
  document.getElementById("land-icon").innerHTML = iconSvg(level.icon);
  document.getElementById("land-kind").textContent = level.kind;
  document.getElementById("land-title").textContent = level.name;
  document.getElementById("land-def").textContent = level.definition;
  document.getElementById("land-body").textContent = level.note;
  landNext.textContent = index === 3 ? "See the landscape" : "Continue";
  updateLandDots(index);
  armLand(index);
}

function fillInsight() {
  const insight = createInsight(state.revealedStatement, state.revealedMove);
  currentInsight = insight;
  const body = document.getElementById("insight-body");
  body.replaceChildren();
  for (const paragraph of insight.paragraphs) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    body.appendChild(p);
  }
  document.getElementById("step-label").textContent = insight.stepLabel;
  document.getElementById("step-text").textContent = insight.step;
  document.getElementById("ask-label").textContent = insight.questionLabel;
  document.getElementById("ask-text").textContent = insight.question;
  statusEl.textContent = "";
  fallback.hidden = true;
}

function replay(screenEl) {
  const rise = screenEl.querySelector(":scope > .rise, :scope > form.rise");
  if (!rise) return;
  rise.style.animation = "none";
  void rise.offsetWidth;
  rise.style.animation = "";
}

function focusHeading(screenEl) {
  const heading = screenEl.querySelector("h1");
  if (!heading) return;
  const ring = !lastPointer;
  try {
    heading.focus({ preventScroll: true, focusVisible: ring });
  } catch (err) {
    heading.focus();
  }
}

function render(target, { focus = false } = {}) {
  window.clearTimeout(armTimer);
  view = target;
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.toggle("is-active", screen.dataset.screen === target.screen);
  });
  setBack(target.screen !== "welcome");
  document.title = `${titleFor(target)} | CUSP`;

  if (target.screen === "need") fillNeed(target.need);
  if (target.screen === "land") fillLand(target.need);
  if (target.screen === "insight") fillInsight();
  if (target.screen === "reflect") statement.value = state.statement;
  if (target.screen === "land-move") moveField.value = state.move;
  if (target.screen === "land-overview") {
    state.sawOverview = true;
    persist();
  }

  const active = document.querySelector(".screen.is-active");
  replay(active);
  window.scrollTo(0, 0);
  if (focus) focusHeading(active);
}

function shareUrl() {
  return new URL("./", location.href).href;
}

function plainInsight() {
  const footer = document.getElementById("legal").textContent.trim();
  const text = insightPlainText(currentInsight || createInsight(state.revealedStatement, state.revealedMove), shareUrl());
  if (text.includes(footer)) return text;
  return `${text}\n${footer}`;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    /* Fall through to the manual selection box. */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch (err) {
    return false;
  }
}

function showFallback(text) {
  fallback.hidden = false;
  shareText.value = text;
  shareText.focus();
  shareText.select();
}

function restart() {
  state.seen = [false, false, false, false, false, false];
  state.landSeen = [false, false, false, false];
  state.statement = "";
  state.move = "";
  state.hasAnswered = false;
  state.sawOverview = false;
  state.revealedStatement = "";
  state.revealedMove = "";
  state.hasRevealed = false;
  statement.value = "";
  moveField.value = "";
  persist();
  history.replaceState({ app: "truenorth", screen: "welcome", need: 0, depth: 0 }, "", "#/");
  render({ screen: "welcome", need: 0 }, { focus: true });
}

yesBtn.disabled = false;

yesBtn.addEventListener("click", () => {
  goForward({ screen: "need", need: 0 });
});

backBtn.addEventListener("click", () => goBack());

needNext.addEventListener("click", () => {
  if (needNext.getAttribute("aria-disabled") === "true") return;
  const index = view.need;
  if (!state.seen[index]) {
    state.seen[index] = true;
    persist();
  }
  if (index < 5) goForward({ screen: "need", need: index + 1 });
  else goForward({ screen: "framework" });
});

document.getElementById("dots").addEventListener("click", (event) => {
  const btn = event.target.closest("button");
  if (!btn || btn.disabled) return;
  const need = Number(btn.dataset.need);
  if (view.screen === "need" && view.need === need) return;
  goForward({ screen: "need", need });
});

document.getElementById("to-reflect").addEventListener("click", () => {
  goForward({ screen: "reflect" });
});

statement.addEventListener("input", () => {
  state.statement = statement.value;
  persist();
});

document.getElementById("reflect-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.statement = statement.value;
  state.hasAnswered = true;
  persist();
  goForward({ screen: "land-intro" });
});

document.getElementById("land-begin").addEventListener("click", () => {
  goForward({ screen: "land", need: 0 });
});

landNext.addEventListener("click", () => {
  if (landNext.getAttribute("aria-disabled") === "true") return;
  const index = view.need;
  if (!state.landSeen[index]) {
    state.landSeen[index] = true;
    persist();
  }
  if (index < 3) goForward({ screen: "land", need: index + 1 });
  else goForward({ screen: "land-overview" });
});

document.getElementById("land-dots").addEventListener("click", (event) => {
  const btn = event.target.closest("button");
  if (!btn || btn.disabled) return;
  const level = Number(btn.dataset.level);
  if (view.screen === "land" && view.need === level) return;
  goForward({ screen: "land", need: level });
});

document.getElementById("to-move").addEventListener("click", () => {
  state.sawOverview = true;
  persist();
  goForward({ screen: "land-move" });
});

moveField.addEventListener("input", () => {
  state.move = moveField.value;
  persist();
});

document.getElementById("move-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.move = moveField.value;
  state.revealedStatement = state.statement;
  state.revealedMove = state.move;
  state.hasRevealed = true;
  persist();
  goForward({ screen: "insight" });
});

document.getElementById("copy").addEventListener("click", async () => {
  const text = plainInsight();
  const ok = await copyText(text);
  if (ok) {
    statusEl.textContent = "Insight copied.";
    fallback.hidden = true;
  } else {
    statusEl.textContent = "Select the insight below and copy it.";
    showFallback(text);
  }
});

document.getElementById("share").addEventListener("click", async () => {
  const text = plainInsight();
  const url = shareUrl();
  if (navigator.share) {
    try {
      await navigator.share({ title: "Discover your True North", text, url });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  const ok = await copyText(text);
  statusEl.textContent = ok
    ? "Sharing is not available in this browser. The insight has been copied so you can paste it."
    : "Sharing is not available in this browser. Select the text below to copy it.";
  if (!ok) showFallback(text);
});

document.getElementById("restart").addEventListener("click", () => {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else restart();
});
document.getElementById("confirm-keep").addEventListener("click", () => dialog.close());
document.getElementById("confirm-clear").addEventListener("click", () => {
  dialog.close();
  restart();
});

window.addEventListener("popstate", () => {
  backing = false;
  const next = gate(parseHash());
  const hash = hrefFor(next);
  if ((location.hash || "#/") !== hash) {
    history.replaceState({
      app: "truenorth",
      screen: next.screen,
      need: next.need,
      depth: depth()
    }, "", hash);
  }
  render(next, { focus: true });
});

restore();
statement.value = state.statement;
moveField.value = state.move;
const initial = gate(parseHash());
history.replaceState({
  app: "truenorth",
  screen: initial.screen,
  need: initial.need,
  depth: 0
}, "", hrefFor(initial));
render(initial, { focus: false });
