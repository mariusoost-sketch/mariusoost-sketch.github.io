import { COMPASS_TYPES } from "./compass-types.js";

/**
 * Offline "guru insight" for Discover your True North.
 * Deterministic: the same statement always produces the same guidance.
 * No network. British English. Second person.
 */

const STOP = new Set(
  "a an the and or but if then so to of in on for with at by from as is am are was were be been being it this that these those i me my mine we our ours you your yours they them their do did does doing have has had having not no nor just very really quite also too into about than there here what which who whom whose when where why how would could should will can may might shall sit sitting within before didnt dont im ive youre theyre thats its cant wont isnt arent wasnt werent ive ill id lets of course up out over under again further once own same other another such only both few more most other into onto per via than off because while whilst among amongst across against during without within towards toward upon already still even ever never always maybe perhaps something anything everything nothing someone anyone everyone thing things way ways bit lot kind sort really just like want wants wanted needing needs need feel feels feeling felt know knew known see sees seeing saw look looking looks make makes made get gets got going go goes gone come comes came take takes took much many well back one two three also around using use used able today tomorrow yesterday maybe perhaps already".split(
    /\s+/
  )
);

const WEAK = new Set(
  "life successful sitting middle within available before discover true north want wants wanted feel feeling feels need needs know knew see seeing saw something thing things way ways really very just like able".split(
    /\s+/
  )
);

const PROMPT = new Set(
  "holding these needs as an integrated whole in my most successful life what do i see within me that i didnt know was available to me before would you like discover your true north".split(
    /\s+/
  )
);

const THEME_WORDS = {
  certainty: [
    "certainty", "certain", "safe", "safety", "unsafe", "secure", "security", "insecure",
    "fear", "afraid", "scared", "scary", "anxiety", "anxious", "worry", "worried", "worries",
    "courage", "courageous", "brave", "bravery", "risk", "risky", "control", "stable",
    "stability", "comfort", "comfortable", "uncomfortable", "doubt", "confidence", "confident",
    "nervous", "overwhelm", "overwhelmed", "overwhelming", "predictable", "reassurance",
    "reassure", "protect", "protected", "protection", "shelter", "calm", "grounded", "unknown",
    "peace", "peaceful", "steady", "steadiness", "anchor", "anchored"
  ],
  variety: [
    "variety", "change", "changes", "changing", "changed", "adventure", "adventures",
    "surprise", "surprises", "surprised", "stimulation", "stimulate", "spontaneous",
    "spontaneity", "boredom", "bored", "routine", "stuck", "excitement", "exciting", "excited",
    "creative", "creativity", "restless", "novelty", "explore", "exploring", "exploration",
    "travel", "travelling", "traveling", "freedom", "curiosity", "curious", "disruption", "restlessness"
  ],
  significance: [
    "significance", "significant", "matter", "matters", "mattering", "important", "importance",
    "recognition", "recognised", "recognized", "legacy", "status", "success", "achieve",
    "achievement", "achievements", "reputation", "respect", "respected", "influence", "leader",
    "leadership", "famous", "credit", "valued", "pride", "proud", "unique",
    "applause", "prestige", "honour", "honor", "honoured", "honored", "impact", "visible",
    "visibility", "esteem", "ambition", "ambitious", "excel",
    "excellence", "award", "awards"
  ],
  connection: [
    "love", "loved", "loving", "connection", "connected", "connect", "belong", "belonging",
    "family", "families", "friend", "friends", "friendship", "people", "partner", "wife",
    "husband", "spouse", "child", "children", "kids", "mum", "mom", "dad", "mother", "father",
    "parent", "parents", "son", "daughter", "team", "community", "together", "relationship",
    "relationships", "lonely", "loneliness", "alone", "colleague", "colleagues", "neighbour",
    "neighbor", "neighbours", "neighbors", "kin", "marriage", "home", "trust", "closeness",
    "intimacy", "beloved", "sister", "brother", "granny", "grandma", "grandfather",
    "grandmother", "baby", "babies", "whanau", "ubuntu"
  ],
  growth: [
    "grow", "grows", "growing", "growth", "learn", "learning", "learned", "learnt", "become",
    "becoming", "expand", "expanding", "develop", "development", "practice", "practise",
    "skill", "skills", "wiser", "wisdom", "stretch", "evolve", "evolving", "mature", "maturity",
    "improve", "improving", "study", "studying", "discipline", "disciplined", "mastery"
  ],
  contribution: [
    "contribution", "contribute", "contributing", "give", "giving", "gave", "given", "serve",
    "service", "serving", "help", "helps", "helping", "helped", "generosity", "generous", "share",
    "sharing", "cause", "gift", "gifts", "others", "useful", "usefulness", "volunteer",
    "volunteering", "mentor", "mentoring", "impact", "difference",
    "purpose", "purposeful", "kindness", "compassion", "compassionate"
  ]
};

const PHRASES = [
  ["stand apart", "significance"],
  ["feel safe", "certainty"],
  ["take a risk", "certainty"],
  ["something new", "variety"],
  ["give back", "contribution"],
  ["make a difference", "contribution"],
  ["loved ones", "connection"],
  ["fit in", "connection"],
  ["be seen", "significance"],
  ["burnt out", "certainty"],
  ["burned out", "certainty"],
  ["show up", "contribution"]
];

const GENERIC = new Set(
  "work working job jobs find finds finding make makes making time day days week person self myself yourself finally building between something really just own into from this that been was were are wasnt thing things way ways also about very more most much many good great little big new next last first".split(
    /\s+/
  )
);

const OPPOSITE = {
  certainty: "variety",
  variety: "certainty",
  significance: "connection",
  connection: "significance"
};

const THEME_LABEL = {
  certainty: "certainty",
  variety: "variety",
  significance: "significance",
  connection: "love and connection",
  growth: "growth",
  contribution: "contribution"
};

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function tidy(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;!?])/g, "$1")
    .replace(/\byou you\b/gi, "you")
    .trim();
}

function normToken(word) {
  return word.toLowerCase().replace(/['’]/g, "");
}

function tokenize(text) {
  const raw = text.match(/[A-Za-z0-9\u00C0-\u024F'’]+/g) || [];
  return raw.map(normToken).filter(Boolean);
}

function contentTokens(tokens) {
  return tokens.filter((t) => t.length > 2 && !STOP.has(t));
}

function listWords(words) {
  const quoted = words.map((w) => `“${w}”`);
  if (quoted.length <= 1) return quoted[0] || "";
  if (quoted.length === 2) return `${quoted[0]} and ${quoted[1]}`;
  return `${quoted.slice(0, -1).join(", ")} and ${quoted[quoted.length - 1]}`;
}

function lowerFirst(s) {
  if (!s) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function sentence(s) {
  const t = tidy(s).replace(/[.?!…]+$/g, "");
  return t ? `${t}.` : "";
}

function shortQuote(quote, max = 150) {
  const q = tidy(quote).replace(/^[“"]|[”"]$/g, "");
  if (q.length <= max) return q;
  const cut = q.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > 70 ? cut.slice(0, sp) : cut).trim()}…`;
}

function paraphrase(clause) {
  let s = tidy(clause).replace(/[.?!…]+$/g, "");
  if (!s) return null;
  if (/^i am\b/i.test(s)) s = s.replace(/^i am\b/i, "you are");
  else if (/^i'm\b/i.test(s)) s = s.replace(/^i'm\b/i, "you're");
  else if (/^i have\b/i.test(s)) s = s.replace(/^i have\b/i, "you have");
  else if (/^i've\b/i.test(s)) s = s.replace(/^i've\b/i, "you've");
  else if (/^i\b/i.test(s)) s = s.replace(/^i\b/i, "you");
  else if (/^my\b/i.test(s)) s = s.replace(/^my\b/i, "Your");
  else return null;

  s = s
    .replace(/\bi am\b/gi, "you are")
    .replace(/\bi'm\b/gi, "you're")
    .replace(/\bi've\b/gi, "you've")
    .replace(/\bi have\b/gi, "you have")
    .replace(/\bi\b/g, "you")
    .replace(/\bmy\b/gi, "your")
    .replace(/\bmine\b/gi, "yours")
    .replace(/\bmyself\b/gi, "yourself")
    .replace(/\bme\b/gi, "you");

  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s;
}

function clauseScore(clause) {
  const tokens = tokenize(clause);
  const content = contentTokens(tokens).filter((t) => !WEAK.has(t));
  if (content.length < 1) return -1;
  let score = content.length * 4;
  if (content.length >= 3 && content.length <= 16) score += 10;
  if (content.length > 22) score -= 8;
  const promptish = tokens.filter((t) => PROMPT.has(t)).length / Math.max(tokens.length, 1);
  score -= promptish * 5;
  return score;
}

function bestClause(text) {
  const pieces = text
    .split(/[\n.?!;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
  let pool = pieces.length ? pieces : [text];
  let best = pool[0];
  let bestScore = clauseScore(best);
  for (const piece of pool) {
    const score = clauseScore(piece);
    if (score > bestScore) {
      best = piece;
      bestScore = score;
    }
  }
  const words = best.split(/\s+/);
  if (words.length > 28) {
    const subs = best.split(/,|—|–/).map((s) => s.trim()).filter(Boolean);
    for (const sub of subs) {
      const score = clauseScore(sub);
      if (score > bestScore - 2 && sub.split(/\s+/).length <= 24) {
        best = sub;
        bestScore = score;
      }
    }
  }
  return shortQuote(best.replace(/^[,:—–\s]+|[,:\s]+$/g, ""));
}

function negatedWords(text) {
  const tokens = [...String(text).matchAll(/[A-Za-z0-9\u00C0-\u024F'’]+/g)];
  const cues = /^(leave|leaving|left|quit|quitting|escape|escaping|stop|stopping|stopped|abandon|abandoning|not|without|drop|dropping|avoid|avoiding)$/;
  const neg = new Set();
  for (let i = 0; i < tokens.length; i++) {
    const word = normToken(tokens[i][0]);
    const next = tokens[i + 1] ? normToken(tokens[i + 1][0]) : "";
    const pair = `${word} ${next}`;
    const phraseCue = pair === "no longer" || pair === "away from" || pair === "rather than";
    if (!cues.test(word) && !phraseCue) continue;
    const start = phraseCue ? i + 2 : i + 1;
    let marked = 0;
    for (let j = start; j < tokens.length && marked < 2; j++) {
      const between = text.slice(tokens[j - 1].index + tokens[j - 1][0].length, tokens[j].index);
      if (/[.?!]/.test(between)) break;
      const token = normToken(tokens[j][0]);
      if (!token || STOP.has(token) || token === "longer" || token === "from" || token === "than") continue;
      neg.add(token);
      marked += 1;
    }
  }
  return neg;
}

function keywordsFrom(tokens, limit = 3, boost = [], skip = null) {
  const boostSet = new Set(boost);
  const counts = new Map();
  const order = [];
  for (const t of tokens) {
    if (t.length < 3 || STOP.has(t) || WEAK.has(t)) continue;
    if (skip && skip.has(t)) continue;
    if (/^(leave|leaving|left|quit|quitting|escape|escaping|stop|stopping|stopped|abandon|abandoning|drop|dropping|avoid|avoiding)$/.test(t)) continue;
    if (GENERIC.has(t) && !boostSet.has(t)) continue;
    if (!counts.has(t)) order.push(t);
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  order.sort((a, b) => {
    const ba = boostSet.has(a) ? 1 : 0;
    const bb = boostSet.has(b) ? 1 : 0;
    if (ba !== bb) return bb - ba;
    const ca = counts.get(a);
    const cb = counts.get(b);
    if (ca !== cb) return cb - ca;
    return order.indexOf(a) - order.indexOf(b);
  });
  return order.slice(0, limit);
}

function displayWords(text, keys) {
  const found = [];
  const lower = text.toLowerCase();
  for (const key of keys) {
    const re = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    const match = text.match(re) || lower.match(re);
    found.push(match ? match[0] : key);
  }
  return found;
}

function detectThemes(text, tokens, skip = null) {
  const scores = {
    certainty: 0,
    variety: 0,
    significance: 0,
    connection: 0,
    growth: 0,
    contribution: 0
  };
  const hits = {
    certainty: [],
    variety: [],
    significance: [],
    connection: [],
    growth: [],
    contribution: []
  };
  const indexes = { ...scores };

  tokens.forEach((token, index) => {
    if (STOP.has(token) || WEAK.has(token) || (skip && skip.has(token))) return;
    for (const theme of Object.keys(THEME_WORDS)) {
      if (THEME_WORDS[theme].includes(token)) {
        scores[theme] += 1;
        if (!hits[theme].includes(token)) hits[theme].push(token);
        if (!indexes[theme]) indexes[theme] = index + 1;
      }
    }
  });

  const lower = text.toLowerCase();
  for (const [phrase, theme] of PHRASES) {
    const at = lower.indexOf(phrase);
    const phraseNegated = skip && phrase.split(/\s+/).some((part) => skip.has(part));
    if (at >= 0 && theme && !phraseNegated) {
      scores[theme] += 2;
      if (!hits[theme].includes(phrase)) hits[theme].push(phrase);
      if (!indexes[theme]) indexes[theme] = Math.floor(at / 4) + 1;
    }
  }

  const tie = ["significance", "connection", "certainty", "variety", "contribution", "growth"];
  const ranked = Object.keys(scores)
    .filter((theme) => scores[theme] > 0)
    .sort((a, b) => {
      if (scores[b] !== scores[a]) return scores[b] - scores[a];
      const ia = indexes[a] || 9999;
      const ib = indexes[b] || 9999;
      if (ia !== ib) return ia - ib;
      return tie.indexOf(a) - tie.indexOf(b);
    });

  return { scores, hits, ranked, primary: ranked[0] || null, secondary: ranked[1] || null };
}

function mentionsMiddle(tokens) {
  return tokens.some((t) => ["balance", "balanced", "balancing", "neutrality", "neutral", "centre", "center", "middle"].includes(t));
}

function frameworkParagraph(primary, keyword, variant) {
  const k = keyword || "what you named";
  const v = variant % 3;
  const lines = {
    certainty: [
      `What you named “${k}” sits between certainty and variety. Certainty is the need to feel safe and to know what is coming. Variety is the need for change, surprise and stimulation. Certainty and variety involve a trade-off: more of one often costs some of the other. Your true north is an integrated whole, where both can breathe. Courage here includes safety. Growth, to expand and become, rests on enough certainty to take one true step, and contribution, giving beyond yourself, keeps that step from being only for you.`,
      `Under “${k}” sits the need for certainty, with variety already in the room. You need to feel safe and to know what is coming, and you also need change, surprise and stimulation. More certainty often costs some variety, and the other way round. As an integrated whole, both can breathe, and that whole is your true north. Growth is how you expand and become from there. Contribution, giving beyond yourself, is the ground under that becoming.`,
      `Hold “${k}” as an integrated whole. Certainty wants a known path. Variety wants surprise and stimulation. More of one often costs some of the other. From there, growth can expand you, and contribution can carry that growth beyond yourself. Those needs of the soul underpin the rest.`
    ],
    variety: [
      `There is an appetite for change in “${k}”. Variety is the need for change, surprise and stimulation. Certainty is the need to feel safe and to know what is coming. Certainty and variety involve a trade-off: novelty can cost safety, and safety can cost surprise. Your true north is an integrated whole, where both can breathe. Growth uses variety to expand and become, rather than to be distracted. Contribution asks what the change is for, and gives beyond yourself.`,
      `“${k}” points towards variety, and certainty is the other half of the pair. You need surprise and stimulation, and you need to feel safe and to know what is coming. More of one often costs some of the other. An integrated whole is where the first of these can breathe with the second. Underneath, growth is the soul’s way of letting change become you, and contribution is giving beyond yourself so the adventure is not only consumption.`,
      `Let “${k}” have both a horizon and a harbour. Variety without certainty becomes noise. Certainty without variety becomes a corridor. They involve a trade-off, and more of either, taken alone, costs the other. As an integrated whole they can breathe, and that is a successful life. Growth, to expand and become, and contribution, giving beyond yourself, are the foundation under that whole.`
    ],
    significance: [
      `“${k}” carries a wish to matter. Significance is the need to feel that you matter. Its pair is love and connection, the need to feel close to others and to belong. Connection requires you to belong. Significance requires that you stand apart. They involve a trade-off: more recognition often costs some belonging, and more belonging often costs some distinctness. As an integrated whole you can matter and belong. Contribution turns significance outward, giving beyond yourself, so being seen serves more than your name. Growth keeps it alive: to expand and become, rather than to defend a fixed picture of success.`,
      `“${k}” carries the need for significance. You need to feel that you matter, and love and connection asks you to belong. More standing apart often costs some belonging. More belonging, on its own, often costs some of your outline. An integrated whole is where both can breathe. Your true north is that whole. Under it, contribution gives beyond yourself, and growth asks you to expand and become. They underpin the wish to matter.`,
      `What “${k}” points to is someone who counts. Significance and love and connection involve a trade-off. Significance asks you to stand apart. Connection asks you to belong. More of one often costs some of the other. Held as an integrated whole, you can be close without disappearing and distinct without cutting yourself off. Growth and contribution are the foundation: expand and become, and give beyond yourself, so the fact that you matter is not a performance.`
    ],
    connection: [
      `The people in what you wrote matter. “${k}” leans into love and connection: the need to feel close to others and to feel that you belong. Significance is the need to feel that you matter, which asks you to stand apart. Connection and significance involve a trade-off. More of one often costs some of the other. As an integrated whole you can belong and still be distinct, and that whole is your true north. Growth is how you become more fully yourself inside the bond. Contribution is giving beyond yourself, so closeness is also a place your life flows outward.`,
      `“${k}” is a connection word. Love and connection need closeness and belonging. Significance needs you to know that you matter, which means standing apart. They involve a trade-off: more belonging often costs some distinctness, and more standing apart often costs some closeness. An integrated whole lets both breathe. Under that whole, growth expands who you are in the relationship, and contribution gives beyond yourself. Those two underpin the belonging, so it does not cost you your shape.`,
      `Keep “${k}” close, and keep yourself in the picture. Belonging without significance can cost you your outline. Significance without belonging can cost you company. The aim is an integrated whole, where love and connection and the need to matter can breathe together. Growth, to expand and become, and contribution, giving beyond yourself, are the ground under that closeness.`
    ],
    growth: [
      `You are already speaking a need of the soul. “${k}” belongs with growth: to expand and become. Growth is not a trade-off against certainty, variety, significance or love and connection. It underpins them. Those four can breathe as an integrated whole. More of one pair often costs some of the other, and the whole is where that cost is held with care. Contribution stands beside growth, giving beyond yourself, so becoming more does not turn into becoming separate. Together they are the foundation of the life you are picturing.`,
      `“${k}” belongs to growth, the need to expand and become. It sits underneath the personality needs. It is not a trade-off against them. Certainty and variety involve a trade-off. So do significance and love and connection. More of one often costs some of the other. As an integrated whole they can breathe, and growth has room. Contribution is the other foundation: giving beyond yourself, so the expanding is shared. Your true north is that whole, with these two growing underneath everything.`,
      `There is becoming in “${k}”. Growth underpins the other needs. It does not cancel them. Let certainty and variety breathe. Let significance and connection breathe. An integrated whole is where that becomes possible, and where your true north sits. Contribution, giving beyond yourself, keeps the growth honest and turns it outward.`
    ],
    contribution: [
      `Giving is already in “${k}”. Contribution is a need of the soul: giving beyond yourself. It is not a trade-off against the others. It underpins them, with growth beside it, the need to expand and become. Above that ground, certainty and variety involve a trade-off, and so do significance and love and connection. More of one often costs some of the other. As an integrated whole they can breathe, and what you give does not erase you and does not have to perform you.`,
      `“${k}” points to contribution. Giving beyond yourself is part of the foundation, with growth, to expand and become. The four personality needs can breathe as an integrated whole: safety with change, mattering with belonging. More of one often costs some of the other. Your true north is that whole, where the giving and the becoming sit underneath everything else.`,
      `Offer “${k}” as an integrated whole, not from one edge. Contribution underpins certainty and variety, significance and connection. Those pairs involve a trade-off: more of one side often costs some of the other. As an integrated whole they can breathe, and giving beyond yourself has a clear source. Growth, to expand and become, is the other part of that ground. You do not have to shrink in order to be useful.`
    ]
  };
  return lines[primary][v];
}

function bridgeSentence(secondary, keyword) {
  const k = keyword || "this";
  const lines = {
    certainty: `There is also a note of certainty in “${k}”: the need to feel safe while you grow.`,
    variety: `There is also a note of variety in “${k}”: a need for change that still belongs in the integrated whole, with enough safety to last.`,
    significance: `There is also a wish to matter in “${k}”. Significance belongs beside connection: you stand apart and you belong.`,
    connection: `There is also a turn towards people in “${k}”. Love and connection ask you to belong, even as you remain yourself.`,
    growth: `Growth is here too, in “${k}”: the soul’s need to expand and become, underneath the rest.`,
    contribution: `Contribution is here too, in “${k}”: giving beyond yourself, which keeps the other needs honest.`
  };
  return lines[secondary] || "";
}

function openParagraph(quote, variant) {
  const q = shortQuote(quote, 120);
  const lines = [
    `You did not have to name the six needs for them to be in the room. Certainty and variety involve a trade-off. So do significance and love and connection. More of one often costs some of the other. You are invited to hold them as an integrated whole, where the first four can breathe. “${q}” can live in that whole. Growth, to expand and become, and contribution, giving beyond yourself, grow underneath everything. They are the foundation.`,
    `What you see in “${q}” does not have to choose one need and drop its pair. Certainty and variety involve a trade-off. Significance and love and connection involve a trade-off. More of one often costs some of the other, and the aim is an integrated whole, where they can breathe. Underneath, growth asks you to expand and become, and contribution asks you to give beyond yourself. That is the ground of your true north.`,
    `“${q}” is a glimpse of something in you. The map under it is simple. Four personality needs, in two pairs, and two needs of the soul that underpin them. Hold them as an integrated whole, where certainty and variety, and significance and connection, can breathe. More of one often costs some of the other. Let growth and contribution, expanding and giving beyond yourself, grow underneath everything.`
  ];
  return lines[variant % 3];
}

function nextStep(theme, label, variant) {
  const k = label;
  const bank = {
    certainty: [
      `This week, write two lines side by side: the safety “${k}” needs, and one courageous step you will still take. Do the step, and keep the safety. That is an integrated whole, practised.`,
      `Tomorrow, decide one thing you will make steady, and one small change you will allow. Let “${k}” have both a shelter and a direction.`,
      `Give yourself ten quiet minutes that settle you, then use the calm to do one thing “${k}” has been postponing. Certainty first, then growth. Both count.`
    ],
    variety: [
      `Change one small pattern this week, and keep one ritual that steadies you. Let “${k}” have variety and certainty in the same seven days.`,
      `Plan a kindness that is also a surprise, for yourself or for someone else, and notice what safety “${k}” still needs around it.`,
      `Take “${k}” out of the usual hour. Do it in a different place, for twenty minutes, then return to one thing that tells your body it is safe.`
    ],
    significance: [
      `Offer one piece of work you care about, where it helps someone, without arranging to be introduced. Let “${k}” be carried by contribution.`,
      `Write where “${k}” needs to be seen, and where you need to belong. This week, do one thing that serves both.`,
      `Tell one person the difference you are trying to make, in a single sentence, then ask what they need. Mattering and belonging, in that order, on purpose.`
    ],
    connection: [
      `In the next few days, tell one person you belong with what you actually see in yourself. One sentence, unpolished. Let “${k}” sit in the same moment as your own shape.`,
      `Choose one relationship and give it time that is not for show. Let “${k}” be contribution under connection.`,
      `Ask someone who knows you, “What do you see in me that I treat as unavailable?” Listen, and let “${k}” be part of the answer you keep.`
    ],
    growth: [
      `Choose one skill or quality inside “${k}” and practise it for twenty minutes this week, in a real situation, not only in your head.`,
      `Write the sentence, “I am becoming someone who…” and finish it with “${k}”. Then do the smallest visible version of it tomorrow.`,
      `Find one person a step ahead of you in “${k}” and ask them what they practised when it was still clumsy. Then practise that once.`
    ],
    contribution: [
      `Give something small, this week, that matches “${k}”, to a person or a place that will not repay you in recognition. Notice that you are still intact afterwards.`,
      `Put “${k}” to work for someone else’s need, for one hour, and keep one boundary so the giving does not consume you.`,
      `Name one gift you already have, tied to “${k}”, and offer it plainly, without a speech. A practical offer is enough.`
    ],
    open: [
      `Choose one pair, certainty and variety, or significance and connection, and today give ten quiet minutes to the side you usually skip. Let “${k}” inform which side that is.`,
      `Write the line again, starting with “Holding these needs as an integrated whole, I see…”, and keep the first concrete picture that appears from “${k}”.`,
      `This week, do one small thing that expresses “${k}” and one small thing that serves someone else. Growth and contribution, side by side.`
    ],
    empty: [
      `When you are ready, write one simple statement in your own words, beginning “In my most successful life, I see…”, and reveal this insight again.`,
      `Give yourself five quiet minutes and write a single concrete picture: a way of being, a person, or a piece of work. Then ask for the insight again.`,
      `Open the question once more and answer it with one quality you already have, even if it feels ordinary. Then reveal the insight again.`
    ],
    short: [
      `Give “${k}” one more sentence. Say what it looks like in your most successful life, on an ordinary Tuesday.`,
      `Add a person, a place, or an action to “${k}”, so the fragment becomes a picture you can stand inside.`,
      `Write “${k}” again, and add what it makes possible for someone other than you. One extra clause is enough.`
    ],
    echo: [
      `Answer with one picture you can see: a way of being, a person beside you, or a piece of work you would be proud to offer.`,
      `Leave the question’s own words, and finish this line in your language: “What becomes available in me is…”`,
      `Name one quality you have been treating as not for you, and one place this week where you could use it once.`
    ]
  };
  const list = bank[theme] || bank.open;
  return list[variant % list.length];
}

function questionFor(theme, label, variant) {
  const k = label;
  const bank = {
    certainty: [
      `What would “${k}” look like if you were neither hiding nor forcing yourself?`,
      `Where do you need a little more certainty so that growth can actually happen?`,
      `What becomes available when safety and courage are allowed in the same room?`
    ],
    variety: [
      `What change is “${k}” asking for that would still leave you safe enough to continue?`,
      `Where has routine been protecting you, and where has it been shrinking you?`,
      `If variety and certainty both kept their promise, what would next month look like?`
    ],
    significance: [
      `Where does “${k}” ask you to stand apart, and where does it ask you to belong?`,
      `Who would be served if your wish to matter were also a gift?`,
      `What recognition are you hungry for, and what remains valuable if it never arrives?`
    ],
    connection: [
      `What would belonging look like if you did not have to disappear to keep it?`,
      `Who needs the part of you that “${k}” is pointing at?`,
      `Where can you be close to someone and still tell the truth about what you see in yourself?`
    ],
    growth: [
      `What is “${k}” growing towards, if it is not only self-improvement?`,
      `Which edge of you is ready to expand, and what safety would help it?`,
      `If you became ten per cent more the person in “${k}”, who else would benefit?`
    ],
    contribution: [
      `What could “${k}” give this week that would not require you to be smaller?`,
      `Who is already in reach of what you have to offer?`,
      `If contribution is the ground, what is one thing you could give without keeping score?`
    ],
    open: [
      `Which pair have you been feeding so hard that more of one has cost you the other?`,
      `What becomes available in you when you hold the needs as an integrated whole?`,
      `If growth and contribution are the ground, what is one thing you could become, or give, this week?`
    ],
    empty: [
      `Holding these needs as an integrated whole, what is one quality in you that you have not yet given a place?`,
      `What do you suspect is available in you, even though you have not tested it?`,
      `If neither side of a trade-off had to be dropped, what might you notice in yourself?`
    ],
    short: [
      `What is “${k}” protecting, and what is it making possible?`,
      `If “${k}” were held as an integrated whole, with its pair still in the room, what would change?`,
      `Who else is touched if “${k}” becomes more than a private wish?`
    ],
    echo: [
      `If neither side of a trade-off had to be dropped, what would you notice in yourself?`,
      `What have you already lived, even briefly, that belongs in that successful life?`,
      `Which quality feels unavailable, and what if it is only unpractised?`
    ]
  };
  const list = bank[theme] || bank.open;
  return list[variant % list.length];
}

function middleNote(show) {
  if (!show) return "";
  return " You are already aiming at an integrated whole. The work is to keep both sides of each trade-off in the picture, so more of one does not quietly cost you the other.";
}

function mirrorParagraph(quote, paraphraseText, keywords, variant) {
  const wordLine = keywords.length
    ? ` The words that stand out are ${listWords(keywords)}.`
    : "";
  const quoted = `“${quote}”`;
  if (variant % 3 === 1) {
    const other = paraphraseText
      ? ` In other words, ${lowerFirst(paraphraseText)}.`
      : "";
    return tidy(`${quoted}.${other}${wordLine}`);
  }
  if (variant % 3 === 2 && paraphraseText) {
    return tidy(`${paraphraseText}. You put it plainly: ${quoted}.${wordLine}`);
  }
  return tidy(`You wrote, ${quoted}.${wordLine}`);
}

function asShown(text, phrase) {
  if (!phrase) return "";
  const escaped = String(phrase).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = text.match(new RegExp(escaped, "i"));
  return match ? match[0] : String(phrase);
}

function pack(kind, paragraphs, step, question, theme) {
  return {
    kind,
    theme,
    paragraphs: paragraphs.map((p) => tidy(p)).filter(Boolean),
    stepLabel: "A next step",
    step: tidy(step),
    questionLabel: "A question to sit with",
    question: tidy(question)
  };
}

function emptyInsight(variant) {
  return pack(
    "empty",
    [
      "There is no statement here yet, and an integrated whole can be quiet before it is clear. You do not have to invent a better self in order to hold the needs together.",
      "Your true north is an integrated whole, where the personality needs can breathe. Certainty and variety involve a trade-off. So do significance and love and connection. More of one often costs some of the other. Growth, to expand and become, and contribution, giving beyond yourself, underpin the rest. They can wait while you find a true sentence."
    ],
    nextStep("empty", "this", variant),
    questionFor("empty", "this", variant),
    null
  );
}

function shortInsight(text, themes, keywords, variant) {
  const fragment = shortQuote(text, 80);
  const primary = themes.primary;
  const label = keywords[0] || fragment;
  let second;
  if (primary) {
    second = `It leans towards ${THEME_LABEL[primary]}. Hold these needs as an integrated whole, where that need can breathe with its pair. More of one often costs some of the other. Growth, to expand and become, and contribution, giving beyond yourself, are the foundation under even a few words.`;
  } else {
    second = "A true north can start from a fragment. Certainty and variety, and significance and love and connection, can breathe around a single honest phrase when you hold them as an integrated whole. Growth and contribution are the ground under it: to expand and become, and to give beyond yourself.";
  }
  return pack(
    "short",
    [
      tidy(`You offered only a few words: “${fragment}”. That is a beginning, not a verdict.`),
      second
    ],
    nextStep("short", label, variant),
    questionFor("short", label, variant),
    primary
  );
}

function echoInsight(variant) {
  return pack(
    "echo",
    [
      "You stayed with the question rather than answering it yet. That can be a wise pause. The question asks what you see within you, in your most successful life, that you did not know was available.",
      "The framework answers with a way of holding the needs, not a performance. Hold them as an integrated whole, where certainty and variety, and significance and love and connection, can breathe. Those pairs involve a trade-off: more of one often costs some of the other. Growth, to expand and become, and contribution, giving beyond yourself, underpin that whole. They are how an unseen quality becomes available."
    ],
    nextStep("echo", "this", variant),
    questionFor("echo", "this", variant),
    null
  );
}

function cleanInput(raw) {
  return tidy(
    String(raw || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/[\u0000-\u001F]+/g, " ")
  );
}

function isThin(text) {
  if (!text || !/[0-9A-Za-z\u00C0-\u024F]/.test(text)) return true;
  const strong = contentTokens(tokenize(text)).filter((token) => !WEAK.has(token));
  const words = text.split(/\s+/).filter(Boolean);
  return strong.length === 0 || (strong.length < 2 && words.length < 4);
}

function salient(text, skip = null) {
  const tokens = tokenize(text);
  const themes = detectThemes(text, tokens, skip);
  const boost = [];
  for (const theme of themes.ranked) {
    for (const hit of themes.hits[theme]) {
      for (const part of String(hit).split(/\s+/)) boost.push(normToken(part));
    }
  }
  const keys = keywordsFrom(tokens, 3, boost, skip);
  const quote = bestClause(text) || shortQuote(text, 150);
  return { themes, shown: displayWords(text, keys), quote: shortQuote(quote, 150) };
}

function verbPhrase(text) {
  let source = String(text || "").trim();
  if (!source) return "";
  source = source.replace(/^(i|i'd|i'll|i'm)\s+/i, "");
  source = source.replace(/^(would|will|want to|need to|am going to|going to)\s+/i, "");
  const words = source.split(/\s+/);
  const brakes = new Set(["and", "while", "whilst", "so", "because", "until", "then", "but"]);
  const out = [];
  for (const word of words) {
    const bare = word.toLowerCase().replace(/[^a-z']/g, "");
    if (out.length >= 3 && brakes.has(bare)) break;
    out.push(word.replace(/[.,;:!?]+$/g, ""));
    if (out.length >= 8) break;
  }
  return out.join(" ").trim();
}

const TYPE_KEYS = {
  certainty: "steady-harbour",
  variety: "grounded-explorer",
  significance: "clear-signal",
  connection: "bridge-builder",
  growth: "patient-climber",
  contribution: "quiet-builder",
  leaving: "open-gate",
  open: "middle-path"
};

function compassType(themes, neg) {
  const leavingSafety = [...neg].some((word) =>
    ["safe", "safety", "certain", "certainty", "comfort", "comfortable", "security", "secure"].includes(word)
  );
  const key = leavingSafety ? "leaving" : (themes && themes.primary) || "open";
  return COMPASS_TYPES[TYPE_KEYS[key] || TYPE_KEYS.open];
}

function fillTemplate(template, slots) {
  return tidy(String(template || "").replace(/\{(\w+)\}/g, (_, key) => slots[key] || ""));
}

function needsInsight(raw) {
  const text = cleanInput(raw);
  const variant = hashString(text.toLowerCase());
  if (!text || !/[0-9A-Za-z\u00C0-\u024F]/.test(text)) {
    return emptyInsight(variant);
  }

  const tokens = tokenize(text);
  const content = contentTokens(tokens);
  const skip = negatedWords(text);
  const themes = detectThemes(text, tokens, skip);
  const boost = [];
  for (const theme of themes.ranked) {
    for (const hit of themes.hits[theme]) {
      for (const part of String(hit).split(/\s+/)) boost.push(normToken(part));
    }
  }
  const keys = keywordsFrom(tokens, 3, boost, skip);
  const shown = displayWords(text, keys);

  const extra = content.filter((t) => !PROMPT.has(t) && !WEAK.has(t));
  const overlap = tokens.filter((t) => PROMPT.has(t)).length / Math.max(tokens.length, 1);
  const isEcho = tokens.length >= 8 && overlap >= 0.55 && extra.length === 0;
  const strong = content.filter((t) => !WEAK.has(t));
  const words = text.split(/\s+/).filter(Boolean);
  const isShort = strong.length === 0 || (strong.length < 2 && words.length < 4);

  if (isShort && !isEcho) return shortInsight(text, themes, shown, variant);
  if (isEcho) return echoInsight(variant);

  const quote = bestClause(text) || shortQuote(text);
  const para = quote.length <= 120 ? paraphrase(quote) : null;
  const mirror = mirrorParagraph(quote, para, shown, variant);
  const primary = themes.primary;
  const hits = (primary && themes.hits[primary]) || [];
  const label = hits.find((hit) => String(hit).includes(" ")) || hits[0] || shown[0] || shortQuote(quote, 42);
  const displayLabel = asShown(text, label);

  let framework;
  if (!primary) framework = openParagraph(quote, variant);
  else framework = frameworkParagraph(primary, displayLabel, variant);

  const secondary = themes.secondary;
  const skipBridge =
    !secondary ||
    !primary ||
    OPPOSITE[primary] === secondary ||
    secondary === "growth" ||
    secondary === "contribution" ||
    primary === "growth" ||
    primary === "contribution";
  if (!skipBridge) {
    const secWord = (themes.hits[secondary] && themes.hits[secondary][0]) || shown[1] || shown[0];
    const secShown = secWord ? asShown(text, secWord) : secWord;
    framework = `${framework} ${bridgeSentence(secondary, secShown)}`;
  }
  if (mentionsMiddle(tokens)) framework += middleNote(true);

  const stepTheme = primary || "open";
  const stepLabel = (primary && displayLabel) || shown[0] || "this";

  return pack(
    "full",
    [mirror, framework],
    nextStep(stepTheme, stepLabel, variant),
    questionFor(stepTheme, stepLabel, variant + 1),
    primary
  );
}

const FOOTER = "Six human needs: Tony Robbins (with Cloé Madanes). Strategic Landscape: Hardin Tibbs (1999). A CUSP reflection tool.";

function chessboardStep(word, variant) {
  const name = word || "this peak";
  const steps = [
    `On the chessboard, make one first move this week towards “${name}”: name the person, the condition, or the event you would meet, and meet it. If the board shifts, adapt the move, not the aim.`,
    `The chessboard is the terrain in front of the peak. This week, do the first piece of “${name}” that you can finish. Leave the rest of the climb for later.`,
    `A first move on the chessboard: write the three conditions “${name}” depends on, and change the one already in reach. Manoeuvre. Do not wait for a clear board.`
  ];
  return steps[variant % steps.length];
}

function starQuestion(word, variant) {
  const name = word || "that peak";
  const questions = [
    `What star does “${name}” serve, the purpose you would still steer by after the peak is climbed?`,
    `If “${name}” is a mountaintop, what enduring purpose is the star above it?`,
    `From that summit, what next mountain would your star show you?`
  ];
  return questions[variant % questions.length];
}

function landscapeLayer(move, statement, variant, skip = null) {
  const thinMove = isThin(move);
  const thinSelf = isThin(statement);
  const moveBits = thinMove ? null : salient(move, skip);
  const selfBits = thinSelf ? null : salient(statement, skip);
  const plainVerbs = new Set("build make start create give take keep stay run help become found open leave stop".split(" "));
  const richer = moveBits ? moveBits.shown.filter((word) => !plainVerbs.has(word.toLowerCase())) : [];
  const moveWord = moveBits && (richer[0] || moveBits.shown[0] || shortQuote(moveBits.quote, 42));
  const selfWords = selfBits && selfBits.shown.length ? listWords(selfBits.shown.slice(0, 3)) : "";
  const selfQuote = selfBits ? shortQuote(selfBits.quote, 90) : "";

  if (thinMove && thinSelf) {
    return {
      paragraphs: [
        "The landscape is still open, and that is allowed. When you name one big move, read it as a mountaintop: challenging, and achievable. The self is what you would bring to it. The chessboard is where the first step happens. The star is the purpose that peak would serve, a light you steer by and never finally reach."
      ],
      step: "Name one big move in a single sentence, as if time and resources were unlimited. Then ask what star it serves.",
      question: "Which star would make a climb worth beginning?"
    };
  }

  if (thinMove) {
    const fragment = move ? shortQuote(move, 80) : "";
    const brought = selfWords
      ? `From the self, the place you look out from, you bring ${selfWords}.`
      : `From the self you bring what you already wrote: “${selfQuote}”.`;
    const opening = fragment
      ? `“${fragment}” is only a fragment of a move. Hold it as the start of a mountaintop, not yet the whole peak.`
      : "There is no one big move named yet. The mountaintop is still yours to choose: one challenging, achievable peak, not the star itself.";
    return {
      paragraphs: [
        `${opening} ${brought} That is what you would take onto the chessboard. The star above any summit is the enduring purpose you steer by and never finally reach. From the top, it shows you the next mountain.`
      ],
      step: "Give the one big move one full sentence: if time and resources were unlimited, the peak you would climb is…",
      question: selfWords
        ? `If you chose a peak that used ${selfWords}, what star would it serve?`
        : "What star would make that peak worth the climb?"
    };
  }

  const quote = moveBits.quote;
  const peak = `Your one big move is “${quote}”. Read it as a possible mountaintop: a major goal for the medium to long term, challenging, and achievable if time and resources were not the limit. It is a peak you could choose to climb. It is not the star.`;
  let selfLine;
  if (selfWords) {
    selfLine = `From the self, the place you look out from, you bring ${selfWords}. That is what you take onto the chessboard and up towards that peak.`;
  } else if (selfQuote) {
    selfLine = `From the self, the place you look out from, you bring what you already named: “${selfQuote}”. That is what you take onto the chessboard and up towards that peak.`;
  } else {
    selfLine = "From the self, little is named yet. The place you look out from still matters: your identity, values, strengths and the reality you are actually in. The move does not replace that ground. It asks you to bring it.";
  }
  const starLine = "The star is the enduring purpose this climb would serve, a guiding light you steer by and never finally reach. From the summit it would show you the next mountain.";
  const v = variant % 3;
  const paragraphs = v === 1
    ? [`${selfLine} ${peak}`, starLine]
    : [`${peak} ${selfLine} ${starLine}`];

  return {
    paragraphs,
    step: chessboardStep(verbPhrase(move) || moveWord, variant),
    question: starQuestion(moveWord, variant + 1)
  };
}

function threeFutures(phrase, typeName) {
  const move = phrase || "the move you have not named yet";
  return `Three futures sit beside that move. Probable: if the chessboard does not change, “${move}” stays a thought. Possible: one real step this week shifts the terrain. Preferred: that step serves your star, so the peak is worth the climb. That preferred future is the one ${typeName} is already pointing towards.`;
}

export function createInsight(crossroadsRaw, statementRaw, moveRaw) {
  const crossroads = cleanInput(crossroadsRaw);
  const statement = cleanInput(statementRaw);
  const move = cleanInput(moveRaw);
  const combined = [crossroads, statement, move].filter(Boolean).join(". ");
  const neg = negatedWords(combined);
  const base = needsInsight(statement || crossroads);
  const variant = hashString(`${crossroads.toLowerCase()}|${statement.toLowerCase()}|${move.toLowerCase()}`);
  const land = landscapeLayer(move, statement || crossroads, variant, neg);
  const type = compassType(base.theme ? { primary: base.theme } : salient(combined, neg).themes, neg);
  const away = [...neg].filter((word) => word.length > 3).slice(0, 3);
  const awayShown = displayWords(combined, away);
  const awayLine = awayShown.length
    ? `You are moving away from ${listWords(awayShown)}. That is not a strength to build on. It is the edge you are leaving.`
    : "";
  const crossLine = !isThin(crossroads)
    ? `The crossroads you named: “${shortQuote(bestClause(crossroads) || crossroads, 140)}”.`
    : "";
  const whole = "Held as an integrated whole, certainty and variety, and significance and connection, can breathe. Growth and contribution sit underneath.";
  const phrase = verbPhrase(move);
  const futures = threeFutures(phrase || (isThin(move) ? "" : shortQuote(move, 80)), type.name);
  const opening = base.paragraphs[0] || "";
  const paragraphs = [crossLine, opening, awayLine, whole, ...land.paragraphs].filter(Boolean);
  const headline = phrase || (opening ? shortQuote(opening, 110) : type.name);
  const valueWords = salient(statement || crossroads, neg).shown.slice(0, 3);
  const slots = {
    crossroads: !isThin(crossroads) ? `“${shortQuote(crossroads, 90).replace(/[.?!]+$/g, "")}”` : "the choice in front of you",
    move: phrase ? `“${phrase.replace(/[.?!]+$/g, "")}”` : "a peak you have not named yet",
    values: valueWords.length
      ? `The words that keep returning are ${listWords(valueWords)}.`
      : "Your own words are still brief, and the pattern can wait until they are clearer."
  };
  return {
    ...pack(base.kind, paragraphs, land.step, land.question, base.theme),
    type,
    headline,
    futures,
    map: fillTemplate(type.map, slots),
    mirror: fillTemplate(type.mirror, slots)
  };
}

export function insightPlainText(insight, pageUrl) {
  const lines = [
    "Discover your True North",
    "",
    ...insight.paragraphs,
    "",
    insight.map ? `Your Map. ${insight.map}` : "",
    insight.mirror ? `Your Mirror. ${insight.mirror}` : "",
    insight.futures ? `Three futures. ${insight.futures}` : "",
    "",
    `${insight.stepLabel}. ${insight.step}`,
    "",
    `${insight.questionLabel}. ${insight.question}`,
    "",
    FOOTER
  ];
  if (pageUrl) lines.push(pageUrl);
  return lines.join("\n");
}
