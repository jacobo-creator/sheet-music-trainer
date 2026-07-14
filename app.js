/* Sheet Music Trainer — a beginner-friendly quiz for reading notation.
   Topics: treble/bass note names, ledger lines, sharps & flats, note lengths,
   rests and time signatures. Everything is drawn as SVG so it renders the same
   on any phone, with no music fonts required (except the ♯ ♭ and clef glyphs,
   which live in the normal Unicode range). */

"use strict";

// ---------- Music theory helpers ----------
// Diatonic "value": C=0 within its octave, so value = index([C..B]) + 7*octave.
// One value = one step up the staff (one line-or-space).
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const dv = (letter, octave) => LETTERS.indexOf(letter) + 7 * octave;

function noteRange(fromLetter, fromOct, toLetter, toOct) {
  const start = dv(fromLetter, fromOct);
  const end = dv(toLetter, toOct);
  const out = [];
  for (let v = start; v <= end; v++) {
    const letter = LETTERS[((v % 7) + 7) % 7];
    const octave = Math.floor(v / 7);
    out.push({ letter, octave, name: letter + octave, dv: v });
  }
  return out;
}

// Clefs. refDv = the note sitting on the bottom staff line.
const CLEFS = {
  treble: { glyph: "\u{1D11E}", refDv: dv("E", 4), lineNote: "the 2nd line" }, // E4 bottom line
  bass:   { glyph: "\u{1D122}", refDv: dv("G", 2), lineNote: "the 4th line" }, // G2 bottom line
};

// Note pools per clef and difficulty.
const POOLS = {
  treble: {
    easy: noteRange("E", 4, "F", 5),   // the five lines + four spaces
    full: noteRange("G", 3, "D", 6),   // adds ledger lines (also the lyre's range)
  },
  bass: {
    easy: noteRange("G", 2, "A", 3),
    full: noteRange("C", 2, "C", 4),   // down low and up to middle C
  },
};

// The 19-string diatonic lyre (G3–D6), string 1 = lowest. Kept from the original app.
const LYRE_NOTES = noteRange("G", 3, "D", 6).map((n, i) => ({ ...n, string: i + 1 }));
const LYRE_BY_NAME = Object.fromEntries(LYRE_NOTES.map(n => [n.name, n]));

// Violin, first position. Uses the standard beginner finger-tape layout
// (the "D-major shape" teachers start kids on): 1-2 whole, 2-3 whole, 3-nut half.
const VIOLIN = [
  { string: "G", open: { letter: "G", octave: 3 }, fingers: [
      { f: 1, letter: "A", octave: 3 }, { f: 2, letter: "B", octave: 3 }, { f: 3, letter: "C", octave: 4 } ] },
  { string: "D", open: { letter: "D", octave: 4 }, fingers: [
      { f: 1, letter: "E", octave: 4 }, { f: 2, letter: "F", octave: 4, acc: "♯" }, { f: 3, letter: "G", octave: 4 } ] },
  { string: "A", open: { letter: "A", octave: 4 }, fingers: [
      { f: 1, letter: "B", octave: 4 }, { f: 2, letter: "C", octave: 5, acc: "♯" }, { f: 3, letter: "D", octave: 5 } ] },
  { string: "E", open: { letter: "E", octave: 5 }, fingers: [
      { f: 1, letter: "F", octave: 5, acc: "♯" }, { f: 2, letter: "G", octave: 5, acc: "♯" }, { f: 3, letter: "A", octave: 5 } ] },
];
const ordinal = f => (f === 1 ? "1st" : f === 2 ? "2nd" : f === 3 ? "3rd" : f + "th");
// Turn a violin note spec into a drawable/nameable note.
function vNote(v) {
  return { letter: v.letter, octave: v.octave, acc: v.acc || null,
    dv: dv(v.letter, v.octave), name: v.letter + (v.acc || "") + v.octave };
}
function allViolinNoteNames() {
  const names = [];
  VIOLIN.forEach(s => { names.push(vNote(s.open).name); s.fingers.forEach(fg => names.push(vNote(fg).name)); });
  return names;
}
function allViolinFingerLabels() {
  const out = [];
  VIOLIN.forEach(s => s.fingers.forEach(fg => out.push(`${s.string} string · ${ordinal(fg.f)} finger`)));
  return out;
}

// ---------- Note lengths, rests, time signatures ----------
const DURATIONS = [
  { name: "Whole note",  beats: "4", head: "open",   stem: false, flags: 0, dot: false,
    tip: "An open oval with <b>no stem</b>. Held for <b>4 beats</b> — a whole bar in 4/4." },
  { name: "Half note",   beats: "2", head: "open",   stem: true,  flags: 0, dot: false,
    tip: "An open head with a stem. Held for <b>2 beats</b>." },
  { name: "Dotted half note", beats: "3", head: "open", stem: true, flags: 0, dot: true,
    tip: "A <b>dot</b> adds half the note's value again: 2 + 1 = <b>3 beats</b>." },
  { name: "Quarter note", beats: "1", head: "filled", stem: true, flags: 0, dot: false,
    tip: "A filled head with a stem. Held for <b>1 beat</b> — the basic pulse." },
  { name: "Eighth note",  beats: "½", head: "filled", stem: true, flags: 1, dot: false,
    tip: "One <b>flag</b> on the stem. Lasts <b>half a beat</b> — two per beat." },
  { name: "Sixteenth note", beats: "¼", head: "filled", stem: true, flags: 2, dot: false,
    tip: "Two flags. Lasts a <b>quarter of a beat</b> — four per beat." },
];

const RESTS = [
  { name: "Whole rest",   beats: "4", tip: "A block <b>hanging under</b> a line. <b>4 beats</b> of silence — a whole bar's rest." },
  { name: "Half rest",    beats: "2", tip: "A block <b>sitting on</b> a line. <b>2 beats</b> of silence. (Tip: half rest = 'hat' on the line.)" },
  { name: "Quarter rest", beats: "1", tip: "The squiggle. <b>1 beat</b> of silence — don't play." },
  { name: "Eighth rest",  beats: "½", tip: "A slash with one flag. <b>Half a beat</b> of silence." },
];

const TIMESIGS = [
  { top: 4, bottom: 4, tip: "<b>4/4</b> ('common time'): <b>4 beats</b> per bar, and a quarter note = 1 beat." },
  { top: 3, bottom: 4, tip: "<b>3/4</b> (waltz time): <b>3 beats</b> per bar, quarter note = 1 beat." },
  { top: 2, bottom: 4, tip: "<b>2/4</b> (march feel): <b>2 beats</b> per bar, quarter note = 1 beat." },
  { top: 6, bottom: 8, tip: "<b>6/8</b>: <b>6</b> eighth-note counts per bar, usually felt in 2 groups of 3." },
];
const UNIT_NOTE = { 2: "Half note", 4: "Quarter note", 8: "Eighth note", 1: "Whole note" };

// Short teaching intro shown when you switch topics.
const TOPIC_INTRO = {
  treble: "The <b>treble clef</b> (𝄞) is for higher notes — right hand, flute, violin, lyre. Read a note by where its head sits on the lines and spaces.",
  bass: "The <b>bass clef</b> (𝄢) is for lower notes — left hand, cello, bass. Its lines spell different letters than treble.",
  lyre: "Your <b>19-string lyre</b>, low to high. String 1 is the lowest (G3). Match string numbers to notes both ways.",
  violinOpen: "The violin's four <b>open strings</b> are G D A E (low to high). Learn to spot each on the staff.",
  violinFingers: "<b>First position:</b> fingers 1, 2, 3 add notes above each open string. This uses the beginner finger-tape (D-major) shape.",
  violinMixed: "Open strings and first-position fingers together.",
  accidentals: "A <b>sharp (♯)</b> raises a note one half step; a <b>flat (♭)</b> lowers it one half step. On a piano these are usually the black keys.",
  durations: "A note's <b>shape</b> tells you how long to hold it — filled vs open head, stems, flags and dots.",
  rests: "A <b>rest</b> is a symbol for silence. Each note length has a matching rest.",
  time: "The <b>time signature</b> at the start: the top number = beats per bar, the bottom = which note counts as one beat.",
  ear: "<b>Ear training.</b> You hear C as an anchor, then a note — pick which note it was. Tap ♪ to replay. Trains your ear, not your eyes.",
  mixed: "A bit of everything. Read each symbol and pick the answer.",
};

// ---------- State ----------
let topic = "treble";
let difficulty = "easy";
let current = null;      // current question object
let previousKey = null;  // avoid repeating the exact same question
let answered = false;
let advanceTimer = null;
let stats = { streak: 0, correct: 0, total: 0, best: 0 };
let view = "practice";   // "practice" | "lessons" | "learn"
let category = "general"; // "general" | "lyre" | "violin" (practice only)
let session = null;      // active lesson run, or null in free practice

// ---------- Storage (localStorage — works in any browser) ----------
const STORE_KEY = "sheetMusicTrainer";
function loadStats() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) stats = { ...stats, ...JSON.parse(raw) };
  } catch (_) {}
}
function saveStats() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(stats)); } catch (_) {}
}

// ---------- Small utilities ----------
const rand = arr => arr[Math.floor(Math.random() * arr.length)];
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// correct + up to (n-1) distinct distractors, shuffled.
function buildChoices(correct, others, n = 4) {
  const pool = shuffle(others.filter(o => o !== correct));
  const opts = [correct, ...pool.slice(0, n - 1)];
  return shuffle(opts);
}

// ---------- Sound (Web Audio — no files, just synthesised tones) ----------
let soundOn = true;
try { soundOn = localStorage.getItem("sheetMusicTrainerSound") !== "off"; } catch (_) {}
let audioCtx = null;
function ensureAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
const PITCH_CLASS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiFromNote(letter, octave, accidental) {
  let m = (octave + 1) * 12 + PITCH_CLASS[letter];
  if (accidental === "♯") m += 1;       // ♯
  else if (accidental === "♭") m -= 1;  // ♭
  return m;
}
const freqFromMidi = m => 440 * Math.pow(2, (m - 69) / 12);

function playTone(frequency, duration = 0.7) {
  if (!soundOn) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.28, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}
// Metronome-style clicks (for time signatures): first beat accented.
function playClicks(n) {
  if (!soundOn) return;
  for (let i = 0; i < n; i++) setTimeout(() => playTone(i === 0 ? 900 : 650, 0.08), i * 250);
}
function beatsToSeconds(beats) {
  const map = { "4": 4, "3": 3, "2": 2, "1": 1, "½": 0.5, "¼": 0.25 };
  return (map[beats] || 1) * 0.42;
}

// ---------- SVG drawing ----------
const SVG_NS = "http://www.w3.org/2000/svg";
const staffSvg = document.getElementById("staff");
const INK = "#3a2b1e";

function el(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (text != null) node.textContent = text;
  return node;
}
function clearStaff() { staffSvg.innerHTML = ""; }

// Staff geometry (shared by every drawing).
const LEFT = 34, RIGHT = 306, BOTTOM_LINE_Y = 116, LINE_GAP = 12, STEP = LINE_GAP / 2;
const TOP_LINE_Y = BOTTOM_LINE_Y - 4 * LINE_GAP;
const MIDDLE_LINE_Y = BOTTOM_LINE_Y - 2 * LINE_GAP;

function drawStaffLines() {
  for (let i = 0; i < 5; i++) {
    const y = BOTTOM_LINE_Y - i * LINE_GAP;
    staffSvg.appendChild(el("line", { x1: LEFT, y1: y, x2: RIGHT, y2: y, stroke: INK, "stroke-width": 1.4 }));
  }
}
function drawClef(clef) {
  // Unicode clef glyph (𝄞 / 𝄢). Positioned so its body sits over the staff.
  const g = el("text", {
    x: LEFT + 4,
    y: clef === "treble" ? BOTTOM_LINE_Y + 13 : BOTTOM_LINE_Y - 20,
    "font-size": clef === "treble" ? 82 : 60,
    fill: INK,
    "font-family": "'Bravura', 'Noto Music', 'Segoe UI Symbol', 'Apple Symbols', serif",
  }, CLEFS[clef].glyph);
  staffSvg.appendChild(g);
}

function noteY(clef, noteDv) {
  return BOTTOM_LINE_Y - (noteDv - CLEFS[clef].refDv) * STEP;
}

// Draw ledger lines needed for a note that falls off the staff.
function drawLedgers(clef, noteDv, cx) {
  const off = noteDv - CLEFS[clef].refDv; // 0 = bottom line, 8 = top line
  const ledger = o => staffSvg.appendChild(el("line", {
    x1: cx - 15, y1: BOTTOM_LINE_Y - o * STEP, x2: cx + 15, y2: BOTTOM_LINE_Y - o * STEP,
    stroke: INK, "stroke-width": 1.4,
  }));
  if (off <= -2) for (let o = -2; o >= off; o -= 2) ledger(o);
  if (off >= 10) for (let o = 10; o <= off; o += 2) ledger(o);
}

function drawNoteHead(cx, cy, filled) {
  const head = el("ellipse", {
    cx, cy, rx: 8.4, ry: 6.1,
    transform: `rotate(-18 ${cx} ${cy})`,
    fill: filled ? INK : "none",
    stroke: INK, "stroke-width": filled ? 0 : 2.4,
  });
  staffSvg.appendChild(head);
}
function drawStem(cx, cy, up) {
  const x = up ? cx + 7.6 : cx - 7.6;
  staffSvg.appendChild(el("line", {
    x1: x, y1: cy, x2: x, y2: up ? cy - 44 : cy + 44,
    stroke: INK, "stroke-width": 1.8,
  }));
  return x;
}
function drawFlags(stemX, cy, count) {
  // Flags hang off the top of an upward stem.
  for (let i = 0; i < count; i++) {
    const y0 = cy - 44 + i * 11;
    staffSvg.appendChild(el("path", {
      d: `M ${stemX} ${y0} q 13 6 12 20 q 4 -12 -12 -13 Z`,
      fill: INK,
    }));
  }
}
function drawDot(cx, cy) {
  staffSvg.appendChild(el("circle", { cx: cx + 17, cy: cy - 3, r: 2.6, fill: INK }));
}

// A note on the staff (used for note-naming and sharps/flats).
function drawStaffNote(clef, note, accidental) {
  clearStaff();
  drawStaffLines();
  drawClef(clef);
  const cx = 196;
  const cy = noteY(clef, note.dv);
  drawLedgers(clef, note.dv, cx);
  if (accidental) {
    staffSvg.appendChild(el("text", {
      x: cx - 26, y: cy + 8, "font-size": 30, fill: INK,
      "font-family": "'Segoe UI Symbol', 'Noto Music', serif",
    }, accidental));
  }
  drawNoteHead(cx, cy, true);
  const up = cy >= MIDDLE_LINE_Y;
  drawStem(cx, cy, up);
}

// A single rhythm symbol, centred, no clef (it's about the shape).
function drawDurationSymbol(d) {
  clearStaff();
  const cx = 150, cy = 104;
  drawNoteHead(cx, cy, d.head === "filled");
  if (d.dot) drawDot(cx, cy);
  if (d.stem) {
    const stemX = drawStem(cx, cy, true);
    if (d.flags) drawFlags(stemX, cy, d.flags);
  }
}

// A rest, drawn on a short staff so whole vs half is distinguishable.
function drawRestSymbol(r) {
  clearStaff();
  drawStaffLines();
  const cx = 170;
  if (r.name === "Whole rest") {
    // block hanging below the 2nd line from the top
    staffSvg.appendChild(el("rect", { x: cx - 11, y: BOTTOM_LINE_Y - 3 * LINE_GAP, width: 22, height: 7, fill: INK }));
  } else if (r.name === "Half rest") {
    // block sitting on the middle line
    staffSvg.appendChild(el("rect", { x: cx - 11, y: MIDDLE_LINE_Y - 7, width: 22, height: 7, fill: INK }));
  } else if (r.name === "Quarter rest") {
    staffSvg.appendChild(el("path", {
      d: `M ${cx - 6} ${MIDDLE_LINE_Y - 22}
          l 11 13 l -9 9 l 12 14
          q -10 -6 -13 2 q -1 -9 7 -6 l -9 -11 l 9 -9 l -10 -12 Z`,
      fill: INK,
    }));
  } else { // Eighth rest
    staffSvg.appendChild(el("line", {
      x1: cx + 6, y1: MIDDLE_LINE_Y - 16, x2: cx - 6, y2: MIDDLE_LINE_Y + 12,
      stroke: INK, "stroke-width": 2.4,
    }));
    staffSvg.appendChild(el("circle", { cx: cx + 3, cy: MIDDLE_LINE_Y - 13, r: 4.2, fill: INK }));
    staffSvg.appendChild(el("path", {
      d: `M ${cx + 3} ${MIDDLE_LINE_Y - 13} q 8 -1 9 8`,
      fill: "none", stroke: INK, "stroke-width": 2.4,
    }));
  }
}

// Time signature: two stacked numbers on a staff.
function drawTimeSignature(ts) {
  clearStaff();
  drawStaffLines();
  const x = 175;
  const numAttrs = { "font-size": 30, "font-weight": 700, fill: INK, "text-anchor": "middle",
    "font-family": "'Iowan Old Style', Georgia, serif" };
  staffSvg.appendChild(el("text", { ...numAttrs, x, y: MIDDLE_LINE_Y - 2 }, String(ts.top)));
  staffSvg.appendChild(el("text", { ...numAttrs, x, y: BOTTOM_LINE_Y - 2 }, String(ts.bottom)));
}

// A big "String N" prompt for the reverse lyre quiz.
function drawStringNumber(n) {
  clearStaff();
  const cx = 170;
  staffSvg.appendChild(el("text", {
    x: cx, y: 66, "font-size": 22, fill: INK, "text-anchor": "middle",
    "font-family": "'Iowan Old Style', Georgia, serif",
  }, "String"));
  staffSvg.appendChild(el("text", {
    x: cx, y: 132, "font-size": 62, "font-weight": 700, fill: INK, "text-anchor": "middle",
    "font-family": "'Iowan Old Style', Georgia, serif",
  }, String(n)));
}

// ---------- Question generators ----------
// Each returns: { key, prompt, answerType:'letters'|'choices', options, correct,
//                 explainGood, explainBad, lyreNote? }

function genNote(clef) {
  const note = rand(POOLS[clef][difficulty]);
  return {
    key: "note:" + clef + ":" + note.name,
    prompt: "Which note is this?",
    draw: () => drawStaffNote(clef, note),
    answerType: "letters",
    correct: note.letter,
    explainGood: `Yes — that's <b>${note.name}</b>.`,
    explainBad: `This is <b>${note.name}</b>. Count lines and spaces up from ${CLEFS[clef].lineNote}.`,
    sound: () => playTone(freqFromMidi(midiFromNote(note.letter, note.octave))),
  };
}

function genAccidental() {
  // Draw a note on the treble staff with a sharp or flat in front of it.
  const note = rand(noteRange("F", 4, "E", 5));
  const isSharp = Math.random() < 0.5;
  const sym = isSharp ? "♯" : "♭";
  const full = note.letter + sym;
  const distractors = [
    note.letter,                                   // the natural
    note.letter + (isSharp ? "♭" : "♯"), // the other accidental, same letter
    rand(LETTERS.filter(l => l !== note.letter)) + sym, // a different letter, same accidental
  ];
  return {
    key: "acc:" + full + note.octave,
    prompt: "Name this note (watch the symbol in front):",
    draw: () => drawStaffNote("treble", note, sym),
    answerType: "choices",
    correct: full,
    options: buildChoices(full, distractors),
    explainGood: `Correct — <b>${full}</b>.`,
    explainBad: `It's <b>${full}</b>. The ${isSharp ? "sharp ♯ <b>raises</b>" : "flat ♭ <b>lowers</b>"} the ${note.letter} by a half step.`,
    sound: () => playTone(freqFromMidi(midiFromNote(note.letter, note.octave, sym))),
    tip: isSharp
      ? "A <b>sharp (♯)</b> raises the note a half step — the next key up (usually a black key)."
      : "A <b>flat (♭)</b> lowers the note a half step — the next key down (usually a black key).",
  };
}

function genDuration() {
  const d = rand(DURATIONS);
  const askName = Math.random() < 0.6;
  if (askName) {
    return {
      key: "dur:name:" + d.name,
      prompt: "What is this note called?",
      draw: () => drawDurationSymbol(d),
      answerType: "choices",
      correct: d.name,
      options: buildChoices(d.name, DURATIONS.map(x => x.name)),
      explainGood: `Right — a <b>${d.name.toLowerCase()}</b>.`,
      explainBad: `This is a <b>${d.name.toLowerCase()}</b>.`,
      sound: () => playTone(392, beatsToSeconds(d.beats)),
      tip: d.tip,
    };
  }
  return {
    key: "dur:beats:" + d.name,
    prompt: "In 4/4, how many beats does this note get?",
    draw: () => drawDurationSymbol(d),
    answerType: "choices",
    correct: d.beats,
    options: buildChoices(d.beats, ["4", "3", "2", "1", "½", "¼"]),
    explainGood: `Yes — a ${d.name.toLowerCase()} lasts <b>${d.beats}</b> ${d.beats === "1" ? "beat" : "beats"}.`,
    explainBad: `A ${d.name.toLowerCase()} lasts <b>${d.beats}</b> ${d.beats === "1" ? "beat" : "beats"}.`,
    sound: () => playTone(392, beatsToSeconds(d.beats)),
    tip: d.tip,
  };
}

function genRest() {
  const r = rand(RESTS);
  const askName = Math.random() < 0.6;
  if (askName) {
    return {
      key: "rest:name:" + r.name,
      prompt: "What rest is this? (a symbol for silence)",
      draw: () => drawRestSymbol(r),
      answerType: "choices",
      correct: r.name,
      options: buildChoices(r.name, RESTS.map(x => x.name)),
      explainGood: `Right — a <b>${r.name.toLowerCase()}</b>.`,
      explainBad: `This is a <b>${r.name.toLowerCase()}</b>.`,
      tip: r.tip,
    };
  }
  return {
    key: "rest:beats:" + r.name,
    prompt: "How many beats of silence is this rest?",
    draw: () => drawRestSymbol(r),
    answerType: "choices",
    correct: r.beats,
    options: buildChoices(r.beats, ["4", "2", "1", "½"]),
    explainGood: `Yes — <b>${r.beats}</b> ${r.beats === "1" ? "beat" : "beats"} of silence.`,
    explainBad: `A ${r.name.toLowerCase()} is <b>${r.beats}</b> ${r.beats === "1" ? "beat" : "beats"} of silence.`,
    tip: r.tip,
  };
}

function genTime() {
  const ts = rand(TIMESIGS);
  const askCount = Math.random() < 0.6;
  if (askCount) {
    return {
      key: "time:count:" + ts.top + ts.bottom,
      prompt: "How many beats are in each measure?",
      draw: () => drawTimeSignature(ts),
      answerType: "choices",
      correct: String(ts.top),
      options: buildChoices(String(ts.top), ["2", "3", "4", "6"]),
      explainGood: `Right — the <b>top number</b> is the beats per measure: <b>${ts.top}</b>.`,
      explainBad: `The top number is the beats per measure: <b>${ts.top}</b>.`,
      sound: () => playClicks(ts.top),
      tip: ts.tip,
    };
  }
  const unit = UNIT_NOTE[ts.bottom];
  return {
    key: "time:unit:" + ts.top + ts.bottom,
    prompt: "Which note gets one beat here?",
    draw: () => drawTimeSignature(ts),
    answerType: "choices",
    correct: unit,
    options: buildChoices(unit, ["Whole note", "Half note", "Quarter note", "Eighth note"]),
    explainGood: `Right — the <b>bottom number (${ts.bottom})</b> means the <b>${unit.toLowerCase()}</b> = 1 beat.`,
    explainBad: `The bottom number ${ts.bottom} means the <b>${unit.toLowerCase()}</b> gets one beat.`,
    sound: () => playClicks(ts.top),
    tip: ts.tip,
  };
}

// Reverse quiz on the lyre: string number ↔ note, both directions.
function genLyre() {
  const note = rand(LYRE_NOTES);
  const midi = midiFromNote(note.letter, note.octave);
  const noteToString = Math.random() < 0.5;
  if (noteToString) {
    return {
      key: "lyre:s:" + note.name,
      prompt: "Which lyre string plays this note?",
      draw: () => { drawStaffNote("treble", note); highlightString(note.name); },
      answerType: "choices",
      correct: String(note.string),
      options: buildChoices(String(note.string), LYRE_NOTES.map(n => String(n.string))),
      explainGood: `Yes — <b>${note.name}</b> is <b>string ${note.string}</b>.`,
      explainBad: `<b>${note.name}</b> is <b>string ${note.string}</b>, counting up from the lowest.`,
      lyreNote: note.name,
      sound: () => playTone(freqFromMidi(midi)),
      tip: "String 1 is the lowest (G3); each string up is the next note.",
    };
  }
  return {
    key: "lyre:n:" + note.name,
    prompt: `Which note is string ${note.string}?`,
    draw: () => { drawStringNumber(note.string); highlightString(note.name); },
    answerType: "letters",
    correct: note.letter,
    explainGood: `Yes — string ${note.string} is <b>${note.name}</b>.`,
    explainBad: `String ${note.string} is <b>${note.name}</b>.`,
    lyreNote: note.name,
    sound: () => playTone(freqFromMidi(midi)),
    tip: "Count up the scale from string 1 = G3.",
  };
}

// Violin: identify the four open strings, both directions.
function genViolinOpen() {
  const s = rand(VIOLIN);
  const n = vNote(s.open);
  const midi = midiFromNote(n.letter, n.octave);
  const noteToString = Math.random() < 0.5;
  if (noteToString) {
    return {
      key: "vopen:s:" + s.string,
      prompt: "Which open string is this?",
      draw: () => { drawStaffNote("treble", n); drawViolinBoard(null, null); },
      answerType: "choices",
      correct: s.string,
      options: shuffle(VIOLIN.map(x => x.string)),
      explainGood: `Yes — the open <b>${s.string} string</b> (${n.name}).`,
      explainBad: `That's the open <b>${s.string} string</b> (${n.name}).`,
      violin: { string: s.string, finger: 0 },
      sound: () => playTone(freqFromMidi(midi)),
      tip: "The four open strings, low to high, are <b>G D A E</b>.",
    };
  }
  return {
    key: "vopen:n:" + s.string,
    prompt: `What note is the open ${s.string} string?`,
    draw: () => { drawViolinLabel("open string", s.string); drawViolinBoard(s.string, 0); },
    answerType: "choices",
    correct: n.name,
    options: buildChoices(n.name, VIOLIN.map(x => vNote(x.open).name)),
    explainGood: `Yes — the ${s.string} string is <b>${n.name}</b>.`,
    explainBad: `The open ${s.string} string is <b>${n.name}</b>.`,
    violin: { string: s.string, finger: 0 },
    sound: () => playTone(freqFromMidi(midi)),
    tip: "Open strings, low to high: G3, D4, A4, E5.",
  };
}

// Violin: first-position finger placements, both directions.
function genViolinFinger() {
  const s = rand(VIOLIN);
  const fg = rand(s.fingers);
  const n = vNote(fg);
  const midi = midiFromNote(n.letter, n.octave, n.acc);
  const label = `${s.string} string · ${ordinal(fg.f)} finger`;
  const readNote = Math.random() < 0.6;
  if (readNote) {
    return {
      key: "vfing:f:" + s.string + fg.f,
      prompt: "Read this note — which string & finger?",
      draw: () => { drawStaffNote("treble", n, n.acc); drawViolinBoard(null, null); },
      answerType: "choices",
      correct: label,
      options: buildChoices(label, allViolinFingerLabels()),
      explainGood: `Yes — <b>${n.name}</b> is the ${label}.`,
      explainBad: `<b>${n.name}</b> is played with the ${label}.`,
      violin: { string: s.string, finger: fg.f },
      sound: () => playTone(freqFromMidi(midi)),
      tip: "In first position, fingers 1, 2, 3 sit just past the nut — the finger tapes.",
    };
  }
  return {
    key: "vfing:n:" + s.string + fg.f,
    prompt: `On the ${s.string} string, what's the ${ordinal(fg.f)} finger?`,
    draw: () => { drawViolinLabel(s.string + " string", ordinal(fg.f) + " finger"); drawViolinBoard(s.string, fg.f); },
    answerType: "choices",
    correct: n.name,
    options: buildChoices(n.name, allViolinNoteNames()),
    explainGood: `Yes — that's <b>${n.name}</b>.`,
    explainBad: `That's <b>${n.name}</b>.`,
    violin: { string: s.string, finger: fg.f },
    sound: () => playTone(freqFromMidi(midi)),
    tip: "Each string climbs the scale as you add fingers 1, 2, 3.",
  };
}
const VIOLIN_GENS = [genViolinOpen, genViolinFinger];

// A "tap to hear" prompt for ear training (the note isn't shown until you answer).
function drawEarPrompt() {
  clearStaff();
  staffSvg.appendChild(el("text", {
    x: 170, y: 100, "font-size": 60, fill: INK, "text-anchor": "middle",
    "font-family": "'Segoe UI Symbol','Noto Music',serif",
  }, "♪"));
  staffSvg.appendChild(el("text", {
    x: 170, y: 138, "font-size": 13, fill: "#6d5a48", "text-anchor": "middle",
    "font-family": "Georgia, serif",
  }, "tap here to hear the note"));
}

// Ear training: hear C (an anchor), then a note; name the note. Trains relative pitch.
function genEar() {
  const note = rand(noteRange("C", 5, "B", 5)); // one octave of naturals
  const midi = midiFromNote(note.letter, note.octave);
  const hear = () => {
    playTone(freqFromMidi(midiFromNote("C", 5)), 0.45);
    setTimeout(() => playTone(freqFromMidi(midi), 0.75), 550);
  };
  return {
    key: "ear:" + note.name,
    prompt: "Which note did you hear? (tap ♪ to replay)",
    draw: drawEarPrompt,
    answerType: "letters",
    correct: note.letter,
    explainGood: `Yes — that was <b>${note.name}</b>.`,
    explainBad: `That was <b>${note.name}</b> — the note played just after your C anchor.`,
    replay: hear,
    autoplay: hear,
    onReveal: () => drawStaffNote("treble", note),
    sound: () => playTone(freqFromMidi(midi), 0.75),
    tip: "You hear <b>C</b> first as an anchor, then the note. Hum up from C to place it.",
  };
}

const MIXED_GENS = [() => genNote("treble"), () => genNote("bass"), genAccidental, genDuration, genRest, genTime];

function generate() {
  switch (topic) {
    case "treble": return genNote("treble");
    case "bass": return genNote("bass");
    case "accidentals": return genAccidental();
    case "durations": return genDuration();
    case "rests": return genRest();
    case "time": return genTime();
    case "ear": return genEar();
    case "mixed": return rand(MIXED_GENS)();
    case "lyre": return genLyre();
    case "violinOpen": return genViolinOpen();
    case "violinFingers": return genViolinFinger();
    case "violinMixed": return rand(VIOLIN_GENS)();
    default: return genNote("treble");
  }
}

// ---------- Lyre panel ----------
const lyrePanel = document.getElementById("lyrePanel");
const stringsWrap = document.getElementById("strings");
function buildStrings() {
  stringsWrap.innerHTML = "";
  LYRE_NOTES.forEach(note => {
    const s = document.createElement("div");
    s.className = "string";
    s.dataset.name = note.name;
    const wire = document.createElement("div");
    wire.className = "wire";
    wire.style.height = `${54 - (note.string - 1) * 1.7}px`;
    const pitch = document.createElement("span");
    pitch.className = "pitch";
    pitch.textContent = note.name;
    s.append(wire, pitch);
    stringsWrap.appendChild(s);
  });
}
function pluckString(name) {
  stringsWrap.querySelectorAll(".string").forEach(s => s.classList.remove("is-hit"));
  highlightString(name);
}
function highlightString(name) {
  const target = stringsWrap.querySelector(`.string[data-name="${name}"]`);
  if (target) { void target.offsetWidth; target.classList.add("is-hit"); }
}

// ---------- Violin fingerboard ----------
const violinBoard = document.getElementById("violinBoard");
const V_ROW_Y = { G: 26, D: 48, A: 70, E: 92 };
const V_NUT_X = 48, V_END_X = 288;
const V_COL_X = { 0: V_NUT_X, 1: 108, 2: 172, 3: 236 };
// hlString/hlFinger: highlight one position (finger 0 = open). Pass null for none.
function drawViolinBoard(hlString, hlFinger) {
  violinBoard.innerHTML = "";
  const add = n => violinBoard.appendChild(n);
  // fingerboard
  add(el("rect", { x: V_NUT_X, y: 16, width: V_END_X - V_NUT_X, height: 84, rx: 5, fill: "#c9b48a", opacity: 0.4 }));
  add(el("line", { x1: V_NUT_X, y1: 14, x2: V_NUT_X, y2: 100, stroke: INK, "stroke-width": 3 })); // nut
  // finger tape columns + numbers along the top
  [1, 2, 3].forEach(f => {
    add(el("line", { x1: V_COL_X[f], y1: 18, x2: V_COL_X[f], y2: 98, stroke: "#8a7a58", "stroke-width": 1, "stroke-dasharray": "2 3" }));
    add(el("text", { x: V_COL_X[f], y: 12, "font-size": 9, fill: "#6d5a48", "text-anchor": "middle", "font-family": "Georgia, serif" }, ordinal(f)));
  });
  // strings (low G at top), with a letter label at the left
  ["G", "D", "A", "E"].forEach(s => {
    const y = V_ROW_Y[s];
    add(el("line", { x1: V_NUT_X, y1: y, x2: V_END_X, y2: y, stroke: "#7a6a48", "stroke-width": 1.4 }));
    add(el("text", { x: 22, y: y + 4, "font-size": 13, "font-weight": 700, fill: INK, "text-anchor": "middle", "font-family": "Georgia, serif" }, s));
    // faint dots at each finger position so the layout is visible
    [1, 2, 3].forEach(f => add(el("circle", { cx: V_COL_X[f], cy: y, r: 2.4, fill: "#8a7a58" })));
  });
  // highlight
  if (hlString) {
    const y = V_ROW_Y[hlString];
    const x = V_COL_X[hlFinger];
    add(el("circle", { cx: x, cy: y, r: 8, fill: "#b08a3e", stroke: INK, "stroke-width": 1.4 }));
    add(el("text", { x, y: y + 3.5, "font-size": 10, "font-weight": 700, fill: "#2a1f14", "text-anchor": "middle", "font-family": "Georgia, serif" },
      hlFinger === 0 ? "0" : String(hlFinger)));
  }
}
// A text label in the staff area (used when the fingerboard is the prompt).
function drawViolinLabel(line1, line2) {
  clearStaff();
  staffSvg.appendChild(el("text", { x: 170, y: 78, "font-size": 22, fill: INK, "text-anchor": "middle", "font-family": "'Iowan Old Style', Georgia, serif" }, line1));
  staffSvg.appendChild(el("text", { x: 170, y: 112, "font-size": 20, fill: "#6d5a48", "text-anchor": "middle", "font-family": "'Iowan Old Style', Georgia, serif" }, line2));
}

// ---------- Rendering the round ----------
const promptEl = document.getElementById("prompt");
const feedbackEl = document.getElementById("feedback");
const answersEl = document.getElementById("answers");
const learnEl = document.getElementById("learn");

function renderAnswers(q) {
  answersEl.innerHTML = "";
  answersEl.className = "answers " + (q.answerType === "letters" ? "letters" : "choices");
  const values = q.answerType === "letters" ? LETTERS : q.options;
  values.forEach(val => {
    const btn = document.createElement("button");
    btn.className = "ans-btn";
    btn.textContent = val;
    btn.dataset.value = val;
    btn.addEventListener("click", () => answer(val, btn));
    answersEl.appendChild(btn);
  });
}

function nextQuestion() {
  clearTimeout(advanceTimer);
  let q;
  let guard = 0;
  do { q = generate(); } while (q.key === previousKey && ++guard < 12);
  previousKey = q.key;
  current = q;
  answered = false;
  nextBtn.hidden = true;
  if (session) { session.asked++; updateLessonProgress(); }

  // Prepare instrument panels before drawing, so a highlight set during draw survives.
  lyrePanel.hidden = category !== "lyre";
  violinPanel.hidden = category !== "violin";
  stringsWrap.querySelectorAll(".string").forEach(s => s.classList.remove("is-hit"));

  q.draw();
  promptEl.textContent = q.prompt;
  feedbackEl.textContent = " ";
  feedbackEl.className = "feedback";
  learnEl.innerHTML = q.tip || "";
  renderAnswers(q);

  // Ear training auto-plays the note (may be blocked until the first tap — then tap ♪).
  if (q.autoplay) setTimeout(() => { if (current === q) q.autoplay(); }, 300);
}

function answer(value, btn) {
  if (answered || !current) return;
  answered = true;
  stats.total += 1;

  const right = value === current.correct;
  const buttons = Array.from(answersEl.querySelectorAll(".ans-btn"));
  buttons.forEach(b => (b.disabled = true));

  if (right) {
    stats.correct += 1;
    stats.streak += 1;
    if (stats.streak > stats.best) stats.best = stats.streak;
    btn.classList.add("was-right");
    feedbackEl.innerHTML = current.explainGood;
    feedbackEl.className = "feedback is-good";
  } else {
    stats.streak = 0;
    btn.classList.add("was-wrong");
    const correctBtn = buttons.find(b => b.dataset.value === current.correct);
    if (correctBtn) correctBtn.classList.add("was-right");
    buttons.forEach(b => { if (!b.classList.contains("was-right") && !b.classList.contains("was-wrong")) b.classList.add("dim"); });
    feedbackEl.innerHTML = current.explainBad;
    feedbackEl.className = "feedback is-bad";
  }

  if (current.onReveal) current.onReveal();  // ear training: show the note now
  if (current.lyreNote) pluckString(current.lyreNote);
  if (current.violin) drawViolinBoard(current.violin.string, current.violin.finger);
  if (current.tip) learnEl.innerHTML = current.tip;
  if (current.sound) { try { current.sound(); } catch (_) {} }

  if (session && right) session.correct += 1;
  renderStats();
  saveStats();

  // Wait for the user — they advance with the Next button (or tapping the card).
  const lastInLesson = session && session.asked >= session.lesson.count;
  nextBtn.textContent = lastInLesson ? "See results ▸" : "Next ▸";
  nextBtn.hidden = false;
}

// After the pause: continue practice, or advance / finish a lesson.
function afterAnswer() {
  if (session && session.asked >= session.lesson.count) finishLesson();
  else nextQuestion();
}

// ---------- Stats ----------
function renderStats() {
  document.getElementById("streak").textContent = stats.streak;
  document.getElementById("correct").textContent = stats.correct;
  document.getElementById("total").textContent = stats.total;
  document.getElementById("best").textContent = stats.best;
}

// ---------- Element references ----------
const catButtons = Array.from(document.querySelectorAll(".chip.cat"));
const topicsEl = document.getElementById("topics");
const difficultyBox = document.getElementById("difficulty");
const diffEasyBtn = document.getElementById("diffEasy");
const diffFullBtn = document.getElementById("diffFull");
const tabs = Array.from(document.querySelectorAll(".tab"));
const practiceControls = document.getElementById("practiceControls");
const violinPanel = document.getElementById("violinPanel");
const lessonListEl = document.getElementById("lessonList");
const lessonPanel = document.getElementById("lessonPanel");
const lessonTitleEl = document.getElementById("lessonTitle");
const lessonTeachEl = document.getElementById("lessonTeach");
const lessonProgressEl = document.getElementById("lessonProgress");
const progressFillEl = document.getElementById("progressFill");
const playArea = document.getElementById("playArea");
const nextBtn = document.getElementById("nextBtn");
const scoreboardEl = document.getElementById("scoreboard");
const learnView = document.getElementById("learnView");
const sessionResult = document.getElementById("sessionResult");
const resultTitleEl = document.getElementById("resultTitle");
const resultScoreEl = document.getElementById("resultScore");
const resultMsgEl = document.getElementById("resultMsg");
const resultNextBtn = document.getElementById("resultNext");
const resultRetryBtn = document.getElementById("resultRetry");

const show = (elm, on) => { elm.hidden = !on; };

// ---------- Practice: category / topic / difficulty ----------
const CATEGORIES = {
  general: ["treble", "bass", "accidentals", "durations", "rests", "time", "ear", "mixed"],
  lyre: ["lyre"],
  violin: ["violinOpen", "violinFingers", "violinMixed"],
};
const TOPIC_LABELS = {
  treble: "Treble clef", bass: "Bass clef", accidentals: "Sharps & flats",
  durations: "Note lengths", rests: "Rests", time: "Time signatures",
  ear: "Ear training", mixed: "Mixed",
  lyre: "Strings",
  violinOpen: "Open strings", violinFingers: "Finger positions", violinMixed: "Mixed",
};

// Build the topic chips for a category and select the first one.
function renderTopics(cat) {
  topicsEl.innerHTML = "";
  CATEGORIES[cat].forEach((t, i) => {
    const btn = document.createElement("button");
    btn.className = "chip" + (i === 0 ? " is-active" : "");
    btn.dataset.topic = t;
    btn.textContent = TOPIC_LABELS[t];
    btn.addEventListener("click", () => setTopic(t));
    topicsEl.appendChild(btn);
  });
  topic = CATEGORIES[cat][0];
}

function setCategory(cat) {
  category = cat;
  catButtons.forEach(c => c.classList.toggle("is-active", c.dataset.cat === cat));
  renderTopics(cat);
  applyTopic();
}

function setTopic(next) {
  topic = next;
  Array.from(topicsEl.children).forEach(c => c.classList.toggle("is-active", c.dataset.topic === next));
  applyTopic();
}

// Shared work when topic/category changes: difficulty visibility, new question, intro.
function applyTopic() {
  difficultyBox.hidden = !(topic === "treble" || topic === "bass");
  previousKey = null;
  nextQuestion();
  if (TOPIC_INTRO[topic]) learnEl.innerHTML = TOPIC_INTRO[topic]; // intro until first answer
}

function setDifficulty(next) {
  difficulty = next;
  diffEasyBtn.classList.toggle("is-active", next === "easy");
  diffFullBtn.classList.toggle("is-active", next === "full");
  diffEasyBtn.setAttribute("aria-selected", next === "easy");
  diffFullBtn.setAttribute("aria-selected", next === "full");
  previousKey = null;
  nextQuestion();
}
catButtons.forEach(c => c.addEventListener("click", () => setCategory(c.dataset.cat)));
diffEasyBtn.addEventListener("click", () => setDifficulty("easy"));
diffFullBtn.addEventListener("click", () => setDifficulty("full"));

// ---------- Views ----------
function setView(v) {
  view = v;
  tabs.forEach(t => t.classList.toggle("is-active", t.dataset.view === v));
  session = null;
  clearTimeout(advanceTimer);
  if (v === "practice") {
    show(practiceControls, true); show(lessonListEl, false); show(lessonPanel, false);
    show(playArea, true); show(sessionResult, false); show(scoreboardEl, true); show(learnView, false);
    setCategory(category);
  } else if (v === "lessons") {
    show(practiceControls, false); show(lessonListEl, true); show(lessonPanel, false);
    show(playArea, false); show(sessionResult, false); show(scoreboardEl, false); show(learnView, false);
    renderLessonList();
  } else {
    show(practiceControls, false); show(lessonListEl, false); show(lessonPanel, false);
    show(playArea, false); show(sessionResult, false); show(scoreboardEl, false); show(learnView, true);
    renderReference();
  }
}
tabs.forEach(t => t.addEventListener("click", () => setView(t.dataset.view)));

// ---------- Lessons ----------
const LESSONS = [
  { id: "treble1", topic: "treble", difficulty: "easy", count: 10, needed: 8,
    title: "1 · Treble clef basics", sub: "Name notes on the lines & spaces",
    teach: "The treble clef's <b>lines</b> spell <span class='mnemonic'>E&nbsp;G&nbsp;B&nbsp;D&nbsp;F</span> (‘Every Good Boy Does Fine’) bottom to top; the <b>spaces</b> spell <span class='mnemonic'>F&nbsp;A&nbsp;C&nbsp;E</span>." },
  { id: "treble2", topic: "treble", difficulty: "full", count: 10, needed: 8,
    title: "2 · Treble + ledger lines", sub: "Notes above & below the staff",
    teach: "Notes off the staff sit on little <b>ledger lines</b>. <b>Middle C (C4)</b> is one ledger line below the treble staff." },
  { id: "bass1", topic: "bass", difficulty: "easy", count: 10, needed: 8,
    title: "3 · Bass clef basics", sub: "The lower staff",
    teach: "Bass <b>lines</b> spell <span class='mnemonic'>G&nbsp;B&nbsp;D&nbsp;F&nbsp;A</span> (‘Good Boys Do Fine Always’); <b>spaces</b> spell <span class='mnemonic'>A&nbsp;C&nbsp;E&nbsp;G</span> (‘All Cows Eat Grass’)." },
  { id: "bass2", topic: "bass", difficulty: "full", count: 10, needed: 8,
    title: "4 · Bass + ledger lines", sub: "Low notes & middle C from below",
    teach: "Middle C sits one ledger line <b>above</b> the bass staff — the same note that's below the treble staff." },
  { id: "acc", topic: "accidentals", difficulty: "easy", count: 8, needed: 6,
    title: "5 · Sharps & flats", sub: "♯ raises, ♭ lowers",
    teach: "A <b>sharp (♯)</b> raises a note one half step; a <b>flat (♭)</b> lowers it one half step. The symbol sits just before the note." },
  { id: "dur", topic: "durations", difficulty: "easy", count: 10, needed: 7,
    title: "6 · Note lengths", sub: "How long to hold a note",
    teach: "The note's shape gives its length: whole = 4 beats, half = 2, quarter = 1, eighth = ½, sixteenth = ¼. A <b>dot</b> adds half again." },
  { id: "rest", topic: "rests", difficulty: "easy", count: 8, needed: 6,
    title: "7 · Rests", sub: "Symbols for silence",
    teach: "A <b>rest</b> means silence. Each note length has a matching rest of the same duration." },
  { id: "time", topic: "time", difficulty: "easy", count: 8, needed: 6,
    title: "8 · Time signatures", sub: "Beats per measure",
    teach: "Top number = <b>beats per measure</b>; bottom number = <b>which note is one beat</b> (4 = quarter note)." },
  { id: "ear", topic: "ear", difficulty: "easy", count: 8, needed: 5,
    title: "9 · Ear training", sub: "Name the note you hear",
    teach: "You'll hear <b>C</b> as an anchor, then a note — pick which note it was. Tap ♪ to replay. This trains your ear, the hardest and most useful skill." },
  { id: "mixed", topic: "mixed", difficulty: "full", count: 12, needed: 9,
    title: "10 · Mixed review", sub: "Everything together",
    teach: "A bit of everything you've learned. Read each symbol carefully." },
];

const LESSON_KEY = "sheetMusicTrainerLessons";
let lessonsDone = new Set();
function loadLessons() {
  try { const r = localStorage.getItem(LESSON_KEY); if (r) lessonsDone = new Set(JSON.parse(r)); } catch (_) {}
}
function saveLessons() {
  try { localStorage.setItem(LESSON_KEY, JSON.stringify([...lessonsDone])); } catch (_) {}
}

function renderLessonList() {
  lessonListEl.innerHTML = "";
  LESSONS.forEach((lesson, i) => {
    const unlocked = i === 0 || lessonsDone.has(LESSONS[i - 1].id);
    const done = lessonsDone.has(lesson.id);
    const card = document.createElement("button");
    card.className = "lesson-card" + (done ? " done" : "");
    card.disabled = !unlocked;
    card.innerHTML =
      `<span class="lesson-badge">${done ? "✓" : i + 1}</span>` +
      `<span class="lesson-card-body">` +
        `<span class="lesson-card-title">${lesson.title}</span>` +
        `<span class="lesson-card-sub">${lesson.sub}</span>` +
      `</span>` +
      (unlocked ? "" : `<span class="lesson-lock" aria-label="Locked">🔒</span>`);
    if (unlocked) card.addEventListener("click", () => startLesson(lesson.id));
    lessonListEl.appendChild(card);
  });
}

function updateLessonProgress() {
  if (!session) return;
  const { asked, correct, lesson } = session;
  const n = Math.min(asked, lesson.count);
  lessonProgressEl.textContent = `Q ${n} / ${lesson.count} · ${correct} right`;
  progressFillEl.style.width = `${(n / lesson.count) * 100}%`;
}

function startLesson(id) {
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson) return;
  session = { lesson, asked: 0, correct: 0 };
  category = "general";   // lessons are general music reading; hide instrument panels
  topic = lesson.topic;
  difficulty = lesson.difficulty;
  show(practiceControls, false); show(lessonListEl, false); show(learnView, false);
  show(sessionResult, false); show(scoreboardEl, false);
  show(lessonPanel, true); show(playArea, true);
  lessonTitleEl.textContent = lesson.title;
  lessonTeachEl.innerHTML = lesson.teach;
  previousKey = null;
  nextQuestion();
}

function finishLesson() {
  const { lesson, correct } = session;
  const passed = correct >= lesson.needed;
  if (passed && !lessonsDone.has(lesson.id)) { lessonsDone.add(lesson.id); saveLessons(); }

  show(playArea, false); show(lessonPanel, false); show(sessionResult, true);
  resultTitleEl.textContent = passed ? "Lesson complete! 🎉" : "So close!";
  resultScoreEl.textContent = `${correct} / ${lesson.count}`;
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  resultMsgEl.innerHTML = passed
    ? (next ? "Nicely done — the next lesson is unlocked." : "You've finished every lesson. Bravo!")
    : `You need ${lesson.needed} correct to pass. Have another go — you've got this.`;
  resultNextBtn.hidden = !(passed && next);
  resultNextBtn.onclick = () => next && startLesson(next.id);
  resultRetryBtn.onclick = () => startLesson(lesson.id);
  session = null;
}

document.getElementById("lessonExit").addEventListener("click", () => setView("lessons"));
document.getElementById("resultBack").addEventListener("click", () => setView("lessons"));

// The Next button advances at the user's pace.
nextBtn.addEventListener("click", () => { if (answered) afterAnswer(); });

// Tap the stage: replay the ear-training note before answering, or advance after.
document.getElementById("stage").addEventListener("click", () => {
  if (answered && !playArea.hidden) { afterAnswer(); return; }
  if (!answered && current && current.replay) { ensureAudio(); current.replay(); }
});

// Reset practice score.
document.getElementById("reset").addEventListener("click", () => {
  stats = { streak: 0, correct: 0, total: 0, best: 0 };
  saveStats();
  renderStats();
});

// Sound on/off toggle.
const soundBtn = document.getElementById("soundToggle");
function updateSoundBtn() {
  soundBtn.textContent = soundOn ? "🔊" : "🔇";
  soundBtn.classList.toggle("is-off", !soundOn);
}
soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  try { localStorage.setItem("sheetMusicTrainerSound", soundOn ? "on" : "off"); } catch (_) {}
  updateSoundBtn();
  if (soundOn) { ensureAudio(); playTone(freqFromMidi(69), 0.25); } // little confirmation A4
});
updateSoundBtn();

// Keyboard shortcuts (desktop): letters for note names, 1–7 for choices.
document.addEventListener("keydown", e => {
  if (answered || !current) {
    if (answered && !playArea.hidden && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); afterAnswer(); }
    return;
  }
  if (playArea.hidden) return;
  const buttons = Array.from(answersEl.querySelectorAll(".ans-btn"));
  if (current.answerType === "letters") {
    const b = buttons.find(x => x.dataset.value === e.key.toUpperCase());
    if (b) b.click();
  } else {
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= buttons.length) buttons[n - 1].click();
  }
});

// ---------- Learn reference ----------
let refRendered = false;
function drawLabeledStaff(svg, clef) {
  svg.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const y = BOTTOM_LINE_Y - i * LINE_GAP;
    svg.appendChild(el("line", { x1: LEFT, y1: y, x2: RIGHT, y2: y, stroke: INK, "stroke-width": 1.4 }));
  }
  svg.appendChild(el("text", {
    x: LEFT + 4, y: clef === "treble" ? BOTTOM_LINE_Y + 13 : BOTTOM_LINE_Y - 20,
    "font-size": clef === "treble" ? 82 : 60, fill: INK,
    "font-family": "'Bravura','Noto Music','Segoe UI Symbol','Apple Symbols',serif",
  }, CLEFS[clef].glyph));
  const n = 9, x0 = 78, x1 = RIGHT - 14;
  for (let off = 0; off < n; off++) {
    const cx = x0 + (x1 - x0) * off / (n - 1);
    const cy = BOTTOM_LINE_Y - off * STEP;
    svg.appendChild(el("ellipse", { cx, cy, rx: 7, ry: 5, transform: `rotate(-18 ${cx} ${cy})`, fill: INK }));
    const letter = LETTERS[(((CLEFS[clef].refDv + off) % 7) + 7) % 7];
    svg.appendChild(el("text", {
      x: cx, y: BOTTOM_LINE_Y + 28, "font-size": 13, "font-weight": 700, fill: INK,
      "text-anchor": "middle", "font-family": "Georgia, serif",
    }, letter));
  }
}

function renderReference() {
  if (refRendered) return;
  refRendered = true;
  learnView.innerHTML = `
    <section>
      <h2>The staff & the musical alphabet</h2>
      <p>Music sits on a <b>staff</b> of 5 lines and 4 spaces. Higher up = higher pitch. Every line and space is a letter, and there are only 7: <b>A B C D E F G</b>, repeating.</p>
    </section>
    <section>
      <h2>Treble clef 𝄞</h2>
      <p>For higher notes — right hand, flute, violin, your lyre. Reading up the staff, each note is the next letter:</p>
      <div class="ref-diagram"><svg id="refTreble" viewBox="0 0 340 170"></svg></div>
      <table>
        <tr><th>Lines (bottom→top)</th><td>E G B D F — <span class="mnemonic">Every Good Boy Does Fine</span></td></tr>
        <tr><th>Spaces (bottom→top)</th><td>F A C E — <span class="mnemonic">spells FACE</span></td></tr>
      </table>
    </section>
    <section>
      <h2>Bass clef 𝄢</h2>
      <p>For lower notes — left hand, cello, bass. The lines and spaces spell different letters than treble:</p>
      <div class="ref-diagram"><svg id="refBass" viewBox="0 0 340 170"></svg></div>
      <table>
        <tr><th>Lines (bottom→top)</th><td>G B D F A — <span class="mnemonic">Good Boys Do Fine Always</span></td></tr>
        <tr><th>Spaces (bottom→top)</th><td>A C E G — <span class="mnemonic">All Cows Eat Grass</span></td></tr>
      </table>
    </section>
    <section>
      <h2>Ledger lines & middle C</h2>
      <p>Notes too high or low for the staff get tiny extra <b>ledger lines</b>. <b>Middle C (C4)</b> is the ‘handshake’ note: one ledger line <b>below</b> the treble staff and one <b>above</b> the bass staff.</p>
    </section>
    <section>
      <h2>Sharps ♯, flats ♭, naturals ♮</h2>
      <p>These shift a note by a <b>half step</b> — the smallest distance in music (the very next key on a piano).</p>
      <ul>
        <li><b>Sharp ♯</b> — up a half step (next key higher)</li>
        <li><b>Flat ♭</b> — down a half step (next key lower)</li>
        <li><b>Natural ♮</b> — cancels a sharp or flat</li>
      </ul>
      <p>A group of ♯ or ♭ right after the clef is a <b>key signature</b> — it applies to the whole piece. Your lyre is in C major (no sharps or flats).</p>
    </section>
    <section>
      <h2>How long to hold a note</h2>
      <p>The shape tells you the length. Counting in 4/4 (a quarter note = 1 beat):</p>
      <table>
        <tr><th>Note</th><th>Looks like</th><th>Beats</th></tr>
        <tr><td>Whole</td><td>open oval, no stem</td><td>4</td></tr>
        <tr><td>Half</td><td>open oval + stem</td><td>2</td></tr>
        <tr><td>Quarter</td><td>filled + stem</td><td>1</td></tr>
        <tr><td>Eighth</td><td>filled + 1 flag</td><td>½</td></tr>
        <tr><td>Sixteenth</td><td>filled + 2 flags</td><td>¼</td></tr>
      </table>
      <p>A <b>dot</b> after a note adds half its value (dotted half = 3 beats). A <b>tie</b> joins two notes into one held sound.</p>
    </section>
    <section>
      <h2>Rests — silence</h2>
      <p>Every note length has a matching <b>rest</b> meaning ‘don't play’: whole = 4 beats, half = 2, quarter = 1, eighth = ½. Silence is part of the music — keep counting through it.</p>
    </section>
    <section>
      <h2>Time signatures</h2>
      <p>The two stacked numbers at the start. <b>Top</b> = beats per measure. <b>Bottom</b> = which note is one beat (4 = quarter, 8 = eighth).</p>
      <ul>
        <li><b>4/4</b> — 4 beats per bar (‘common time’)</li>
        <li><b>3/4</b> — 3 beats per bar (a waltz)</li>
        <li><b>6/8</b> — 6 eighth-note counts, felt in 2 groups of 3</li>
      </ul>
      <p><b>Bar lines</b> divide the staff into <b>measures</b>, each holding exactly that many beats.</p>
    </section>
    <section>
      <h2>You'll also see…</h2>
      <ul>
        <li><b>Dynamics</b> (loudness): <b>p</b> soft, <b>f</b> loud, <b>mf</b> medium-loud; crescendo = get louder.</li>
        <li><b>Tempo</b> (speed): Adagio (slow), Andante (walking), Allegro (fast).</li>
      </ul>
    </section>
    <section>
      <h2>Practice tips</h2>
      <ul>
        <li>Say note names out loud as you point — aim for instant recognition.</li>
        <li>Clap rhythms separately, counting “1-2-3-4”.</li>
        <li>On the lyre: read → say the name → pluck the string.</li>
        <li>5–10 minutes daily beats one long session.</li>
      </ul>
    </section>`;
  drawLabeledStaff(document.getElementById("refTreble"), "treble");
  drawLabeledStaff(document.getElementById("refBass"), "bass");
}

// ---------- Init ----------
buildStrings();
loadStats();
loadLessons();
renderStats();
setView("practice"); // builds the General topic chips and asks the first question

// Progressive enhancement: register the service worker when served over http(s).
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
