import { createInsight, insightPlainText } from "./insight.js";
import { TRUENORTH_SHEET_ENDPOINT, APP_VERSION } from "./config.js";

const NEEDS = [
  {
    id: "certainty",
    name: "Certainty",
    kind: "Personality need",
    icon: "anchor",
    definition: "You need to feel safe and to know what's coming.",
    note: "Certainty and variety involve a trade-off. More of one often costs some of the other. Held as an integrated whole, you can feel safe without closing the door on change."
  },
  {
    id: "variety",
    name: "Variety",
    kind: "Personality need",
    icon: "spark",
    definition: "You need change, surprise and stimulation.",
    note: "Variety and certainty involve a trade-off. More surprise often costs some safety, and more safety often costs some surprise. As an integrated whole, both can breathe."
  },
  {
    id: "significance",
    name: "Significance",
    kind: "Personality need",
    icon: "star",
    definition: "You need to feel that you matter.",
    note: "Significance and love and connection involve a trade-off. Standing apart and belonging each cost something of the other. As an integrated whole, you can matter and still belong."
  },
  {
    id: "connection",
    name: "Love and connection",
    kind: "Personality need",
    icon: "hearts",
    definition: "You need to feel close to others and feel like you belong.",
    note: "Connection and significance involve a trade-off. Belonging and standing apart each cost something of the other when one is pushed to an extreme. As an integrated whole, you can belong and still be distinct."
  },
  {
    id: "growth",
    name: "Growth",
    kind: "Need of the soul",
    icon: "sprout",
    definition: "You need to expand and become.",
    note: "Growth does not trade off against the other needs. It underpins them, and it can grow underneath an integrated whole."
  },
  {
    id: "contribution",
    name: "Contribution",
    kind: "Need of the soul",
    icon: "hand",
    definition: "You need to give beyond yourself.",
    note: "Contribution does not trade off against the other needs. With growth, it is the ground they stand on."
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

const STORAGE_KEY = "cusp-true-north-v3";

const CONSENT_TEXT = "Yes, Marius Oosthuizen (CUSP) may email me occasional follow-ups about True North. I can unsubscribe at any time by replying.";

const state = {
  seen: [false, false, false, false, false, false],
  landSeen: [false, false, false, false],
  crossroads: "",
  statement: "",
  move: "",
  hasAnswered: false,
  hasMoved: false,
  sawOverview: false,
  revealedCrossroads: "",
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
const crossroadsField = document.getElementById("crossroads");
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
      crossroads: state.crossroads,
      statement: state.statement,
      move: state.move,
      hasAnswered: state.hasAnswered,
      hasMoved: state.hasMoved,
      sawOverview: state.sawOverview,
      revealedCrossroads: state.revealedCrossroads,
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
    if (typeof data.crossroads === "string") state.crossroads = data.crossroads;
    if (typeof data.statement === "string") state.statement = data.statement;
    if (typeof data.move === "string") state.move = data.move;
    if (typeof data.hasAnswered === "boolean") state.hasAnswered = data.hasAnswered;
    if (typeof data.hasMoved === "boolean") state.hasMoved = data.hasMoved;
    if (typeof data.sawOverview === "boolean") state.sawOverview = data.sawOverview;
    if (typeof data.revealedCrossroads === "string") state.revealedCrossroads = data.revealedCrossroads;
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
  if (raw.startsWith("r=")) return { screen: "shared", need: 0 };
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  if (path.startsWith("/crossroads")) return { screen: "crossroads", need: 0 };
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
  if (target.screen === "crossroads") return "#/crossroads";
  if (target.screen === "shared") return location.hash || "#/";
  if (target.screen === "welcome") return "#/";
  return `#/${target.screen}`;
}

function gate(target) {
  if (target.screen === "need") {
    return { screen: "need", need: Math.min(5, Math.max(0, target.need || 0)) };
  }
  if (target.screen === "land") {
    return { screen: "land", need: Math.min(3, Math.max(0, target.need || 0)) };
  }
  const known = ["welcome", "crossroads", "framework", "reflect", "land-intro", "land-overview", "land-move", "insight", "shared"];
  if (known.includes(target.screen)) return { screen: target.screen, need: 0 };
  return { screen: "welcome", need: 0 };
}

function logicalPrev(target) {
  if (target.screen === "crossroads") return { screen: "welcome", need: 0 };
  if (target.screen === "need") {
    if (target.need > 0) return { screen: "need", need: target.need - 1 };
    return { screen: "crossroads", need: 0 };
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
  if (target.screen === "crossroads") return "Your crossroads · True North";
  if (target.screen === "shared") return "A shared compass · True North";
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
  document.querySelectorAll("#dots button").forEach((btn, index) => {
    const current = activeIndex === index;
    btn.disabled = false;
    btn.classList.toggle("is-current", current);
    btn.classList.toggle("is-seen", index === activeIndex || state.seen[index]);
    if (current) btn.setAttribute("aria-current", "step");
    else btn.removeAttribute("aria-current");
    const name = NEEDS[index].name;
    btn.setAttribute("aria-label", current ? `${name}, current need` : name);
  });
}

function armNeed() {
  window.clearTimeout(armTimer);
  needNext.setAttribute("aria-disabled", "false");
  needNext.classList.remove("is-waiting");
  document.getElementById("need-wait").textContent = "Swipe for the next card, or continue.";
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
  armNeed();
}

function updateLandDots(activeIndex) {
  const firstUnseen = state.landSeen.findIndex((seen) => !seen);
  document.querySelectorAll("#land-dots button").forEach((btn, index) => {
    const current = activeIndex === index;
    const open = true;
    btn.disabled = false;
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

function armLand() {
  window.clearTimeout(armTimer);
  landNext.setAttribute("aria-disabled", "false");
  landNext.classList.remove("is-waiting");
  document.getElementById("land-wait").textContent = "Swipe for the next card, or continue.";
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
  armLand();
}

function fillInsight() {
  const insight = createInsight(state.revealedCrossroads, state.revealedStatement, state.revealedMove);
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
  const typeEl = document.getElementById("compass-type");
  const futuresEl = document.getElementById("futures");
  if (typeEl) typeEl.textContent = insight.type ? insight.type.name : "";
  const essence = document.getElementById("compass-essence");
  if (essence) essence.textContent = insight.type ? insight.type.essence : "";
  const mapText = document.getElementById("map-text");
  const mirrorText = document.getElementById("mirror-text");
  if (mapText) mapText.textContent = insight.map || "";
  if (mirrorText) mirrorText.textContent = insight.mirror || "";
  const mail = document.getElementById("map-mirror-mail");
  if (mail && insight.type) {
    mail.href = `mailto:marius@cuspforesight.com?subject=${encodeURIComponent(`True North Map & Mirror - ${insight.type.name}`)}`;
  }
  if (futuresEl) futuresEl.textContent = insight.futures || "";
  statusEl.textContent = "";
  fallback.hidden = true;
  drawShareCards(insight);
  const link = document.getElementById("result-link");
  if (link) link.value = resultUrl(insight);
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
  if (target.screen === "crossroads") crossroadsField.value = state.crossroads;
  if (target.screen === "reflect") statement.value = state.statement;
  if (target.screen === "land-move") moveField.value = state.move;
  if (target.screen === "shared") showShared();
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
  const text = insightPlainText(
    currentInsight || createInsight(state.revealedCrossroads, state.revealedStatement, state.revealedMove),
    resultUrl(currentInsight)
  );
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
  state.crossroads = "";
  state.statement = "";
  state.move = "";
  state.hasAnswered = false;
  state.hasMoved = false;
  state.sawOverview = false;
  state.revealedCrossroads = "";
  state.revealedStatement = "";
  state.revealedMove = "";
  state.hasRevealed = false;
  crossroadsField.value = "";
  statement.value = "";
  moveField.value = "";
  persist();
  history.replaceState({ app: "truenorth", screen: "welcome", need: 0, depth: 0 }, "", "#/");
  render({ screen: "welcome", need: 0 }, { focus: true });
}

function encodeResult(insight) {
  const payload = {
    t: insight.type.id,
    n: insight.type.name,
    l: String(insight.headline || "").slice(0, 140)
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  bytes.forEach((bite) => { binary += String.fromCharCode(bite); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeResult(hashBody) {
  try {
    const raw = hashBody.replace(/^r=/, "").replace(/-/g, "+").replace(/_/g, "/");
    const padded = raw + "===".slice((raw.length + 3) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (err) {
    return null;
  }
}

function resultUrl(insight) {
  if (!insight || !insight.type) return new URL("./", location.href).href;
  const url = new URL("./", location.href);
  url.hash = `r=${encodeResult(insight)}`;
  return url.href;
}

function showShared() {
  const data = decodeResult((location.hash || "").replace(/^#/, ""));
  const type = document.getElementById("shared-type");
  const line = document.getElementById("shared-line");
  if (!data) {
    type.textContent = "This link could not be read.";
    line.textContent = "You can still find your own compass.";
    return;
  }
  type.textContent = data.n || "A compass";
  line.textContent = data.l || "";
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = trial;
    }
  }
  const used = lines.join(" ");
  const rest = words.slice(used ? used.split(/\s+/).length : 0);
  if (lines.length === maxLines - 1 && (rest.length > 1 || (line && ctx.measureText(line).width > maxWidth))) {
    let last = line;
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines.push(`${last}…`);
  } else if (line) {
    lines.push(line);
  }
  return lines.slice(0, maxLines);
}

function drawCompassMark(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#7DC3C6";
  ctx.lineWidth = Math.max(4, radius * 0.05);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#E8452C";
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.78);
  ctx.lineTo(radius * 0.16, radius * 0.05);
  ctx.lineTo(0, -radius * 0.08);
  ctx.lineTo(-radius * 0.16, radius * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#BFE6D8";
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.72);
  ctx.lineTo(radius * 0.14, radius * 0.02);
  ctx.lineTo(0, radius * 0.12);
  ctx.lineTo(-radius * 0.14, radius * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3ee0d0";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWordmark(ctx, x, y, size, align) {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 ${size}px Montserrat, sans-serif`;
  const cus = "CUS";
  const i = "i";
  const p = "P";
  const gap = size * 0.08;
  const width = ctx.measureText(cus).width + ctx.measureText(i).width * 0.7 + ctx.measureText(p).width + gap * 2;
  let start = x;
  if (align === "center") start = x - width / 2;
  if (align === "right") start = x - width;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(cus, start, y);
  const afterCus = start + ctx.measureText(cus).width + gap;
  ctx.fillStyle = "#3ee0d0";
  ctx.font = `600 ${size * 0.55}px Montserrat, sans-serif`;
  ctx.fillText(i, afterCus, y + size * 0.12);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${size}px Montserrat, sans-serif`;
  ctx.fillText(p, afterCus + size * 0.35, y);
  ctx.restore();
}

function drawShareCards(insight) {
  const linkedin = document.getElementById("card-linkedin");
  const story = document.getElementById("card-story");
  if (!linkedin || !story || !insight || !insight.type) return;
  const paint = () => {
    paintCard(linkedin, insight, false);
    paintCard(story, insight, true);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
  else paint();
  const url = resultUrl(insight);
  const linkedinLink = document.getElementById("share-linkedin");
  const whatsapp = document.getElementById("share-whatsapp");
  const blurb = `${insight.type.name}. ${insight.headline || ""} Find yours at cuspforesight.com/truenorth`;
  if (linkedinLink) {
    linkedinLink.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  }
  if (whatsapp) {
    whatsapp.href = `https://wa.me/?text=${encodeURIComponent(blurb + " " + url)}`;
  }
}

function paintCard(canvas, insight, story) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#0B2447");
  gradient.addColorStop(1, "#1F6FB5");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const bar = ctx.createLinearGradient(0, 0, width, 0);
  bar.addColorStop(0, "#2F6DB0");
  bar.addColorStop(0.55, "#7DC3C6");
  bar.addColorStop(1, "#BFE6D8");
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, width, story ? 16 : 10);
  if (story) {
    drawCompassMark(ctx, width / 2, 520, 210);
    ctx.textAlign = "center";
    ctx.fillStyle = "#BFE6D8";
    ctx.font = "700 36px Montserrat, sans-serif";
    ctx.fillText("YOUR COMPASS", width / 2, 860);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 78px Montserrat, sans-serif";
    const nameLines = wrapLines(ctx, insight.type.name, width - 160, 3);
    nameLines.forEach((line, index) => ctx.fillText(line, width / 2, 980 + index * 92));
    ctx.font = "600 40px Nunito, sans-serif";
    ctx.fillStyle = "#E7F3F4";
    const quote = wrapLines(ctx, insight.headline || "", width - 180, 5);
    quote.forEach((line, index) => ctx.fillText(line, width / 2, 1320 + index * 56));
    drawWordmark(ctx, width / 2, 1760, 54, "center");
    ctx.fillStyle = "#7DC3C6";
    ctx.font = "700 32px Montserrat, sans-serif";
    ctx.fillText("Find yours at cuspforesight.com/truenorth", width / 2, 1840);
  } else {
    drawCompassMark(ctx, 230, 320, 150);
    ctx.textAlign = "left";
    ctx.fillStyle = "#BFE6D8";
    ctx.font = "700 22px Montserrat, sans-serif";
    ctx.fillText("YOUR COMPASS", 460, 150);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 52px Montserrat, sans-serif";
    const nameLines = wrapLines(ctx, insight.type.name, 680, 2);
    nameLines.forEach((line, index) => ctx.fillText(line, 460, 230 + index * 64));
    ctx.font = "600 28px Nunito, sans-serif";
    ctx.fillStyle = "#E7F3F4";
    const quote = wrapLines(ctx, insight.headline || "", 680, 3);
    quote.forEach((line, index) => ctx.fillText(line, 460, 390 + index * 40));
    drawWordmark(ctx, 460, 560, 36, "left");
    ctx.fillStyle = "#7DC3C6";
    ctx.font = "700 22px Montserrat, sans-serif";
    ctx.fillText("Find yours at cuspforesight.com/truenorth", 680, 560);
  }
}

function downloadCanvas(canvas, filename) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
      resolve(true);
    }, "image/png");
  });
}

function skipToCompass() {
  if (!state.hasAnswered) {
    goForward({ screen: "reflect" });
    return;
  }
  if (!state.hasMoved) {
    goForward({ screen: "land-move" });
    return;
  }
  state.revealedCrossroads = state.crossroads;
  state.revealedStatement = state.statement;
  state.revealedMove = state.move;
  state.hasRevealed = true;
  persist();
  goForward({ screen: "insight" });
}

function bindSwipe(element, next, previous) {
  let startX = 0;
  element.addEventListener("touchstart", (event) => {
    startX = event.changedTouches[0].clientX;
  }, { passive: true });
  element.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - startX;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) next();
    else previous();
  }, { passive: true });
}

function advanceNeed(step) {
  const index = view.need + step;
  if (view.screen !== "need") return;
  if (index < 0) {
    goBack();
    return;
  }
  state.seen[view.need] = true;
  persist();
  if (index > 5) goForward({ screen: "framework" });
  else goForward({ screen: "need", need: index });
}

function advanceLand(step) {
  const index = view.need + step;
  if (view.screen !== "land") return;
  if (index < 0) {
    goBack();
    return;
  }
  state.landSeen[view.need] = true;
  persist();
  if (index > 3) goForward({ screen: "land-overview" });
  else goForward({ screen: "land", need: index });
}

function prepareEmailForm() {
  const form = document.getElementById("email-capture");
  const send = document.getElementById("email-send");
  const off = document.getElementById("email-off");
  if (!form || !send) return;
  const ready = Boolean(TRUENORTH_SHEET_ENDPOINT);
  send.disabled = !ready;
  if (off) off.hidden = ready;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.getElementById("email-status");
    if (!TRUENORTH_SHEET_ENDPOINT) {
      status.textContent = "Signup is switched off. Nothing was sent.";
      return;
    }
    const email = document.getElementById("signup-email").value.trim();
    const name = document.getElementById("signup-name").value.trim();
    const consent = document.getElementById("signup-consent").checked;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.textContent = "Enter an email address Marius can reply to.";
      return;
    }
    if (!consent) {
      status.textContent = "Tick the box if you want these emails. It stays unticked until you do.";
      return;
    }
    send.disabled = true;
    status.textContent = "Sending…";
    try {
      await fetch(TRUENORTH_SHEET_ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          name,
          email,
          consent: true,
          consent_text: CONSENT_TEXT,
          compass_type: currentInsight && currentInsight.type ? currentInsight.type.name : "",
          interest_map_mirror: document.getElementById("signup-interest").checked === true,
          source: APP_VERSION
        })
      });
      status.textContent = "Sent. Only your name, email and compass type were included. Follow-ups, if you receive them, come from marius@cuspforesight.com.";
    } catch (err) {
      status.textContent = "That did not send. Nothing left this device. You can try again.";
      send.disabled = false;
    }
  });
}

yesBtn.disabled = false;

yesBtn.addEventListener("click", () => {
  goForward({ screen: "crossroads" });
});

document.getElementById("cross-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.crossroads = crossroadsField.value;
  persist();
  goForward({ screen: "need", need: 0 });
});
crossroadsField.addEventListener("input", () => {
  state.crossroads = crossroadsField.value;
  persist();
});

backBtn.addEventListener("click", () => goBack());

document.querySelectorAll("[data-skip], #skip-needs").forEach((button) => {
  button.addEventListener("click", () => skipToCompass());
});

bindSwipe(document.getElementById("screen-need"), () => advanceNeed(1), () => advanceNeed(-1));
bindSwipe(document.getElementById("screen-land"), () => advanceLand(1), () => advanceLand(-1));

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
  state.hasMoved = true;
  state.revealedCrossroads = state.crossroads;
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

document.getElementById("download-linkedin").addEventListener("click", () => {
  downloadCanvas(document.getElementById("card-linkedin"), "true-north-linkedin.png");
});
document.getElementById("download-story").addEventListener("click", () => {
  downloadCanvas(document.getElementById("card-story"), "true-north-story.png");
});
document.getElementById("share-image").addEventListener("click", async () => {
  const canvas = document.getElementById("card-linkedin");
  const url = currentInsight ? resultUrl(currentInsight) : shareUrl();
  const text = currentInsight
    ? `${currentInsight.type.name}. Find yours at cuspforesight.com/truenorth`
    : "Find your True North";
  if (navigator.share && canvas.toBlob) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    const file = new File([blob], "true-north-linkedin.png", { type: "image/png" });
    const payload = { title: "Discover your True North", text, url };
    if (navigator.canShare && navigator.canShare({ files: [file] })) payload.files = [file];
    try {
      await navigator.share(payload);
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  const copied = await copyText(`${text} ${url}`);
  statusEl.textContent = copied
    ? "Sharing the image is not available here. The link has been copied."
    : "Sharing is not available in this browser.";
});
document.getElementById("copy-link").addEventListener("click", async () => {
  const copied = await copyText(document.getElementById("result-link").value);
  statusEl.textContent = copied ? "Link copied." : "Select the link and copy it.";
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
crossroadsField.value = state.crossroads;
statement.value = state.statement;
moveField.value = state.move;
prepareEmailForm();
const initial = gate(parseHash());
history.replaceState({
  app: "truenorth",
  screen: initial.screen,
  need: initial.need,
  depth: 0
}, "", hrefFor(initial));
render(initial, { focus: false });
