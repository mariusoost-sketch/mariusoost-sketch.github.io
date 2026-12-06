#!/usr/bin/env node
/* Reproducible Monte Carlo for the Destiny Game.
   Usage: node game/tools/simulate.js [--games 50000]
   Reports Spearman ρ between P3 and finishing position before and after the board retune.
   "Finishing position" is the square a player is on when the first player reaches 100
   (higher is further ahead). The card figure is the same correlation on each card's
   mean P3 and mean square. That card figure is the one that sat near −0.84. */
'use strict';

const fs = require('fs');
const path = require('path');

const gamesArg = process.argv.indexOf('--games');
const N = gamesArg >= 0 ? Math.max(1000, +process.argv[gamesArg + 1] || 50000) : 50000;

function spearman(xs, ys) {
  const n = xs.length;
  const rank = (arr) => {
    const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const r = new Array(n);
    for (let i = 0; i < n;) {
      let j = i;
      while (j < n && idx[j][0] === idx[i][0]) j++;
      const avg = (i + j - 1) / 2;
      for (let k = i; k < j; k++) r[idx[k][1]] = avg;
      i = j;
    }
    return r;
  };
  const rx = rank(xs), ry = rank(ys);
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += rx[i]; my += ry[i]; }
  mx /= n; my /= n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const a = rx[i] - mx, b = ry[i] - my;
    num += a * b; dx += a * a; dy += b * b;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

function loadLive() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const board = JSON.parse(html.match(/window\.BOARD = (\{.*?\});\n/s)[1]);
  const fake = {};
  const src = html.slice(html.indexOf('/* Snakes and Ladders: The Destiny Game. Game rules'), html.indexOf('root.GameCore'));
  // The assignment line is after the slice end. Eval the whole engine block.
  const block = html.slice(
    html.indexOf('/* Snakes and Ladders: The Destiny Game. Game rules'),
    html.indexOf('</script>', html.indexOf('root.GameCore'))
  );
  eval(block.replace('})(typeof window !== \'undefined\' ? window : globalThis);', '})(fake);'));
  return { GC: fake.GameCore, elements: board.elements.map(e => ({ id: e.id, kind: e.kind, start: e.start, end: e.end, band: e.band, title: e.title })) };
}

/* Previous rules, kept here so the "before" number can be reproduced after the page changed. */
const LEGACY = [
  ['ladder-clean-water', 'L', 1, 9, 33],
  ['ladder-school-and-skills', 'L', 1, 4, 15],
  ['ladder-energy-and-shelter', 'L', 2, 21, 61],
  ['ladder-care-shared', 'L', 2, 39, 59],
  ['ladder-roads-and-tools', 'L', 3, 45, 66],
  ['ladder-decent-work', 'L', 3, 65, 87],
  ['ladder-voice-and-dignity', 'L', 4, 78, 99],
  ['ladder-trust-and-community', 'L', 4, 74, 92],
  ['snake-illness', 'S', 1, 38, 3],
  ['snake-living-in-fear', 'S', 1, 47, 8],
  ['snake-empty-plates', 'S', 2, 73, 25],
  ['snake-ecology-falters', 'S', 2, 71, 30],
  ['snake-no-work', 'S', 3, 69, 48],
  ['snake-unfair-shares', 'S', 3, 81, 44],
  ['snake-bonds-break', 'S', 4, 98, 77],
  ['snake-trust-drains-away', 'S', 4, 96, 76]
].map(([id, kind, band, start, end]) => ({ id, kind, band, start, end }));

const LEGACY_LINKS = {
  T: ['ladder-roads-and-tools'], I: ['ladder-roads-and-tools'],
  W: ['ladder-clean-water'], En: ['ladder-energy-and-shelter'],
  F: ['snake-empty-plates'], Sh: ['ladder-energy-and-shelter'],
  Ed: ['ladder-school-and-skills'], H: ['snake-illness'],
  Ec: ['snake-ecology-falters'],
  Cc: ['ladder-care-shared'], Ce: ['ladder-care-shared'],
  D: ['snake-unfair-shares'],
  In: ['ladder-decent-work', 'snake-no-work'],
  Vo: ['ladder-voice-and-dignity'], Rc: ['ladder-voice-and-dignity'],
  pT: ['ladder-trust-and-community', 'snake-trust-drains-away'],
  pL: ['snake-trust-drains-away'],
  pA: ['ladder-trust-and-community'],
  pF: ['snake-bonds-break'],
  pC: ['snake-bonds-break', 'ladder-trust-and-community']
};

function legacyCore() {
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gmean = xs => xs.some(x => x <= 0) ? 0 : Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);
  function heldScore(hand, ids) { return 0.3 + 0.6 * ids.filter(id => hand.has(id)).length / ids.length; }
  function hcdm(hand) {
    const v = {};
    for (const k in LEGACY_LINKS) v[k] = heldScore(hand, LEGACY_LINKS[k]);
    const secure = heldScore(hand, ['snake-living-in-fear']);
    const risk = 1 - secure;
    v.Hz = v.Ex = v.Vu = v.PI = risk;
    v.g = (heldScore(hand, ['snake-ecology-falters']) - 0.6) / 0.3;
    const tau = 0.5, phi0 = 0.5, sigma = 0.5, delta = 1, kRegen = 1;
    const Pr = gmean([v.T, v.I]);
    const bn = [v.W, v.En, v.F, v.Sh];
    const B = (bn.reduce((s, x) => s + x, 0) / 4) * Math.min(1, Math.min(...bn) / tau);
    const HC = gmean([v.Ed, v.H]);
    const Wb = gmean([B, HC]);
    const Sobj = 1 - Math.pow(v.Hz * v.Ex * v.Vu, 1 / 3);
    const Sperc = 1 - v.PI;
    const S = gmean([Sobj, Sperc]);
    const WbS = Wb * Math.pow(S, sigma);
    const Rg = 1 / (1 + Math.exp(-kRegen * v.g));
    const Lam = gmean([gmean([v.Ec, Rg]), gmean([v.Cc, v.Ce])]);
    const core = gmean([Pr, WbS, Lam]);
    const J = gmean([v.D, v.In, v.Vo, v.Rc]);
    const pi = gmean([v.pT, v.pL, v.pA, v.pF, v.pC]);
    const Phi = phi0 + (1 - phi0) * pi;
    const P = core * Math.pow(J, delta) * Phi;
    return { P };
  }
  function deal(elements, rand) {
    const hand = new Set();
    for (const kind of ['L', 'S']) {
      for (let band = 1; band <= 4; band++) {
        const pair = elements.filter(e => e.kind === kind && e.band === band);
        hand.add(pair[Math.floor(rand() * pair.length)].id);
      }
    }
    return hand;
  }
  function play(nPlayers, seed, quick) {
    const rand = rng(seed);
    const byStart = {};
    for (const e of LEGACY) byStart[e.start] = e;
    const players = [];
    for (let i = 0; i < nPlayers; i++) {
      const hand = deal(LEGACY, rand);
      players.push({ idx: i, pos: 1, hand, P: hcdm(hand).P });
    }
    let turn = 0, guard = 0, winner = null;
    const hits = {};
    while (winner == null && guard++ < 4000) {
      const p = players[turn];
      const face = 1 + Math.floor(rand() * 6);
      const roll = quick ? face * 3 : face;
      let target = Math.min(100, p.pos + roll);
      const el = byStart[target];
      let final = target;
      if (el) {
        hits[el.id] = (hits[el.id] || 0) + 1;
        if (el.kind === 'L') { if (p.hand.has(el.id)) final = el.end; }
        else if (p.hand.has(el.id)) { /* protected */ }
        else if (p.hand.has('ladder-trust-and-community')) final = target - Math.floor((target - el.end) / 2);
        else final = el.end;
      }
      p.pos = final;
      if (p.pos >= 100) { p.pos = 100; winner = turn; }
      else turn = (turn + 1) % nPlayers;
    }
    return { players, winner, hits };
  }
  return { play };
}

function summarise(label, rows, hits, nGames, nPlayers) {
  const Ps = [], pos = [];
  const wins = new Array(nPlayers).fill(0);
  const acc = {};
  for (const row of rows) {
    if (row.winner != null) wins[row.winner]++;
    for (const p of row.players) {
      Ps.push(p.P); pos.push(p.pos);
      for (const id of p.hand) {
        (acc[id] || (acc[id] = { P: 0, pos: 0, n: 0, wins: 0 }));
        acc[id].P += p.P; acc[id].pos += p.pos; acc[id].n++;
        if (p.idx === row.winner) acc[id].wins++;
      }
    }
  }
  const ids = Object.keys(acc);
  const card = spearman(ids.map(id => acc[id].P / acc[id].n), ids.map(id => acc[id].pos / acc[id].n));
  const player = spearman(Ps, pos);
  console.log(`\n${label}`);
  console.log(`  games ${rows.length}  players ${nPlayers}`);
  console.log(`  Spearman ρ  P3 vs finishing square (each player): ${player.toFixed(3)}`);
  console.log(`  Spearman ρ  mean P3 vs mean square (each card):    ${card.toFixed(3)}`);
  console.log(`  win rate by seat: ${wins.map(w => (100 * w / rows.length).toFixed(1) + '%').join('  ')}`);
  if (hits) {
    const list = Object.entries(hits).sort((a, b) => a[0].localeCompare(b[0]));
    const min = Math.min(...list.map(([, v]) => v)) / nGames;
    console.log(`  quick-play landings per game (min ${min.toFixed(3)}):`);
    for (const [id, v] of list) console.log(`    ${id.padEnd(32)} ${(v / nGames).toFixed(3)}`);
  }
  return { player, card, wins };
}

function runLegacy(nGames, nPlayers, quick) {
  const { play } = legacyCore();
  const rows = [];
  const hits = quick ? {} : null;
  for (let s = 1; s <= nGames; s++) {
    const g = play(nPlayers, s, quick);
    rows.push({ winner: g.winner, players: g.players });
    if (hits) for (const [id, v] of Object.entries(g.hits)) hits[id] = (hits[id] || 0) + v;
  }
  if (hits) for (const e of LEGACY) hits[e.id] = hits[e.id] || 0;
  return summarise(`BEFORE  ${quick ? 'quick' : 'normal'}  ${nPlayers} players`, rows, hits, nGames, nPlayers);
}

function runLive(GC, elements, nGames, nPlayers, quick) {
  const rows = [];
  const hits = quick ? {} : null;
  for (const e of elements) if (hits) hits[e.id] = 0;
  for (let s = 1; s <= nGames; s++) {
    const g = GC.newGame({
      elements,
      players: Array.from({ length: nPlayers }, (_, i) => ({ name: 'P' + (i + 1) })),
      seed: s,
      rules: { quickPlay: !!quick }
    });
    let snap = null;
    let guard = 0;
    while (!g.over && guard++ < 5000) {
      const res = GC.takeTurn(g);
      if (hits && res.event) hits[res.event.el.id]++;
      if (!snap && g.winner != null) {
        snap = g.players.map(p => ({ idx: p.idx, P: p.score.P, pos: p.pos, hand: p.hand }));
      }
    }
    const players = (snap || g.players.map(p => ({ idx: p.idx, P: p.score.P, pos: p.pos, hand: p.hand })));
    rows.push({ winner: g.winner, players });
  }
  return summarise(`AFTER   ${quick ? 'quick' : 'normal'}  ${nPlayers} players`, rows, hits, nGames, nPlayers);
}

function sameGame(GC, elements, seed) {
  function trace() {
    const g = GC.newGame({ elements, players: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }], seed });
    const hands = g.players.map(p => [...p.hand].sort().join(','));
    const rolls = [];
    let guard = 0;
    while (!g.over && guard++ < 30) {
      const r = GC.takeTurn(g);
      rolls.push([r.player, r.face, r.final, r.event ? r.event.type : '', r.shock ? 1 : 0].join(':'));
    }
    return { open: g.openingSeat, hands, rolls: rolls.join('|') };
  }
  const a = trace(), b = trace();
  if (a.open !== b.open || a.hands.join(';') !== b.hands.join(';') || a.rolls !== b.rolls) {
    throw new Error('seed ' + seed + ' was not reproducible');
  }
}

const live = loadLive();
sameGame(live.GC, live.elements, 1);
sameGame(live.GC, live.elements, 42);
sameGame(live.GC, live.elements, 99991);
console.log('Seed check: the same seed deals the same hands, opening seat and rolls.');

const main = N;
const side = Math.max(5000, Math.round(main / 2));
console.log(`Monte Carlo. Headline sample ${main} games. Side samples ${side}.`);

const before2 = runLegacy(main, 2, false);
const before4 = runLegacy(side, 4, false);
const beforeQ2 = runLegacy(Math.min(side, 20000), 2, true);
const beforeQ4 = runLegacy(Math.min(side, 20000), 4, true);

const after2 = runLive(live.GC, live.elements, main, 2, false);
const after4 = runLive(live.GC, live.elements, side, 4, false);
const afterQ2 = runLive(live.GC, live.elements, Math.min(side, 20000), 2, true);
const afterQ4 = runLive(live.GC, live.elements, Math.min(side, 20000), 4, true);

console.log('\nHeadline (2 players, normal die, square when the first player reaches 100)');
console.log(`  before  player ρ ${before2.player.toFixed(3)}   card ρ ${before2.card.toFixed(3)}`);
console.log(`  after   player ρ ${after2.player.toFixed(3)}   card ρ ${after2.card.toFixed(3)}`);
const pct = (wins, n) => wins.map(w => (100 * w / n).toFixed(1)).join('/');
const qN = Math.min(side, 20000);
console.log(`  seats 2 before ${pct(before2.wins, main)}   after ${pct(after2.wins, main)}`);
console.log(`  seats 4 before ${pct(before4.wins, side)}   after ${pct(after4.wins, side)}`);
console.log(`  quick seats 2 before ${pct(beforeQ2.wins, qN)}   after ${pct(afterQ2.wins, qN)}`);
console.log(`  quick seats 4 before ${pct(beforeQ4.wins, qN)}   after ${pct(afterQ4.wins, qN)}`);

if (after2.card < 0.5) {
  console.error('Card-level Spearman is below +0.5.');
  process.exit(1);
}
console.log('\nDone.');
