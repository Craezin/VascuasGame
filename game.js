// Project Vascuas. Rules and numbers: balance.js. Pictures: art.js. Everything else is here.
{
const $ = id => document.getElementById(id);
const B = Balance;
const canvas = $('world'), ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'vascuas-save-v1';

// ---- Save game: kept in this browser only ----
const fresh = () => ({ gold: 0, levels: [0, 0, 0], best: 0, runs: 0, kills: 0, tenders: 0, items: 0, earned: 0, seconds: 0, won: false, sound: true, music: true, run: null, tiers: 8 });
let save = fresh();
try {
  const old = JSON.parse(localStorage.getItem(KEY) || '{}');
  // Weapon and armour used to have 10 levels. Move an older save to the nearest metal that is no weaker.
  if (old.levels && !old.tiers) old.levels = old.levels.map((l, i) => i === 2 ? l : Math.min(8, Math.ceil(l * 0.8)));
  save = { ...save, ...old };
  // Older saves did not count these. All gold earned was either spent on gear or is still in the purse.
  if (old.levels && old.earned === undefined) {
    save.earned = save.gold + save.levels.reduce((sum, level, i) => { for (let l = 0; l < level; l++) sum += B.price(l, i); return sum; }, 0);
    if (save.won) save.tenders = save.items = null;   // a finished game never will count its loot, so its card shows a dash
  }
} catch { /* play on without a save */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is off */ } };
const [WEAPON, ARMOUR, VITALITY] = [0, 1, 2];
const maxHealth = () => B.maxHealth(save.levels[VITALITY]);

// ---- Loot: what this run has found. sword and armour count the squares they have left. ----
let loot = {}, breaking = [];                       // breaking: looted gear that is falling to pieces
const CRACK = 0.3, BREAK = 1.3;                     // seconds it stays on while cracking, and the whole animation
const worn = () => [['sword', WEAPON], ['armour', ARMOUR]].map(([id, i]) => loot[id] ? B.LOOT_LEVEL : save.levels[i]);
const seen = () => worn().map((l, i) => breaking.some(b => b.id === ['sword', 'armour'][i] && b.t < CRACK) ? B.LOOT_LEVEL : l);
const lootName = id => B.LOOT.find(l => l.id === id).name;

// ---- Sound: a few short synthesised blips ----
let audio;
function beep(freq, len, type = 'square', vol = 0.05, slide = 1, wait = 0) {
  if (!save.sound || !audio) return;
  const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}
// A rush of noise through a filter that sweeps from one pitch to another. crackle: how many snaps and pops to add.
function noise(len, from, to, vol, crackle = 0, wait = 0) {
  if (!save.sound || !audio) return;
  const t = audio.currentTime + wait, rate = audio.sampleRate, n = Math.floor(rate * len), buffer = audio.createBuffer(1, n, rate), d = buffer.getChannelData(0);
  let low = 0; for (let i = 0; i < n; i++) { low = low * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = low * 5; }
  for (let k = 0; k < crackle; k++) { const at = Math.floor(Math.random() * n), loud = 0.4 + Math.random() * 0.6, long = rate * (0.002 + Math.random() * 0.008); for (let i = 0; i < long && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * loud * (1 - i / long); }
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = buffer; f.type = 'lowpass';
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len * 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.15, len * 0.2)); g.gain.setValueAtTime(vol, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(audio.destination); s.start(t);
}
const roar = () => { noise(1.5, 300, 1400, 0.4); beep(95, 1.3, 'sawtooth', 0.12, 0.45); beep(143, 1.2, 'sawtooth', 0.08, 0.4, 0.05); beep(61, 1.4, 'square', 0.06, 0.6); };
const burn = () => { noise(3.6, 900, 3800, 0.28, 170); beep(70, 1, 'sawtooth', 0.06, 0.5); };
const smash = () => { [2100, 1630, 2740, 1240].forEach((f, i) => beep(f, 0.12, 'triangle', 0.05, 0.6, i * 0.045)); noise(0.35, 5000, 900, 0.2, 14); };
const munch = () => [0, 0.2, 0.42, 0.62].forEach((at, i) => { noise(0.13, 2600 - i * 350, 700, 0.24, 34, 0.32 + at); beep(150 - i * 12, 0.07, 'triangle', 0.09, 0.6, 0.36 + at); });   // four crunchy bites, softer each time
// Rare loot: a quick run up the bells, a held chord, then a few twinkles fading away.
const sparkle = () => {
  const bell = (f, len, vol, wait) => { beep(f, len, 'sine', vol, 1, wait); beep(f * 2.01, len * 0.5, 'sine', vol * 0.4, 1, wait); };
  [784, 1047, 1319, 1568, 2093, 2637].forEach((f, i) => bell(f, 0.5, 0.07, i * 0.055));
  [1047, 1568, 2093].forEach(f => bell(f, 1.3, 0.045, 0.36));
  [3136, 4186, 2637, 3520, 5274, 4186].forEach((f, i) => bell(f, 0.3, 0.035 - i * 0.004, 0.46 + i * 0.13));
};
const tune = (notes, gap, type) => notes.forEach((f, i) => beep(f, gap * 1.8, type, 0.05, 1, i * gap));
const wakeAudio = () => { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); playMusic(); } catch { /* no sound */ } };
for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(type, wakeAudio);   // iPhones only allow sound from some of these

// ---- Music: music.mp3 repeats every MUSIC_LOOP seconds, so jumping back by exactly that much is seamless ----
const MUSIC_LOOP = 105.6, MUSIC_VOLUME = 0.32;
let music;                                          // the volume control, once the track is wanted
function playMusic() {
  if (!audio || music || !save.music) return;
  music = audio.createGain(); music.connect(audio.destination); setMusic();
  fetch('music.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
    .then(data => new Promise((ok, no) => audio.decodeAudioData(data, ok, no)))
    .then(buffer => {
      const track = audio.createBufferSource(); track.buffer = buffer;
      track.loop = true; track.loopStart = 1; track.loopEnd = 1 + MUSIC_LOOP;
      track.connect(music); track.start();
    }).catch(() => { music = null; });              // tries again on the next click
}
const setMusic = () => { if (music) music.gain.setTargetAtTime(save.music ? MUSIC_VOLUME : 0, audio.currentTime, 0.08); };
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume(); });

// ---- The route: 100 blue squares winding upwards, the same for a given seed ----
function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
let stops, road, clear, bounds, seed;
function buildWorld(s) {
  seed = s; stops = [{ x: 0, y: 0 }]; road = new Set(); clear = new Set(); bounds = [];
  const mark = (x, y, r = 1) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) clear.add((x + i) + ',' + (y + j)); };
  for (let n = 1; n <= B.WIN_SQUARE; n++) {
    const from = stops[n - 1], boss = B.isBoss(n);
    const dx = (hash(n, 1, s) < 0.5 ? -1 : 1) * (1 + Math.floor(hash(n, 2, s) * 3)), dy = -(1 + Math.floor(hash(n, 3, s) * 3)) - (boss ? 1 : 0);
    const to = { x: from.x + dx, y: from.y + dy, side: Math.sign(dx), n };
    const [normal, bosses] = [Art.AREAS[Math.floor((n - 1) / 20)].monsters, Art.AREAS[Math.floor((n - 1) / 20)].bosses];
    to.foe = boss ? bosses[n % 20 ? 0 : 1] : normal[hash(n, 4, s) < 0.5 ? 0 : 1];
    to.gap = 0.55 + 0.5 * to.foe.size;
    for (const p of steps(from, to)) { road.add(p.x + ',' + p.y); mark(p.x, p.y); }
    mark(to.x + to.side, to.y, boss ? 2 : 1);
    if (n % 20 === 1) bounds.push(to.y + 1);
    stops.push(to);
  }
  mark(0, 0);
}
function steps(a, b) {                              // walk diagonally first, then straight
  const out = [{ x: a.x, y: a.y }]; let { x, y } = a;
  while (x !== b.x || y !== b.y) { x += Math.sign(b.x - x); y += Math.sign(b.y - y); out.push({ x, y }); }
  return out;
}
const areaAt = y => { let a = 0; for (let i = 1; i < 5; i++) if (y <= bounds[i]) a = i; return a; };

// ---- State ----
let mode = 'menu';                                  // menu, intro, ready, walk, fight, flyover, fallen, won
let clock = 0, timer = 0, square = 1, health = 100, foe = null, turn = 0, path = [], pathAt = 0;
const you = { x: 0, y: 0, face: 1, walk: 0, hit: 0, hurt: 0, fall: 0 };
const cam = { x: 0, y: 0 };
let splats = [], dying = [], clicks = [], shake = 0, finds = [], fly = null, cheer = 0;   // finds: loot floating up. fly: Elvargo passing over. cheer: seconds left of "New best!"
const settle = () => { splats = []; dying = []; clicks = []; finds = []; breaking = []; fly = null; cheer = 0; };

function startRun(resume) {
  if (!resume) { save.runs++; save.run = { seed: Math.floor(Math.random() * 1e9), square: 1, health: maxHealth(), loot: {}, flag: save.best ? save.best + 1 : 0 }; log(`Run ${save.runs} begins. You feel ready.`); }
  save.run.flag ??= save.best >= save.run.square ? save.best + 1 : 0;   // a run saved before there were flags
  buildWorld(save.run.seed);
  square = save.run.square; health = save.run.health; loot = save.run.loot ??= {};   // a run saved before there was loot has none
  Object.assign(you, { x: stops[square - 1].x, y: stops[square - 1].y, face: 1, hit: 0, hurt: 0, fall: 0 });
  settle(); gear();
  readySquare(); cam.x = focus().x; cam.y = focus().y;
  store(); closePanel(); canvas.focus({ preventScroll: true });
}
function readySquare() {
  const s = stops[square], m = B.monster(square);
  foe = { ...m, max: m.health, look: s.foe, x: s.x + s.side * s.gap, y: s.y, face: -s.side, hit: 0, hurt: 0 };
  mode = 'ready'; hud();
  if (square === save.run.flag) log('Your best run ended here.', 'good');
}
function clickSquare() {
  if (mode !== 'ready') return;
  const s = stops[square];
  path = steps(stops[square - 1], s); path[0] = { x: you.x, y: you.y }; pathAt = 0; mode = 'walk';
  clicks.push({ x: s.x, y: s.y, t: 0 }); beep(520, 0.05, 'triangle', 0.08); $('hint').hidden = true;
}
const splat = (o, n) => splats.push({ x: o.x + (Math.random() - 0.5) * 0.3, y: o.y - 0.7 * (o.look ? o.look.size : 1), n, t: 0 });

function blow() {
  if (turn === 0) {
    const n = Math.min(foe.health, B.roll(B.maxHit(worn()[0])));
    foe.health -= n; you.hit = 1; foe.hurt = n ? 1 : 0; splat(foe, n);
    n ? beep(190, 0.09, 'square', 0.05, 0.5) : beep(900, 0.05, 'triangle', 0.04);
    if (foe.health <= 0) return slay();
  } else {
    const n = Math.min(health, B.rollAgainstArmour(foe.maxHit, worn()[1]));
    health -= n; foe.hit = 1; you.hurt = n ? 1 : 0; splat(you, n);
    if (n && foe.boss) shake = 1;
    n ? beep(120, 0.1, 'sawtooth', 0.05, 0.6) : beep(1100, 0.04, 'triangle', 0.03);
    save.run.health = health;
    if (health <= 0) return fallen();
    store();
  }
  turn = 1 - turn; timer = 0.22; hud();
}
function slay() {
  const gold = foe.gold * (loot.ring ? B.RING : 1);
  save.gold += gold; save.earned += gold; save.kills++; save.best = Math.max(save.best, square);
  dying.push({ ...foe, t: 0 }); splats.push({ x: foe.x, y: foe.y - 1.1 * foe.look.size, gold, t: 0 });
  log(`You slay ${foe.look.the}.`, foe.boss ? 'good' : '', `+${gold.toLocaleString()} gold`);
  if (square === B.WIN_SQUARE) {
    save.won = true; save.wore = worn(); save.run = null; store(); foe = null; mode = 'won'; timer = 1.8; hud();
    return tune([392, 523, 659, 784, 1047, 1319], 0.14, 'triangle');
  }
  foe.boss ? tune([523, 659, 784, 1047], 0.09, 'triangle') : tune([880, 1320], 0.05, 'triangle');
  takeLoot();
  if (square === save.run.flag) { cheer = CHEER; log('New best! Keep going!', 'good'); tune([784, 988, 1175, 1568], 0.08, 'triangle'); }
  square++; Object.assign(save.run, { square, health }); store();
  if (square % 20 === 1) log(`You enter: ${Art.AREAS[(square - 1) / 20].name}`, 'good');
  readySquare();
}
const CHEER = 1.8;
function takeLoot() {
  const found = B.rollLoot(loot), spent = ['sword', 'armour'].filter(id => loot[id] && --loot[id] === 0);
  save.items += found.length; if (found.some(l => l.id === 'chicken')) save.tenders++;
  found.forEach(({ id, name }, i) => {
    const heal = id === 'chicken' ? Math.min(maxHealth() - health, Math.round(maxHealth() * B.CHICKEN)) : undefined;
    if (id === 'chicken') { health += heal; munch(); }
    else loot[id] = id === 'ring' ? true : B.LOOT_SQUARES;
    finds.push({ id, heal, t: -i * 0.35, side: found.length > 1 ? i - (found.length - 1) / 2 : 0 });
    log(`You looted ${name}!`, '', '', name);
  });
  if (found.some(l => l.id !== 'chicken')) sparkle(); else if (found.length) tune([660, 880, 1109, 1319, 1760], 0.07, 'triangle');
  for (const id of spent) { breaking.push({ id, t: 0 }); log(`Your ${lootName(id)} broke!`, '', '', lootName(id)); }
  if (spent.length) smash();
  if (found.length || spent.length) gear(spent);
}

// ---- Elvargo flies over: a roar, his shadow, then a carpet of fire. The run is over from the first moment, so reloading is no escape. ----
const PASS = 1.1, CROSS = 1.9, BURNT = 3.2;         // when the shadow comes, how long it takes to cross, and how long the fire burns before the panel
function flyover() {
  mode = 'flyover'; fly = { t: 0, y: you.y, x: you.x, hit: 0 }; save.run = null; store(); roar(); hud();
}
const flyWide = () => W / tile / 2 + 4;             // from the player to a spot well off screen
const shadowAt = t => (t - PASS) / CROSS * 2 - 1;   // -1 to 1 across the screen
const flameAge = x => fly.t - (PASS + CROSS * 0.5) - (calm.matches ? 0 : (x - fly.x) / flyWide() * CROSS / 2) - 0.25;   // the fire runs along just behind him
function updateFlyover() {
  if (fly.t < 1 || (fly.t > PASS && fly.t < PASS + CROSS)) shake = Math.max(shake, 0.7);
  if (!fly.lit && fly.t > PASS + CROSS * 0.2) { fly.lit = true; burn(); }
  if (!fly.hit && flameAge(you.x) > 0.1) {
    fly.hit = fly.t; splat(you, health); health = 0; you.hurt = 1;
    dying.push({ ...foe, t: 0 }); foe = null; log(`Elvargo burns you to a crisp at square ${square}.`, 'bad'); tune([330, 262, 196, 131], 0.16, 'sawtooth'); hud();
  }
  if (fly.hit) { you.fall = Math.max(0, Math.min(1, (fly.t - fly.hit - 1.5) * 2.5)); if (fly.t - fly.hit > BURNT) burnt(); }
}
function fallen() {
  log(`${foe.look.the[0].toUpperCase() + foe.look.the.slice(1)} strikes you down at square ${square}.`, 'bad');
  save.run = null; store(); mode = 'fallen'; timer = 1.3; tune([330, 262, 196, 131], 0.16, 'sawtooth'); hud();
}

// ---- Intro: plays between the title screen and the welcome, before the very first run of a new save ----
const LINES = [
  ['Nick', 'Hey boss, could I get some time off?'],
  ['Boss', 'Time off? What for?'],
  ['Nick', 'I need to go save the world in Nickenor.'],
  ['Boss', 'Are you serious?'],
  ['Nick', 'Yes. I need two weeks.'],
  ['Boss', 'But we have the big meeting on Monday.'],
  ['Nick', 'There is a dragon, boss.'],
  ['Boss', 'If you must.', 'sigh']];                // the boss thinks this one over first
const NICK_STOP = -0.45, NICK_OUT = -4;
let intro = null;                                   // line -1: Nick walks in. After the last line he walks out.
function startIntro() {
  closePanel(); mode = 'intro'; intro = { line: -1, wait: 0, t: 0, x: NICK_OUT, out: 0 };
  $('app').classList.add('scene'); $('talk').hidden = false; say(); hud();
}
function say() {
  const [who, text] = LINES[intro.line] || ['', ''];
  $('speaker').textContent = who; $('line').textContent = text; $('next').hidden = !text; intro.t = 0;
  canvas.focus({ preventScroll: true });             // so Enter moves the talk along, and holding it down does not
  if (text) beep(who === 'Boss' ? 150 : 300, 0.09, 'triangle', 0.08, 0.8);
}
function nextLine() {
  if (mode !== 'intro' || $('next').hidden) return;
  intro.line++;
  if (LINES[intro.line]?.[2]) { $('speaker').textContent = 'Boss'; $('line').textContent = '...'; $('next').hidden = true; intro.wait = 1.1; }
  else say();
}
function endIntro() {
  if (mode !== 'intro') return;
  intro = null; $('talk').hidden = true; $('app').classList.remove('scene'); welcome();
}
function updateIntro(dt) {
  intro.t += dt;
  if (intro.wait > 0) { if ((intro.wait -= dt) <= 0) say(); }
  else if (intro.line < 0) { intro.x = Math.min(NICK_STOP, intro.x + dt * 2.3); you.walk += dt * 12; if (intro.x === NICK_STOP) { intro.line = 0; say(); } }
  else if (intro.line >= LINES.length) { intro.x -= dt * 2.3; you.walk += dt * 12; if ((intro.out += dt / 1.3) >= 1) endIntro(); }
}
function renderIntro() {
  const s = Math.min(W / 4.7, H / 3.9), ox = Math.round(W / 2 - 0.4 * s), oy = Math.round(Math.min(H * 0.8, H / 2 + 1.6 * s));
  const speaker = !intro.wait && LINES[intro.line]?.[0], arm = Math.min(0.2, intro.t * 0.8), walking = intro.line < 0 || intro.line >= LINES.length;
  ctx.setTransform(s, 0, 0, s, ox, oy);
  Art.office({ x0: -ox / s, x1: (W - ox) / s, y0: -oy / s, y1: (H - oy) / s, t: calm.matches ? 0 : clock, walk: you.walk, walking,
    nickX: intro.x, nickFace: intro.line >= LINES.length ? -1 : 1, nickArm: speaker === 'Nick' ? arm : 0, bossArm: speaker === 'Boss' ? arm : 0 });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  nameTag('Nick', Math.round(ox + intro.x * s), Math.round(oy - 1.5 * s)); nameTag('Boss', Math.round(ox + 1.5 * s), Math.round(oy - 1.5 * s));
  const dark = intro.line < 0 ? 1 - intro.t / 0.5 : intro.out;
  if (dark > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dark)})`; ctx.fillRect(0, 0, W, H); }
}

function update(dt) {
  clock += dt; if (fly) fly.t += dt;
  if (mode === 'intro') return updateIntro(dt);
  if (mode !== 'menu') save.seconds += dt;
  for (const o of [you, foe]) if (o) { o.hit = Math.max(0, o.hit - dt * 4.5); o.hurt = Math.max(0, o.hurt - dt * 5); }
  shake = Math.max(0, shake - dt * 5); cheer = Math.max(0, cheer - dt);
  for (const list of [splats, dying, clicks, finds, breaking]) { for (const s of list) s.t += dt; }
  splats = splats.filter(s => s.t < 0.9); dying = dying.filter(s => s.t < 0.5); clicks = clicks.filter(s => s.t < 0.35); finds = finds.filter(s => s.t < 1.8); breaking = breaking.filter(s => s.t < BREAK);
  if (mode === 'walk') {
    pathAt += dt * 8.5; you.walk += dt * 17;
    const i = Math.min(Math.floor(pathAt), path.length - 1), a = path[i], b = path[Math.min(i + 1, path.length - 1)], f = Math.min(1, pathAt - i);
    you.x = a.x + (b.x - a.x) * f; you.y = a.y + (b.y - a.y) * f;
    if (b.x !== a.x) you.face = Math.sign(b.x - a.x);
    if (i === path.length - 1) { you.x = a.x; you.y = a.y; you.face = stops[square].side; if (B.fliesOver(square)) flyover(); else { mode = 'fight'; turn = 0; timer = 0.1; hud(); } }
  } else if (mode === 'fight') { if ((timer -= dt) <= 0) blow(); }
  else if (mode === 'flyover') updateFlyover();
  else if (mode === 'fallen') { you.fall = Math.min(1, you.fall + dt * 2.5); if ((timer -= dt) <= 0) shop(square); }
  else if (mode === 'won') { if ((timer -= dt) <= 0) victory(); }
  const f = focus(), k = 1 - Math.exp(-dt * 5);
  cam.x += (f.x - cam.x) * k; cam.y += (f.y - cam.y) * k;
}
const focus = () => { const s = stops[square]; return { x: (you.x + s.x + s.side * 0.7) / 2, y: (you.y + s.y) / 2 - (B.isBoss(square) ? 0.95 : 0.35) }; };

// ---- Drawing the world ----
let tile = 32, W = 0, H = 0, pixel = 1;
function resize() {
  const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
  const css = Math.max(38, Math.min(r.width / 8.4, r.height / 7, 92));
  pixel = css / Math.min(css, 40); tile = css / pixel;       // draw small and scale up, for chunky pixels
  trimLog();
  canvas.width = W = Math.ceil(r.width / pixel); canvas.height = H = Math.ceil(r.height / pixel);
}
new ResizeObserver(resize).observe(canvas);

const vertex = (x, y) => (hash(x, y, 7) - 0.5) * 0.22 + (hash(x >> 2, y >> 2, 9) - 0.5) * 0.12;
function ground(x, y) {
  const area = Art.AREAS[areaAt(y + Math.floor(hash(x, y, 5) * 4) - 2)], onRoad = road.has(x + ',' + y);
  if (area.lava && !clear.has(x + ',' + y) && hash(x >> 1, y >> 1, 11) < 0.24) {
    const g = Math.sin(clock * 1.6 + hash(x, y) * 6) * 0.1;
    Art.poly(Art.shade('#e8561c', g), x - 0.52, y - 0.52, x + 0.52, y - 0.52, x + 0.52, y + 0.52, x - 0.52, y + 0.52);
    Art.poly(Art.shade('#ffb02e', g), x - 0.3, y - 0.1, x + 0.1, y - 0.3, x + 0.35, y + 0.1, x, y + 0.3); return;
  }
  const col = onRoad ? area.road : area.ground, a = vertex(x, y), b = vertex(x + 1, y), c = vertex(x + 1, y + 1), d = vertex(x, y + 1), e = 0.52;
  Art.poly(Art.shade(col, (a + b + d) / 2.2), x - e, y - e, x + e, y - e, x + e, y + e, x - e, y + e);
  if (hash(x, y, 3) < 0.5) Art.poly(Art.shade(col, (b + c + d) / 2.2), x + e, y - e, x + e, y + e, x - e, y + e);
  else Art.poly(Art.shade(col, (a + c + d) / 2.2), x - e, y - e, x + e, y + e, x - e, y + e);
  if (area.stone) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x - 0.5, y + 0.45, 1, 0.06); ctx.fillRect(x + (y & 1 ? -0.03 : 0.45), y - 0.5, 0.06, 1); }
  else if (!onRoad && hash(x, y, 21) < 0.3) { const g = Art.shade(col, 0.2), u = hash(x, y, 22) - 0.5; Art.poly(g, x + u - 0.08, y + 0.1, x + u - 0.02, y + 0.1, x + u - 0.1, y - 0.1); Art.poly(g, x + u, y + 0.1, x + u + 0.06, y + 0.1, x + u + 0.08, y - 0.12); }
}
function blueSquare(s) {
  const pulse = calm.matches ? 0.5 : Math.sin(clock * 5) * 0.5 + 0.5, e = 0.47;
  ctx.fillStyle = `rgba(31,107,255,${0.62 + pulse * 0.25})`; ctx.fillRect(s.x - e, s.y - e, e * 2, e * 2);
  ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 0.075; ctx.strokeRect(s.x - e, s.y - e, e * 2, e * 2);
}
function sprite(o, draw) {
  ctx.save(); ctx.translate(o.x, o.y + 0.22);
  if (o.fade !== undefined) { ctx.globalAlpha = 1 - o.fade; ctx.translate(0, o.fade * 0.2); ctx.scale(1 + o.fade * 0.15, 1 - o.fade * 0.6); }
  if (o.fall) { ctx.rotate(-o.face * o.fall * 1.45); }
  const flinch = calm.matches ? 0 : Math.sin(o.hurt * Math.PI) * 0.09;
  ctx.translate(-o.face * flinch, 0); ctx.scale(o.face * (o.look ? o.look.size : 1), o.look ? o.look.size : 1);
  draw({ t: calm.matches ? 0 : clock + o.x, walk: you.walk, moving: o === you && mode === 'walk', hit: o.hit }); ctx.restore();
}
function carpet(things, x0, x1) {                   // the fire burns down to scorched ground while the panel is up
  const ground = [];
  for (let i = Math.floor(x0 / 0.5); i <= Math.ceil(x1 / 0.5); i++) for (let r = -3; r <= 3; r++) {
    const x = i * 0.5 + (r & 1) * 0.25, y = fly.y + 0.24 + r * 0.42, h = hash(i, r, 31), age = flameAge(x) - h * 0.2; if (age <= 0) continue;
    const near = r > 0 && Math.abs(x - fly.x) < 0.8 ? 0.45 : 1;        // low flames in front of Vascuas, so he can be seen burning
    const s = near * Math.min(1, age * 5) * (0.7 + h * 0.5) * (Math.abs(r) === 3 ? 0.6 : 1) * Math.max(h < 0.3 ? 0.35 : 0, 1 - Math.max(0, age - 1.8) * 0.5);
    ground.push([x, y, Math.min(1, age * 3)]); if (s > 0.02) things.push([y, () => Art.inferno(x, y, s, calm.matches ? 0 : clock)]);
  }
  things.push([-1e9, () => ground.forEach(g => Art.scorch(...g))]);
}
function nameTag(text, x, y, col = '#ffd23c') {     // gold with a hard black shadow
  ctx.font = `${Math.round(tile * 0.52)}px Jersey, Verdana`;
  ctx.fillStyle = '#000'; for (const [i, j] of [[1, 1], [-1, 0], [0, -1], [1, 0], [0, 1]]) ctx.fillText(text, x + i, y + j);
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}
function renderTitle() {
  const el = $('night'), w = el.clientWidth, h = el.clientHeight, dot = Math.max(2, Math.round(Math.min(w, h) / 190)), cw = Math.ceil(w / dot), ch = Math.ceil(h / dot);
  if (!w || !h) return;
  if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
  Art.use(el.getContext('2d')); Art.night(cw, ch, calm.matches ? 0 : clock);
}
function render() {
  if (!$('overlay').hidden && $('overlay').className === 'splash') return renderTitle();
  if (!stops || !W) return;
  Art.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (mode === 'intro') return renderIntro();
  const jolt = calm.matches ? 0 : Math.sin(clock * 90) * shake * 0.07, ox = Math.round(W / 2 - (cam.x + jolt) * tile), oy = Math.round(H / 2 - cam.y * tile);
  ctx.setTransform(tile, 0, 0, tile, ox, oy);
  const x0 = Math.floor(-ox / tile) - 1, x1 = Math.ceil((W - ox) / tile) + 1, y0 = Math.floor(-oy / tile) - 1, y1 = Math.ceil((H - oy) / tile) + 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ground(x, y);
  if (mode === 'ready' || mode === 'walk') blueSquare(stops[square]);
  const things = [];
  for (let y = y0; y <= y1 + 2; y++) for (let x = x0; x <= x1; x++) {
    if (clear.has(x + ',' + y) || hash(x, y, 13) > 0.3) continue;
    const area = areaAt(y); if (Art.AREAS[area].lava && hash(x >> 1, y >> 1, 11) < 0.24) continue;
    things.push([y, () => { ctx.save(); ctx.translate(x + (hash(x, y, 14) - 0.5) * 0.4, y + 0.3); const s = 0.9 + hash(x, y, 15) * 0.35; ctx.scale(s, s); Art.DECOR[area](hash(x, y, 16), calm.matches ? 0 : clock + x); ctx.restore(); }]);
  }
  for (const d of dying) things.push([d.y, () => sprite({ ...d, fade: Math.min(1, d.t / 0.5), hurt: 0 }, d.look.draw)]);
  if (foe) things.push([foe.y, () => sprite(foe, foe.look.draw)]);
  const flag = stops[save.run?.flag];               // where the best run ended, at the back corner of its square
  if (flag) things.push([flag.y - 0.45, () => { ctx.save(); ctx.translate(flag.x - flag.side * 0.5, flag.y - 0.42); ctx.scale(-flag.side, 1); Art.flag(calm.matches ? 0 : clock); ctx.restore(); }]);
  things.push([you.y + 0.01, () => sprite(you, a => fly && fly.hit && fly.t - fly.hit > 0.35 ? Art.charred(a) : Art.hero(...seen(), a))]);
  if (fly) carpet(things, x0, x1);
  things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  ctx.globalAlpha = 1;
  for (const k of clicks) { const r = 0.28 * (1 - k.t / 0.35) + 0.06; ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.moveTo(k.x - r, k.y - r); ctx.lineTo(k.x + r, k.y + r); ctx.moveTo(k.x + r, k.y - r); ctx.lineTo(k.x - r, k.y + r); ctx.stroke(); }
  const at = (x, y, s, draw) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); draw(); ctx.restore(); };
  for (const b of breaking) if (b.t >= CRACK) at(you.x + you.face * (b.id === 'sword' ? 0.1 : 0), you.y - (b.id === 'sword' ? 0.85 : 0.5), 1, () => Art.shatter(b.id, (b.t - CRACK) / (BREAK - CRACK)));
    else if (Math.sin(b.t * 60) > 0 && !calm.matches) at(you.x, you.y - 0.6, 1, () => { ctx.globalAlpha = 0.5; Art.blob('#ffffff', 0, 0, 0.45, 0.6, 9); });
  for (const f of finds) if (f.t > 0) at(you.x + f.side * 1.1, you.y - 2 - (f.heal === undefined ? 0 : 0.55) - (calm.matches ? 0.3 : Math.min(0.5, f.t)), Math.min(1, f.t * 6) * 0.95, () => { ctx.globalAlpha = Math.min(1, (1.8 - f.t) * 3); Art.LOOT[f.id](); });
  if (fly && fly.t > PASS && fly.t < PASS + CROSS) {
    const q = shadowAt(fly.t), s = Math.min(1.25, W / tile / 7);
    at(fly.x + (calm.matches ? 0 : q * flyWide()), fly.y - 0.3, s, () => Art.dragonShadow(calm.matches ? 0 : Math.sin(clock * 7), 0.62 * (calm.matches ? Math.sin((q + 1) * Math.PI / 2) : 1)));
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = Art.AREAS[areaAt(Math.round(cam.y))].tint; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  nameTag('Vascuas', Math.round(ox + you.x * tile), Math.round(oy + (you.y - 1.5) * tile));
  for (const f of finds) if (f.t > 0 && f.heal !== undefined) {
    ctx.globalAlpha = Math.min(1, (1.8 - f.t) * 3);
    nameTag('+' + f.heal, Math.round(ox + (you.x + f.side * 1.1) * tile), Math.round(oy + (you.y - 1.65 - (calm.matches ? 0.3 : Math.min(0.5, f.t))) * tile), '#5cf04a');
  }
  if (cheer) { ctx.globalAlpha = Math.min(1, cheer * 3); nameTag('New best!', Math.round(ox + you.x * tile), Math.round(oy + (you.y - (finds.length ? 3.1 : 2.1) - (calm.matches ? 0.3 : Math.min(0.5, CHEER - cheer))) * tile)); }
  ctx.globalAlpha = 1;
  for (const s of splats) {
    const x = Math.round(ox + s.x * tile), rise = calm.matches ? 0 : s.t * (s.gold ? 0.9 : 0.35), y = Math.round(oy + (s.y - rise) * tile);
    ctx.globalAlpha = Math.min(1, (0.9 - s.t) * 4);
    if (s.gold) { ctx.font = `${Math.round(tile * 0.55)}px Jersey, Verdana`; ctx.fillStyle = '#000'; ctx.fillText('+' + s.gold, x + 1, y + 1); ctx.fillStyle = '#ffd23c'; ctx.fillText('+' + s.gold, x, y); continue; }
    const r = tile * 0.3; ctx.fillStyle = s.n ? '#b3201b' : '#2a55b8'; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const q = i % 2 ? r * 0.76 : r * 1.15, a = i / 16 * Math.PI * 2; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.fill(); ctx.font = `${Math.round(tile * 0.48)}px Jersey, Verdana`; ctx.fillStyle = '#fff'; ctx.fillText(s.n, x, y + 1);
  }
  ctx.globalAlpha = 1;
}

// ---- Bars, log and gear ----
const texts = new Map();
const put = (id, v) => { if (texts.get(id) !== v) { texts.set(id, v); $(id).textContent = v; } };
function hud() {
  const max = maxHealth(), playing = mode !== 'menu';
  put('hp', `${health} / ${max}`); $('hpbar').firstElementChild.style.transform = `scaleX(${health / max})`;
  put('gold', save.gold.toLocaleString()); put('square', `Square ${square}`); put('area', Art.AREAS[Math.floor((square - 1) / 20)].name);
  $('foe').hidden = !playing || !foe;
  if (foe) { put('foename', foe.look.name); put('foehp', `${foe.health} / ${foe.max}`); $('foebar').firstElementChild.style.transform = `scaleX(${foe.health / foe.max})`; $('foe').className = foe.boss ? 'boss' : ''; }
  const done = mode === 'won' || (save.won && !save.run) ? 100 : square - 1;
  [...$('track').children].forEach((el, i) => {
    el.style.setProperty('--f', Math.max(0, Math.min(1, (done - i * 10) / 10))); el.className = done >= i * 10 + 10 ? 'slain' : '';
    const b = (save.best - i * 10) / 10; el.style.setProperty('--best', b > 0 && b < 1 ? b : -1);
  });
}
function log(text, kind = '', gold = '', item = '') {
  const box = $('log'), p = document.createElement('p'); p.textContent = text; p.className = kind; box.append(p);
  if (item) { const [before, after] = text.split(item), name = document.createElement('span'); name.className = 'item'; name.textContent = item; p.replaceChildren(before, name, after); }
  if (gold) { const g = document.createElement('span'); g.textContent = gold; p.append(' ', g); }
  trimLog();
}
function trimLog() {                                // drop the oldest messages that no longer fit, never half of one
  const box = $('log'), room = box.clientHeight - 8, used = () => [...box.children].reduce((h, p) => h + p.offsetHeight, 0);
  while (box.children.length > 5 || (box.children.length > 1 && used() > room)) box.firstChild.remove();
}
function icon(el, kind, level = 0) {
  const g = el.getContext('2d'), s = el.width; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s); g.translate(s / 2, s / 2); g.scale(s, s); Art.use(g);
  if (kind === 'heart') Art.heart();
  if (kind === 'coin') { Art.blob('#b8871c', 0.03, 0.04, 0.4, 0.4, 10); Art.blob('#ffd23c', -0.02, -0.02, 0.36, 0.36, 10); Art.poly('#b8871c', -0.02, -0.2, 0.12, -0.02, -0.02, 0.16, -0.16, -0.02); }
  if (Art.LOOT[kind]) Art.LOOT[kind]();
  if (kind === 'weapon') Art.sword(Art.WEAPONS[level][1], -0.27, 0.27, Math.PI / 4, 0.68, 0.17, level >= 7, level === Art.ELDER ? Art.GILT : null);
  if (kind === 'chest') Art.chest(level);
}
function gear(broke = []) {
  const levels = [...worn(), save.levels[VITALITY]], kinds = [loot.sword ? 'sword' : 'weapon', loot.armour ? 'armour' : 'chest', 'heart'];
  $('gear').innerHTML = levels.map((l, i) => `<div role="img" class="${broke.includes(['sword', 'armour'][i]) ? 'broke' : ''}" aria-label="${l === B.LOOT_LEVEL && i < 2 ? UPGRADES[i].name(l) : `${UPGRADES[i].label} level ${l}`}"><canvas width="32" height="32"></canvas>${l}</div>`).join('')
    + (loot.ring ? '<div id="ring" role="img" aria-label="Ring of Wealth: double gold"><canvas width="32" height="32"></canvas></div>' : '');
  [...$('gear').querySelectorAll('canvas')].forEach((el, i) => icon(el, [...kinds, 'ring'][i], levels[i]));
}

// ---- Panels: title, upgrades, victory ----
const pct = l => Math.round(B.block(l) * 100) + '%';
const UPGRADES = [
  { label: 'Weapon', icon: 'weapon', name: l => Art.WEAPONS[l][0], now: l => `Hits up to ${B.maxHit(l)}`, next: l => B.maxHit(l) },
  { label: 'Armor', icon: 'chest', name: l => Art.ARMOUR[l][0], now: l => `Blocks ${pct(l)}`, next: pct },
  { label: 'Vitality', icon: 'heart', name: () => 'Vitality', now: l => `${B.maxHealth(l)} health`, next: l => B.maxHealth(l) }];

function openPanel(html, focusOn) {
  mode = 'menu'; $('hint').hidden = true; $('panel').innerHTML = html; $('overlay').hidden = false; $('overlay').className = '';
  $('panel').querySelectorAll('canvas[data-icon]').forEach(el => icon(el, el.dataset.icon, +el.dataset.level || 0));
  (focusOn && $('panel').querySelector(focusOn + ':not(:disabled)') || $('panel')).focus({ preventScroll: true }); gear(); hud();
}
const closePanel = () => { $('overlay').hidden = true; if (save.runs === 1 && square === 1) $('hint').hidden = false; };
const purse = () => `<div class="purse"><canvas class="icon" data-icon="coin" width="24" height="24"></canvas>${save.gold.toLocaleString()}</div>`;

function title() {
  openPanel(`<h1><canvas id="logo" role="img" aria-label="Project Vascuas" width="${Art.LOGO.w}" height="${Art.LOGO.h}"></canvas></h1>
    <button class="do go" data-do="start">Continue</button>`);
  $('overlay').className = 'splash'; Art.use($('logo').getContext('2d')); Art.logo();
}
function welcome() {
  openPanel(`<h1>Welcome to Project Vascuas!</h1>
    <p>Your time off is approved, but two weeks of PTO won't last forever. Slay the dragon Elvargo and save Nickenor before it runs out!</p>
    <p>You are Vascuas, the hero of this virtual world. Click the blue squares to hunt down monsters, then spend their gold on stronger weapons and armor.</p>
    <p>Your wounds won't heal during a run. If you fall, you keep your gold and gear and can set out again.</p>
    <p>The world is depending on you!</p>
    <button class="do go" data-do="begin">Begin your adventure</button>`);
}
function burnt() {
  const at = square; loot = {};
  openPanel(`<h1>Oh No! Elvargo burnt you! You are Dead!</h1><p>You keep all your gold and gear.</p>
    <button class="do go" data-do="burnt">Restart</button>`);
  burnt.at = at;
}
function shop(fellAt, focusOn) {
  loot = {};                                        // the run is over, and what it found goes with it
  if (fellAt) shop.head = `You fell at square ${fellAt}`;
  openPanel(`${purse()}<h1>${shop.head || 'Ready your gear'}</h1><p>Best so far: ${save.best} ${save.best === 1 ? 'square' : 'squares'} cleared.</p>
    <ul>${UPGRADES.map((u, i) => {
      const l = save.levels[i], max = B.MAX_LEVELS[i], top = l >= max, cost = B.price(l, i), short = cost - save.gold;
      return `<li><canvas width="32" height="32" data-icon="${u.icon}" data-level="${top ? l : l + 1}"></canvas>
        <div><b>${top ? u.name(l) : u.name(l + 1)}</b><span>${u.now(l)}${top ? '' : ` → ${u.next(l + 1)}`}</span>
        <div class="lv" role="img" aria-label="Level ${l} of ${max}">${Array.from({ length: max }, (_, n) => `<i class="${n < l ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="do" data-do="buy" data-i="${i}" ${top || short > 0 ? 'disabled' : ''} aria-label="${top ? u.label + ' is at its highest level' : `Buy ${u.label} level ${l + 1} for ${cost} gold`}">${top ? 'Best' : cost.toLocaleString()}<small>${top ? `level ${max}` : short > 0 ? 'gold' : 'buy'}</small></button></li>`;
    }).join('')}</ul>
    <button class="do go" data-do="start">Start run ${save.runs + 1}</button>
    <button class="quiet" data-do="reset">Clear all progress and start from 0</button>`, focusOn);
}
const wore = () => save.wore || save.levels;       // the gear that won, for the card. Older wins only know what was bought.
function victory() {
  loot = {};
  openPanel(`<h1>Elvargo is slain!</h1><p>You clicked the blue squares really well! The land of Nickenor is safe!</p>
    <img id="card" width="${CARD * CARD_SCALE}" height="${CARD_TALL * CARD_SCALE}" alt="Victory card: ${cardStats().map(s => s.join(' ')).join(', ')}, ${UPGRADES[0].name(wore()[0])}, ${UPGRADES[1].name(wore()[1])}">
    <div class="pair"><button class="do" data-do="copy" disabled>Copy</button><button class="do" data-do="save" disabled>Save</button></div>
    <p id="cardnote" role="status"></p>
    <button class="quiet" data-do="again">Play again from the start</button>`);
  makeCard();
}

// ---- The victory card: a picture of the win to copy or save. It is drawn before the buttons work, because
// iPhones only allow copying and sharing straight after a tap, with no wait in between. ----
const CARD = 270, CARD_TALL = 306, CARD_SCALE = 4;                   // drawn small and scaled up, like the game; the words are drawn at full size
const ADDRESS = 'ProjectVascuas.com';               // shown at the bottom of the card
let card = null, claudeSave = null;                 // claudeSave: how a copy of the game published on claude.ai saves files
function playTime() {
  const s = Math.floor(save.seconds), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = n => String(n).padStart(2, '0');
  return h ? `${h}h ${two(m)}m` : `${m}m ${two(s % 60)}s`;
}
function cardStats() {                              // two rows of three
  const n = v => v === null ? '-' : v.toLocaleString();
  return [[playTime(), 'time played'], [n(save.runs), save.runs === 1 ? 'run' : 'runs'], [n(save.kills), 'monsters slain'],
    [n(save.tenders), 'chicken tenders eaten'], [n(save.earned), 'total gold earned'], [n(save.items), 'items picked up']];
}
async function makeCard() {
  card = null;
  window.claude?.use?.('downloads').then(d => { claudeSave = d; }).catch(() => {});
  try { await document.fonts.load('40px Jersey'); } catch { /* the fallback font will do */ }
  const small = document.createElement('canvas'), big = document.createElement('canvas');
  small.width = CARD; small.height = CARD_TALL; big.width = CARD * CARD_SCALE; big.height = CARD_TALL * CARD_SCALE;
  Art.use(small.getContext('2d')); Art.triumph(CARD, CARD_TALL, wore()[0], wore()[1]);
  const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(CARD_SCALE, CARD_SCALE); g.drawImage(small, 0, 0);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const write = (text, x, y, size, col) => { g.font = `${size}px Jersey, Verdana`; g.fillStyle = '#000'; g.fillText(text, x + 1, y + 1); g.fillStyle = col; g.fillText(text, x, y); };
  write('Elvargo is slain!', CARD / 2, 90, 20, '#fff6d2');
  write(`${UPGRADES[0].name(wore()[0])}  +  ${UPGRADES[1].name(wore()[1])}`, CARD / 2, 211, 13, '#fff6d2');
  cardStats().forEach(([value, label], i) => { const x = CARD * (i % 3 * 2 + 1) / 6, y = i < 3 ? 0 : 35; write(value, x, 235 + y, 23, '#ffd23c'); write(label, x, 246 + y, 10, '#f3e6c4'); });
  write(ADDRESS, CARD / 2, 300, 15, '#9fd0ff');
  const blob = await new Promise(done => big.toBlob(done, 'image/png')), img = $('card');
  if (!blob || !img) return;                         // the player has already moved on
  card = new File([blob], 'project-vascuas-victory.png', { type: 'image/png' });
  img.onload = () => URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob);
  $('panel').querySelectorAll('.pair button').forEach(b => { b.disabled = false; });
}
const cardNote = text => { if ($('cardnote')) $('cardnote').textContent = text; };
async function copyCard() {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': card })]); cardNote('Copied! Paste it anywhere.'); }
  catch { cardNote('Copying is blocked here. Press and hold the card, or right-click it, to copy it.'); }
}
async function saveCard() {
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  try {
    if (claudeSave) { await claudeSave.save({ filename: card.name, data: card }); return cardNote('Saved!'); }
    // On an iPhone or iPad a download lands in Files. The share sheet has "Save Image", which puts it in Photos.
    if (apple && navigator.canShare?.({ files: [card] })) { cardNote('Choose "Save Image" to add it to your photos.'); await navigator.share({ files: [card] }); return cardNote(''); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(card); a.download = card.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); cardNote('Saved to your downloads.');
  } catch (e) { cardNote(e?.name === 'AbortError' ? '' : 'Not saved. You can also press and hold the card, or right-click it, to save it.'); }
}
// The menu pauses the run. Restarting ends it the way dying does: gold and gear are kept.
let held = null;                                    // what the game was doing when the menu opened
function openMenu() {
  if (!['ready', 'walk', 'fight'].includes(mode)) return;
  const was = mode;
  openPanel(`<h1>Menu</h1><p>Restarting ends this run at square ${square}. You keep all your gold and gear.</p>
    <button class="do go" data-do="resume">Keep playing</button>
    <button class="do wide" data-do="restart">Restart run</button>
    <button class="quiet" data-do="reset">Clear all progress and start from 0</button>`, '[data-do=resume]');
  held = was;
}
function resume() { mode = held; held = null; closePanel(); if (mode !== 'ready') $('hint').hidden = true; hud(); canvas.focus({ preventScroll: true }); }
function restart() {
  held = null; save.run = null; store(); log(`You end the run at square ${square}.`);
  health = maxHealth(); shop.head = `Run ended at square ${square}`; shop();
}
function wipe() { held = null; save = { ...fresh(), sound: save.sound, music: save.music }; shop.head = ''; store(); $('log').textContent = ''; reset(); title(); }
function reset() { buildWorld(20); square = 1; health = maxHealth(); foe = null; Object.assign(you, { x: 0, y: 0, face: 1, hit: 0, hurt: 0, fall: 0 }); loot = {}; settle(); cam.x = 0; cam.y = -1; }

$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const act = b.dataset.do;
  if (act === 'start') save.runs ? startRun() : startIntro();
  if (act === 'resume') resume();
  if (act === 'restart') restart();
  if (act === 'burnt') shop(burnt.at);
  if (act === 'begin') startRun();
  if (act === 'again') wipe();
  if (act === 'copy') copyCard();
  if (act === 'save') saveCard();
  if (act === 'buy') {
    const i = +b.dataset.i, cost = B.price(save.levels[i], i);
    if (save.levels[i] >= B.MAX_LEVELS[i] || cost > save.gold) return;
    save.gold -= cost; save.levels[i]++; health = maxHealth(); store(); tune([660, 990], 0.06, 'triangle'); shop(0, `[data-i="${i}"]`);
  }
  if (act === 'reset') { if (!b.dataset.sure) { b.dataset.sure = performance.now(); b.textContent = 'Press again to erase all gold and gear'; } else if (performance.now() - b.dataset.sure > 500) wipe(); }   // a double tap is not a yes
});

// ---- Input ----
$('next').addEventListener('click', nextLine);
$('skip').addEventListener('click', endIntro);
canvas.addEventListener('click', nextLine);
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'ready' || e.button > 0) return;
  const r = canvas.getBoundingClientRect(), s = stops[square];
  const x = (e.clientX - r.left) / pixel, y = (e.clientY - r.top) / pixel;
  const sx = W / 2 + (s.x - cam.x) * tile, sy = H / 2 + (s.y - cam.y) * tile;
  if (Math.max(Math.abs(x - sx), Math.abs(y - sy)) <= tile * 0.72) clickSquare();
});
canvas.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); mode === 'intro' ? nextLine() : clickSquare(); } });
$('sound').innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path class="on" d="M16 8h2v8h-2zM20 5h2v14h-2z"/><path class="off" d="M15 8l1.500-1.500 6 9L21 17z M21 6.500L22.500 8l-6 9L15 15.500z"/></svg>';
$('music').innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 4h12v13h-5v-4h2V8h-6v12H4v-5h4z"/><path class="off" d="M3 4.500L4.500 3 21 19.500 19.500 21z" stroke="#4a4034" stroke-width="1.500"/></svg>';
$('menu').innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4h18v4H3zM3 10h18v4H3zM3 16h18v4H3z"/></svg>';
$('menu').addEventListener('click', openMenu);
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.repeat) held ? resume() : openMenu(); });
const showSound = () => { for (const k of ['sound', 'music']) $(k).setAttribute('aria-pressed', save[k]); };
$('sound').addEventListener('click', () => { save.sound = !save.sound; showSound(); store(); beep(660, 0.08, 'triangle'); });
$('music').addEventListener('click', () => { save.music = !save.music; showSound(); store(); playMusic(); setMusic(); });
addEventListener('pagehide', store);

// ---- Go ----
$('track').innerHTML = '<i></i>'.repeat(10);
document.querySelectorAll('header .icon').forEach(el => icon(el, el.dataset.icon));
showSound(); reset(); resize(); gear();
if (save.run) { startRun(true); log('Your run continues.'); }
else if (save.won) victory();
else if (save.runs) shop(); else title();
let last = performance.now();
requestAnimationFrame(function frame(now) {
  update(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now; render(); requestAnimationFrame(frame);
});
}
