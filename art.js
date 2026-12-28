// All of the game's pictures, drawn in code as flat-shaded low-poly shapes.
// One unit is one map tile. Sprites stand on (0,0), face right, and go up into negative y.
const Art = (() => {
  let c;
  const cache = new Map();
  function shade(hex, k) {                       // k below 0 darkens, above 0 lightens
    const step = Math.round(k * 20), key = hex + step;
    let out = cache.get(key);
    if (!out) {
      const n = parseInt(hex.slice(1), 16), to = step > 0 ? 255 : 0, f = Math.min(1, Math.abs(step) / 20);
      out = '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - f) + to * f).toString(16).padStart(2, '0')).join('');
      cache.set(key, out);
    }
    return out;
  }
  function poly(col, ...p) {
    c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath(); c.fill();
  }
  // A faceted ball: a fan of triangles, each lit by the angle it faces.
  function blob(col, x, y, rx, ry = rx, n = 8, turn = 0) {
    const pt = i => { const a = i / n * Math.PI * 2 + turn; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; };
    const rim = []; for (let i = 0; i < n; i++) rim.push(...pt(i));
    poly(col, ...rim);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2 + turn;
      const lit = -(Math.cos(a) * 0.5 + Math.sin(a) * 0.85);
      poly(shade(col, lit * 0.28), x - rx * 0.18, y - ry * 0.22, ...pt(i), ...pt(i + 1));
    }
  }
  // A tapered bar with a light side and a dark side.
  function limb(col, x1, y1, x2, y2, w1, w2 = w1) {
    const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d / 2, ny = (x2 - x1) / d / 2;
    const s = nx + ny * 1.5 < 0 ? 1 : -1;
    poly(shade(col, -0.2), x1 + nx * w1, y1 + ny * w1, x2 + nx * w2, y2 + ny * w2, x2 - nx * w2, y2 - ny * w2, x1 - nx * w1, y1 - ny * w1);
    poly(shade(col, 0.08), x1 + nx * w1 * s, y1 + ny * w1 * s, x2 + nx * w2 * s, y2 + ny * w2 * s, x2, y2, x1, y1);
  }
  const eye = (x, y, col = '#ffe14a', r = 0.035) => { c.fillStyle = col; c.fillRect(x - r, y - r, r * 2, r * 2); };
  function shadow(rx, ry = rx * 0.4) {
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(0.05, 0.02, rx, ry, 0, 0, 7); c.fill();
  }

  // ---- Gear: index is the upgrade level. 0 is what you start with, then the eight metals. ----
  const TIERS = [['Bronze', '#8a5428'], ['Iron', '#55565c'], ['Steel', '#c2c8cc'], ['Mithril', '#2b429a'],
    ['Adamant', '#74c465'], ['Runite', '#14666b'], ['Dragonite', '#c62a20'], ['Elder Runite', '#14666b']];
  const WEAPONS = [['Wooden sword', '#c9a873'], ...TIERS.map(([name, col]) => [name + ' sword', col])];
  const ARMOUR = [['Linen shirt', '#cbbb94'], ...TIERS.map(([name, col]) => [name + ' armor', col])];
  const ELDER = TIERS.length, GILT = '#eab52a';    // Elder Runite shares Runite's color, so gold trim tells them apart
  const LOOTED = ELDER + 1;                        // one better than anything for sale, and only ever looted
  WEAPONS.push(['Excalibur', '#dff1ff']); ARMOUR.push(['Old God Armor', '#4b2a6e']);
  const EYES = '#7dff6a';

  function sword(col, x, y, ang, len = 0.72, w = 0.13, glow, guard) {
    c.save(); c.translate(x, y); c.rotate(ang);
    limb('#5b3a1e', 0, 0.12, 0, -0.04, 0.08);
    poly(guard || shade(col, -0.35), -0.15, -0.03, 0.15, -0.03, 0.13, -0.1, -0.13, -0.1);
    if (glow) { c.globalAlpha = 0.25; poly(col, -w * 1.3, -0.08, w * 1.3, -0.08, w, -len, 0, -len - 0.22, -w, -len); c.globalAlpha = 1; }
    poly(shade(col, 0.25), -w / 2, -0.1, 0, -0.1, 0, -len - 0.12, -w / 2, -len);
    poly(shade(col, -0.18), w / 2, -0.1, 0, -0.1, 0, -len - 0.12, w / 2, -len);
    c.restore();
  }

  // Excalibur: a broad blade of pale light with a blue fuller, swept gold wings for a guard and a ruby pommel.
  function excalibur(x, y, ang, len = 0.95, w = 0.19) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.globalAlpha *= 0.3; poly('#8fd0ff', -w * 1.25, -0.08, w * 1.25, -0.08, w * 1.05, -len, 0, -len - 0.3, -w * 1.05, -len); c.globalAlpha /= 0.3;
    limb('#27408c', 0, 0.14, 0, -0.04, 0.085); blob('#d8362a', 0, 0.17, 0.06, 0.06, 6);
    poly('#ffffff', -w / 2, -0.1, 0, -0.1, 0, -len - 0.17, -w * 0.58, -len + 0.06); poly('#a9cdea', w / 2, -0.1, 0, -0.1, 0, -len - 0.17, w * 0.58, -len + 0.06);
    poly('#2f7dff', -w * 0.13, -0.1, w * 0.13, -0.1, 0, -len * 0.82);
    poly('#ffe27a', 0, -0.02, -0.12, -0.03, -0.27, -0.17, -0.12, -0.12, 0, -0.14); poly('#c98f1c', 0, -0.02, 0.12, -0.03, 0.27, -0.17, 0.12, -0.12, 0, -0.14);
    blob('#5fc4ff', 0, -0.08, 0.045, 0.045, 6);
    c.restore();
  }

  // o: skin, top, legs, helm, horn, plume, blade, shield, bony, robe, cape, crown, hood, tie, jacket, glasses, fat
  function person(o, a) {
    const step = Math.sin(a.walk) * (a.moving ? 0.17 : 0), bob = a.moving ? Math.abs(Math.cos(a.walk)) * 0.05 : Math.sin(a.t * 2.4) * 0.012;
    const lw = o.bony ? 0.08 : o.fat ? 0.25 : 0.17, skin = o.skin || '#d9a070', out = o.fat ? 0.17 : 0;   // out: how far the arms sit from the body
    shadow(o.fat ? 0.5 : 0.36);
    if (o.cape) poly(shade(o.cape, -0.15), -0.16, -1.02 - bob, 0.1, -1.02 - bob, -0.1, -0.12, -0.44 - step * 0.5, -0.1);
    if (o.robe) {
      poly(shade(o.top, -0.22), -0.2, -0.95, 0.2, -0.95, 0.34, 0, -0.34, 0);
      poly(o.top, -0.2, -0.95, 0.05, -0.95, 0, 0, -0.34, 0);
    } else {
      limb(shade(o.legs, -0.12), 0.07, -0.55, 0.09 - step, -0.03, lw, lw * 0.85);
      limb(o.legs, -0.07, -0.55, -0.08 + step, -0.01, lw, lw * 0.85);
      poly(o.boots || '#4a3220', -0.17 + step, 0.02, 0.06 + step, 0.02, 0.0 + step, -0.11, -0.16 + step, -0.11);
      poly(shade(o.boots || '#4a3220', -0.2), 0 - step, 0.0, 0.22 - step, 0, 0.16 - step, -0.12, 0.01 - step, -0.12);
    }
    c.save(); c.translate(0, -bob);
    limb(o.bony ? skin : shade(o.top, -0.15), 0.18 + out / 2, -0.93, 0.34 + out, -0.62, lw * 0.9, lw * 0.75);
    if (o.shield) { blob(o.shield, 0.36, -0.62, 0.17, 0.25, 6, 0.52); blob(shade(o.shield, 0.35), 0.36, -0.62, 0.06, 0.08, 4); }
    if (o.bony) {
      limb(skin, 0, -0.98, 0, -0.5, 0.07);
      for (let i = 0; i < 3; i++) limb(skin, -0.17 + i * 0.02, -0.9 + i * 0.12, 0.17 - i * 0.02, -0.9 + i * 0.12, 0.055);
      if (o.armoured) { poly(o.top, -0.24, -1.0, 0.24, -1.0, 0.16, -0.62, -0.16, -0.62); poly(shade(o.top, 0.2), -0.24, -1.0, 0, -1.0, 0, -0.62, -0.16, -0.62); }
    } else if (!o.robe) {
      poly(shade(o.top, -0.2), 0, -1.02, 0.23, -0.98, 0.17, -0.5, 0, -0.5);
      poly(shade(o.top, 0.1), 0, -1.02, -0.23, -0.98, -0.17, -0.5, 0, -0.5);
      poly(shade(o.legs, -0.4), -0.18, -0.57, 0.18, -0.57, 0.17, -0.49, -0.17, -0.49);
    }
    if (o.fat) { blob(o.top, 0.04, -0.7, 0.44, 0.34, 10, 0.2); poly(shade(o.legs, -0.4), -0.25, -0.5, 0.29, -0.5, 0.24, -0.41, -0.2, -0.41); }
    if (o.jacket) poly('#e9e6dc', -0.05, -1.01, 0.17, -1.0, 0.08, -0.6);
    if (o.tie) { poly(o.tie, 0.03, -1.0, 0.11, -1.0, 0.13, -0.68, 0.08, -0.6, 0.03, -0.68); poly(shade(o.tie, -0.3), 0.03, -1.0, 0.11, -1.0, 0.07, -0.93); }
    if (o.shoulder) { blob(o.shoulder, -0.23, -0.96, 0.13, 0.11, 6); blob(shade(o.shoulder, -0.15), 0.23, -0.95, 0.11, 0.1, 6); }
    // head
    if (o.fat) { blob(shade(skin, -0.1), 0.04, -1.04, 0.18, 0.1, 8); blob(skin, 0.02, -1.16, 0.21, 0.2, 8, 0.3); }
    else blob(skin, 0.02, -1.17, 0.17, 0.19, 8, 0.3);
    if (o.bony) { eye(0.05, -1.18, '#1a1420', 0.04); eye(0.14, -1.18, '#1a1420', 0.035); if (o.eyes) { eye(0.05, -1.18, o.eyes, 0.022); eye(0.14, -1.18, o.eyes, 0.02); } }
    else if (o.glasses) {
      poly(o.glasses, -0.15, -1.2, 0, -1.2, 0, -1.165, -0.15, -1.165);
      for (const x of [0.055, 0.185]) { eye(x, -1.16, o.glasses, 0.07); eye(x, -1.16, '#e4eef2', 0.043); eye(x + 0.012, -1.155, '#22160e', 0.022); }
    } else { eye(0.06, -1.16, o.eyes || '#22160e', 0.022); eye(0.14, -1.16, o.eyes || '#22160e', 0.022); }
    if (o.hair) poly(o.hair, -0.17, -1.08, -0.18, -1.27, -0.04, -1.4, 0.14, -1.35, 0.19, -1.25, -0.02, -1.24, -0.07, -1.08);
    if (o.bald) { poly(o.bald, -0.17, -1.06, -0.19, -1.22, -0.1, -1.25, -0.06, -1.06); poly(o.bald, 0.05, -1.11, 0.19, -1.11, 0.21, -1.05, 0.03, -1.05); }
    if (o.hood) poly(o.hood, -0.24, -0.95, -0.22, -1.26, 0, -1.46, 0.2, -1.32, 0.0, -1.3, -0.05, -1.0);
    if (o.mask) poly(o.mask, -0.08, -1.13, 0.18, -1.13, 0.14, -0.99, -0.04, -0.99);
    if (o.helm) {
      poly(shade(o.helm, -0.15), -0.2, -1.05, -0.21, -1.28, 0, -1.43, 0.2, -1.29, 0.21, -1.21, 0, -1.21, -0.02, -1.02);
      poly(shade(o.helm, 0.22), -0.21, -1.28, 0, -1.43, 0, -1.22, -0.19, -1.18);
      if (o.visor) { poly(shade(o.helm, -0.3), 0, -1.22, 0.21, -1.22, 0.18, -1.0, 0, -0.98); eye(0.1, -1.15, o.visor, 0.03); eye(0.17, -1.15, o.visor, 0.025); }
    }
    if (o.plume) poly(o.plume, -0.02, -1.4, -0.18, -1.62, -0.4, -1.5, -0.34, -1.22, -0.2, -1.34);
    if (o.horn) { poly(o.horn, -0.16, -1.34, -0.3, -1.6, -0.05, -1.42); poly(shade(o.horn, -0.2), 0.12, -1.36, 0.3, -1.6, 0.19, -1.28); }
    if (o.crown) poly(o.crown, -0.18, -1.27, -0.22, -1.5, -0.09, -1.38, 0.01, -1.56, 0.1, -1.38, 0.23, -1.5, 0.19, -1.27);
    // weapon arm swings with the attack
    const swing = Math.sin(a.hit * Math.PI), hx = -0.26 - out + swing * (0.62 + out), hy = -0.6 - swing * 0.2;
    if (o.staff) { limb('#4c3560', hx, 0, hx + 0.02, -1.35, 0.07); blob(o.staff, hx + 0.02, -1.45, 0.12 + Math.sin(a.t * 5) * 0.015, undefined, 6); }
    else if (o.excalibur) excalibur(hx, hy, -0.35 + swing * 1.9);
    else if (o.blade) sword(o.blade, hx, hy, -0.35 + swing * 1.9, o.len || 0.72, o.wide || 0.13, o.glow, o.guard);
    limb(o.bony ? skin : o.top, -0.2 - out / 2, -0.93, hx, hy, lw * 0.95, lw * 0.75);
    blob(o.bony ? skin : o.glove || skin, hx, hy, 0.07, 0.07, 6);
    c.restore();
  }

  function hero(weapon, armour, a) {
    if (armour === LOOTED) return oldGod(weapon, a);
    const m = ARMOUR[armour][1], elder = armour === ELDER;
    person({ top: m, excalibur: weapon === LOOTED, legs: armour >= 2 ? shade(m, -0.25) : '#5a4a68', blade: WEAPONS[weapon][1], glow: weapon >= 7, guard: weapon === ELDER ? GILT : null,
      len: 0.66 + weapon * 0.028, wide: 0.11 + weapon * 0.0075, hair: armour < 3 ? '#6b3f1d' : null, helm: armour >= 3 ? m : null,
      shoulder: elder ? GILT : armour >= 1 ? shade(m, 0.12) : null, shield: armour >= 2 ? m : null, plume: elder ? GILT : armour >= 6 ? '#d8362a' : null,
      cape: elder ? '#3a2a5c' : armour === 7 ? '#2a2028' : armour >= 5 ? '#8c1f2c' : null, boots: armour >= 4 ? shade(m, -0.4) : null, glove: armour >= 4 ? shade(m, -0.2) : null }, a);
  }

  // Old God Armor: living violet plate with a staring eye, horns, and feelers that never sit still.
  function oldGod(weapon, a) {
    const m = ARMOUR[LOOTED][1], w = i => Math.sin(a.t * 3 + i * 1.9) * 0.07;
    for (let i = 0; i < 4; i++) { const x = -0.34 - i * 0.09, y = -1.12 + i * 0.27; limb(i % 2 ? '#2f1a48' : '#3c2159', -0.1, -0.88 + i * 0.09, x, y + w(i), 0.13, 0.08); limb('#7a4fa8', x, y + w(i), x - 0.14, y - 0.1 + w(i + 1), 0.08, 0.015); }
    person({ skin: '#241536', top: m, legs: '#2f1a48', blade: WEAPONS[weapon][1], excalibur: weapon === LOOTED, glow: weapon >= 7, guard: weapon === ELDER ? GILT : null, len: 0.66 + weapon * 0.028, wide: 0.11 + weapon * 0.0075,
      helm: '#3c2159', visor: EYES, horn: '#d9cdb2', shoulder: '#7a4fa8', shield: m, cape: '#1a1026', boots: '#1f1230', glove: '#2f1a48' }, a);
    const y = -0.78 - (a.moving ? Math.abs(Math.cos(a.walk)) * 0.05 : Math.sin(a.t * 2.4) * 0.012);
    blob('#1a1026', 0.05, y, 0.13, 0.1, 8); blob(EYES, 0.05, y, 0.09, 0.06, 8); poly('#10220d', 0.03, y - 0.055, 0.07, y - 0.055, 0.07, y + 0.055, 0.03, y + 0.055);
    eye(0.36, -0.62, EYES, 0.035);
  }
  // Vascuas after Elvargo has been past: soot, wide eyes and smoke.
  function charred(a) {
    person({ skin: '#2b2320', top: '#1d1917', legs: '#151211', boots: '#0d0b0a', hair: '#0d0b0a', eyes: '#ffffff' }, a);
    for (let i = 0; i < 3; i++) { const q = (a.t * 0.6 + i / 3) % 1; c.globalAlpha = 0.45 * (1 - q); blob('#6a625c', -0.12 + i * 0.13 + Math.sin(a.t * 2 + i) * 0.05, -1.4 - q * 0.6, 0.05 + q * 0.09, undefined, 6); } c.globalAlpha = 1;
  }

  // Four-legged beasts. Rats, wolves and hounds share a frame with different proportions.
  function beast(o, a) {
    const g = i => Math.sin(a.t * 3 + i) * 0.015, lunge = Math.sin(a.hit * Math.PI);
    shadow(0.5 * o.long);
    c.save(); c.translate(lunge * 0.2, -lunge * 0.08);
    const L = 0.36 * o.long, h = o.leg, y = -h - o.fat * 0.75;
    if (o.rat) { limb(o.tail, -L - 0.05, y + 0.08, -L - 0.38, y + 0.02 + g(1) * 4, 0.07, 0.04); limb(o.tail, -L - 0.38, y + 0.02 + g(1) * 4, -L - 0.6, y - 0.12, 0.04, 0.015); }
    else { limb(o.col, -L, y - 0.05, -L - 0.34, y - 0.18 + g(0) * 5, 0.13, 0.2); limb(shade(o.col, 0.15), -L - 0.34, y - 0.18 + g(0) * 5, -L - 0.52, y - 0.2 + g(0) * 6, 0.18, 0.02); }
    for (const [x, d] of [[-L + 0.08, -0.25], [L - 0.02, -0.25]]) limb(shade(o.col, d), x, y + 0.1, x + 0.04, 0, 0.13, 0.08);
    blob(o.col, -L * 0.45, y, L * 0.85, o.fat, 8, 0.2);
    blob(o.col, L * 0.4, y - 0.04, L * 0.8, o.fat * 1.08, 8, 0.5);
    for (const x of [-L - 0.02, L - 0.12]) limb(o.col, x, y + 0.08, x + 0.03, 0.03, 0.15, 0.09);
    const hx = L + 0.24, hy = y - (o.rat ? 0.02 : 0.24);
    if (!o.rat) limb(o.col, L * 0.6, y - 0.05, hx, hy, 0.34, 0.26);
    if (o.mane) for (let i = 0; i < 5; i++) { const f = Math.sin(a.t * 9 + i * 2) * 0.05; poly(i % 2 ? o.mane : shade(o.mane, 0.3), -L + i * 0.17, y - o.fat * 0.7, -L + 0.16 + i * 0.17, y - o.fat * 0.7 - 0.04, -L + 0.02 + i * 0.17, y - o.fat - 0.24 - f - i * 0.03); }
    const ear = shade(o.rat ? o.tail : o.col, -0.1);
    if (o.rat) { blob(ear, hx - 0.12, hy - 0.17, 0.1, 0.11, 6); blob(ear, hx + 0.03, hy - 0.17, 0.08, 0.1, 6); }
    else { poly(ear, hx - 0.14, hy - 0.08, hx - 0.12, hy - 0.36, hx, hy - 0.13); poly(shade(ear, 0.15), hx - 0.02, hy - 0.1, hx + 0.03, hy - 0.34, hx + 0.1, hy - 0.08); }
    blob(o.col, hx, hy, 0.18, 0.16, 7);
    poly(shade(o.col, 0.12), hx + 0.06, hy - 0.1, hx + 0.38, hy + 0.01, hx + 0.36, hy + 0.08, hx + 0.05, hy + 0.05);
    poly(shade(o.col, -0.25), hx + 0.05, hy + 0.06, hx + 0.32, hy + 0.09 + lunge * 0.07, hx + 0.05, hy + 0.15);
    if (!o.rat || o.teeth) { poly('#f3ecd8', hx + 0.27, hy + 0.06, hx + 0.33, hy + 0.06, hx + 0.3, hy + 0.15); poly('#f3ecd8', hx + 0.18, hy + 0.06, hx + 0.23, hy + 0.06, hx + 0.2, hy + 0.13); }
    eye(hx + 0.37, hy + 0.02, o.rat ? '#d98a92' : '#1a1412', 0.035); eye(hx + 0.07, hy - 0.05, o.eyes, 0.03);
    c.restore();
  }

  // Goblins: hunched and bandy-legged, all ears and nose. The chief adds a paunch, a fur mantle, a horned iron cap and a cleaver.
  function goblin(o, a) {
    const l = Math.sin(a.hit * Math.PI), b = Math.sin(a.t * 2.6) * 0.012, tw = Math.sin(a.t * 3.7) * 0.025, fat = o.chief ? 0.08 : 0;
    const skin = o.skin, far = shade(skin, -0.2), hx = 0.12 + l * 0.08, hy = -0.9 - b + l * 0.04;
    shadow(0.36 + fat);
    if (o.cape) poly(shade(o.cape, -0.1), -0.2, -0.78 - b, 0.12, -0.78 - b, -0.06, -0.1, -0.24, -0.02, -0.34, -0.12, -0.46, -0.04);
    // bowed legs and big bare feet
    limb(far, 0.1, -0.38, 0.22, -0.2, 0.15, 0.12); limb(far, 0.22, -0.2, 0.15, -0.02, 0.12, 0.09); poly(shade(skin, -0.3), 0.08, 0.02, 0.36, 0.02, 0.24, -0.09, 0.1, -0.09);
    limb(skin, -0.1, -0.38, -0.2, -0.2, 0.16, 0.13); limb(skin, -0.2, -0.2, -0.13, 0, 0.13, 0.1); poly(shade(skin, -0.12), -0.2, 0.04, 0.09, 0.04, -0.03, -0.07, -0.18, -0.07);
    limb(far, 0.16 + fat, -0.68 - b, 0.36 + fat, -0.42 - b, 0.12, 0.1); blob(far, 0.37 + fat, -0.4 - b, 0.065, 0.065, 6);
    // torso, belt and ragged hem
    blob(o.top, 0, -0.55 - b, 0.24 + fat, 0.27 + fat / 2, 8, 0.3);
    if (o.chief) blob(skin, 0.1, -0.5 - b, 0.2, 0.17, 8, 0.2);
    poly(shade(o.top, -0.25), -0.23 - fat, -0.42, 0.23 + fat, -0.42, 0.26 + fat, -0.22, 0.13, -0.28, 0.04, -0.17, -0.06, -0.27, -0.17, -0.18, -0.27 - fat, -0.25);
    poly(o.belt, -0.24 - fat, -0.45, 0.24 + fat, -0.45, 0.24 + fat, -0.37, -0.24 - fat, -0.37); eye(0.09, -0.41, o.buckle, 0.045);
    if (o.cape) { for (let i = 0; i < 6; i++) { const x = -0.34 + i * 0.12; poly(shade(o.fur, i % 2 ? 0.1 : -0.12), x - 0.05, -0.8 - b, x + 0.14, -0.8 - b, x + 0.03, -0.58 - b); } }
    // head: far ear, skull, jaw, near ear, nose
    poly(far, hx + 0.1, hy - 0.08, hx + 0.42, hy - 0.26 - tw, hx + 0.16, hy + 0.05);
    blob(skin, hx, hy, 0.23, 0.2, 8, 0.3);
    poly(shade(skin, -0.12), hx - 0.1, hy + 0.1, hx + 0.21, hy + 0.06, hx + 0.16, hy + 0.21 + l * 0.04, hx + 0.02, hy + 0.23 + l * 0.04);
    poly('#2a120c', hx + 0.0, hy + 0.1, hx + 0.21, hy + 0.08, hx + 0.16, hy + 0.14 + l * 0.05, hx + 0.03, hy + 0.15 + l * 0.05);
    poly('#f3ecd8', hx + 0.03, hy + 0.15, hx + 0.08, hy + 0.15, hx + 0.05, hy + 0.06); poly('#f3ecd8', hx + 0.13, hy + 0.14, hx + 0.18, hy + 0.14, hx + 0.16, hy + 0.05);
    poly(shade(skin, 0.08), hx - 0.06, hy - 0.12, hx - 0.52, hy - 0.26 + tw, hx - 0.1, hy + 0.08); poly(shade(skin, -0.32), hx - 0.12, hy - 0.08, hx - 0.41, hy - 0.2 + tw, hx - 0.13, hy + 0.03);
    if (o.ring) for (const q of [0.24, 0.33]) eye(hx - q, hy + 0.17 - q * 0.8, o.ring, 0.032);
    eye(hx + 0.04, hy - 0.04, o.eyes, 0.042); eye(hx + 0.17, hy - 0.04, o.eyes, 0.036); eye(hx + 0.055, hy - 0.035, '#1a1010', 0.018); eye(hx + 0.18, hy - 0.035, '#1a1010', 0.016);
    poly(shade(skin, -0.4), hx - 0.04, hy - 0.13, hx + 0.1, hy - 0.07, hx + 0.1, hy - 0.04, hx - 0.04, hy - 0.09); poly(shade(skin, -0.4), hx + 0.12, hy - 0.07, hx + 0.23, hy - 0.12, hx + 0.23, hy - 0.08, hx + 0.12, hy - 0.04);
    poly(shade(skin, 0.18), hx + 0.08, hy - 0.05, hx + 0.36, hy + 0.08, hx + 0.09, hy + 0.09); poly(shade(skin, -0.1), hx + 0.09, hy + 0.09, hx + 0.36, hy + 0.08, hx + 0.3, hy + 0.12);
    if (o.chief) {
      poly(shade(o.iron, -0.15), hx - 0.23, hy - 0.08, hx - 0.17, hy - 0.26, hx + 0.02, hy - 0.34, hx + 0.19, hy - 0.25, hx + 0.24, hy - 0.1);
      poly(shade(o.iron, 0.15), hx - 0.23, hy - 0.08, hx - 0.17, hy - 0.26, hx + 0.02, hy - 0.34, hx - 0.01, hy - 0.09);
      poly('#efe2c2', hx - 0.2, hy - 0.16, hx - 0.38, hy - 0.46, hx - 0.09, hy - 0.29); poly('#cdbd97', hx + 0.12, hy - 0.28, hx + 0.36, hy - 0.46, hx + 0.21, hy - 0.17);
      poly(o.buckle, hx - 0.24, hy - 0.07, hx + 0.25, hy - 0.09, hx + 0.25, hy - 0.14, hx - 0.23, hy - 0.13);
    } else poly('#33251a', hx - 0.09, hy - 0.16, hx - 0.18, hy - 0.36 + tw, hx - 0.02, hy - 0.24, hx + 0.03, hy - 0.38 + tw, hx + 0.09, hy - 0.17);
    // weapon arm swings with the attack
    const wx = -0.32 - fat + l * (0.72 + fat), wy = -0.42 - b - l * 0.18;
    c.save(); c.translate(wx, wy); c.rotate(-0.4 + l * 1.9);
    limb('#5b3a1e', 0, 0.12, 0, -0.2, 0.07);
    if (o.chief) { poly(shade(o.iron, 0.3), -0.09, -0.16, 0.05, -0.16, 0.05, -0.8, -0.05, -0.72); poly(shade(o.iron, -0.05), 0.05, -0.16, 0.13, -0.16, 0.24, -0.66, 0.05, -0.8); poly('#3a3230', 0.09, -0.6, 0.16, -0.6, 0.15, -0.53, 0.09, -0.53); }
    else { limb('#7a5430', 0, -0.12, 0, -0.52, 0.09, 0.2); blob('#7a5430', 0, -0.53, 0.11, 0.09, 7); for (const [x, y] of [[-0.06, -0.38], [0.06, -0.48], [-0.02, -0.55]]) eye(x, y, '#c3ccd2', 0.022); }
    c.restore();
    limb(skin, -0.16 - fat, -0.68 - b, wx, wy, 0.14, 0.1); blob(skin, wx, wy, 0.07, 0.07, 6);
  }

  function spider(o, a) {
    const l = Math.sin(a.hit * Math.PI);
    shadow(0.62);
    c.save(); c.translate(l * 0.18, -l * 0.05);
    for (let i = 0; i < 4; i++) for (const far of [1, 0]) {
      const s = Math.sin(a.t * 6 + i * 1.7 + far) * 0.03, bx = 0.18 - i * 0.12, kx = bx + (0.42 - i * 0.28) * (far ? 0.85 : 1), fx = bx + (0.68 - i * 0.44);
      const col = shade(o.col, far ? -0.3 : 0.05);
      limb(col, bx, -0.36, kx, -0.74 - s + far * 0.06, 0.08, 0.07); limb(col, kx, -0.74 - s + far * 0.06, fx, far * -0.08, 0.07, 0.03);
    }
    blob(o.col, -0.34, -0.5, 0.37, 0.32, 9, 0.2);
    poly(o.mark, -0.42, -0.72, -0.26, -0.72, -0.34, -0.54); poly(shade(o.mark, -0.2), -0.34, -0.54, -0.44, -0.36, -0.24, -0.36);
    blob(shade(o.col, 0.08), 0.12, -0.4, 0.21, 0.18, 7);
    for (const [x, y] of [[0.2, -0.46], [0.27, -0.42], [0.13, -0.49], [0.24, -0.35]]) eye(x, y, o.eyes, 0.026);
    poly('#efe4c8', 0.24, -0.3, 0.31, -0.3, 0.28, -0.14 + l * 0.05); poly('#cfc2a0', 0.15, -0.28, 0.21, -0.28, 0.18, -0.13 + l * 0.05);
    if (o.crown) poly(o.crown, 0.02, -0.53, -0.02, -0.76, 0.08, -0.64, 0.15, -0.8, 0.2, -0.64, 0.31, -0.72, 0.26, -0.5);
    c.restore();
  }

  function ghost(o, a) {
    const f = Math.sin(a.t * 2.6) * 0.06, l = Math.sin(a.hit * Math.PI) * 0.22;
    shadow(0.28);
    c.save(); c.globalAlpha *= 0.82; c.translate(l, -0.16 + f);
    const w = i => Math.sin(a.t * 5 + i) * 0.04;
    poly('#7fa9b4', -0.3, -0.7, -0.17, -1.1, 0.06, -1.22, 0.26, -1.06, 0.33, -0.6, 0.36, w(0), 0.2, -0.14, 0.08, 0.04 + w(1), -0.08, -0.14, -0.24, 0.02 + w(2), -0.42, -0.1);
    poly('#c6e6e8', -0.3, -0.7, -0.17, -1.1, 0.06, -1.22, 0.02, -0.5, -0.08, -0.14, -0.24, 0.02 + w(2), -0.42, -0.1);
    limb('#c6e6e8', 0.1, -0.72, 0.48, -0.74 + w(3), 0.14, 0.05); limb('#a4ccd2', -0.12, -0.68, 0.34, -0.55 + w(4), 0.14, 0.05);
    eye(0.05, -0.95, '#12232b', 0.05); eye(0.19, -0.95, '#12232b', 0.045); poly('#12232b', 0.05, -0.83, 0.2, -0.83, 0.17, -0.7 + l * 0.2, 0.09, -0.7 + l * 0.2);
    c.restore();
  }

  function wing(col, x, y, s, flap) {
    const t = y - 0.5 * s - flap;
    poly(shade(col, -0.25), x, y, x - 0.42 * s, t, x - 0.95 * s, t + 0.12, x - 0.8 * s, y + 0.02, x - 0.55 * s, y - 0.04, x - 0.38 * s, y + 0.16, x - 0.2 * s, y + 0.04);
    poly(shade(col, 0.05), x, y, x - 0.42 * s, t, x - 0.55 * s, y - 0.04, x - 0.38 * s, y + 0.16, x - 0.2 * s, y + 0.04);
    limb(shade(col, -0.4), x, y, x - 0.42 * s, t, 0.07, 0.04);
  }

  function fiend(o, a) {
    const l = Math.sin(a.hit * Math.PI), fl = Math.sin(a.t * 5) * 0.08, k = o.big ? 1.15 : 0.85;
    shadow(0.36);
    c.save(); c.translate(l * 0.18, o.big ? 0 : -0.1 + fl * 0.4); c.scale(k, k);
    wing(o.wing, -0.05, -0.85, o.big ? 1 : 0.7, fl);
    limb(o.col, -0.12, -0.4, -0.5, -0.2, 0.09, 0.05); poly(shade(o.col, -0.3), -0.46, -0.28, -0.68, -0.26, -0.5, -0.1);
    limb(shade(o.col, -0.2), 0.08, -0.5, 0.14, 0, 0.17, 0.1); limb(o.col, -0.1, -0.5, -0.1, 0.02, 0.19, 0.11);
    blob(o.col, 0, -0.72, 0.27, 0.32, 8, 0.3); blob(shade(o.col, 0.15), 0.07, -0.65, 0.14, 0.2, 7);
    limb(shade(o.col, -0.15), 0.18, -0.85, 0.42, -0.62, 0.13, 0.1);
    blob(o.col, 0.08, -1.12, 0.2, 0.19, 8);
    poly('#efe2c2', -0.06, -1.24, -0.18, -1.5, 0.05, -1.29); poly('#cdbd97', 0.16, -1.27, 0.32, -1.5, 0.25, -1.2);
    eye(0.11, -1.14, '#ffe14a', 0.034); eye(0.22, -1.14, '#ffe14a', 0.03); poly('#2a0c08', 0.07, -1.05, 0.25, -1.05, 0.18, -0.98);
    limb(shade(o.col, 0.06), -0.2, -0.88, -0.2 + l * 0.66, -0.52 - l * 0.35, 0.15, 0.11);
    if (o.big) sword('#ff8a2a', -0.2 + l * 0.66, -0.52 - l * 0.35, -0.3 + l * 1.8, 0.75, 0.15, true);
    c.restore();
  }

  function golem(o, a) {
    const l = Math.sin(a.hit * Math.PI), b = Math.sin(a.t * 2) * 0.02, hot = shade('#ff7a1a', Math.sin(a.t * 4) * 0.15);
    shadow(0.55);
    limb(o.col, -0.2, -0.45, -0.24, 0, 0.3, 0.34); limb(shade(o.col, -0.15), 0.2, -0.45, 0.24, 0, 0.28, 0.32);
    limb(shade(o.col, -0.1), 0.38, -0.95, 0.58, -0.42, 0.24, 0.32);
    blob(o.col, 0, -0.8 - b, 0.5, 0.45, 7, 0.2);
    poly(hot, -0.2, -1.0, -0.06, -0.86, -0.12, -0.72, 0.06, -0.6, -0.02, -0.72, 0.04, -0.88); poly(hot, 0.18, -0.95, 0.3, -0.75, 0.2, -0.6, 0.24, -0.76);
    blob(shade(o.col, 0.08), 0.12, -1.27 - b, 0.2, 0.17, 6); eye(0.13, -1.28 - b, '#ffd94a', 0.04); eye(0.25, -1.28 - b, '#ffd94a', 0.035);
    limb(o.col, -0.42, -1.0, -0.56 + l * 0.95, -0.4 - l * 0.6, 0.26, 0.3); blob(shade(o.col, 0.05), -0.56 + l * 0.95, -0.36 - l * 0.6, 0.23, 0.21, 6);
  }

  function dragon(o, a) {
    const l = Math.sin(a.hit * Math.PI), fl = Math.sin(a.t * 3) * 0.1;
    shadow(0.75, 0.24);
    wing(shade(o.wing, -0.15), 0.12, -0.72, 0.9 * o.span, fl * 0.7);
    limb(o.col, -0.4, -0.42, -0.85, -0.16, 0.3, 0.15); limb(o.col, -0.85, -0.16, -1.15, -0.32 + fl * 0.3, 0.15, 0.03); poly(shade(o.col, -0.3), -1.1, -0.36, -1.34, -0.44 + fl * 0.3, -1.12, -0.22);
    limb(shade(o.col, -0.25), -0.2, -0.4, -0.18, 0, 0.2, 0.14); limb(shade(o.col, -0.25), 0.36, -0.4, 0.42, 0, 0.18, 0.13);
    blob(o.col, 0, -0.52, 0.52, 0.32, 9, 0.1); poly(o.belly, 0.02, -0.26, 0.42, -0.36, 0.5, -0.55, 0.38, -0.44, 0, -0.34);
    limb(o.col, -0.33, -0.42, -0.34, 0.02, 0.28, 0.16); limb(o.col, 0.24, -0.4, 0.26, 0.03, 0.24, 0.15);
    const hx = 0.72 + l * 0.22, hy = -1.12 + l * 0.32;
    limb(o.col, 0.34, -0.6, 0.56 + l * 0.05, -0.92 + l * 0.14, 0.34, 0.24); limb(o.col, 0.54 + l * 0.05, -0.88 + l * 0.14, hx, hy, 0.25, 0.2);
    for (let i = 0; i < 4; i++) poly(o.spike, -0.4 + i * 0.2, -0.74 - (i % 3 ? 0.06 : 0), -0.27 + i * 0.2, -0.78, -0.38 + i * 0.2, -0.98);
    poly('#efe2c2', hx - 0.1, hy - 0.1, hx - 0.38, hy - 0.3, hx + 0.02, hy - 0.17);
    blob(o.col, hx, hy, 0.19, 0.16, 7);
    poly(shade(o.col, 0.12), hx, hy - 0.12, hx + 0.42, hy - 0.03, hx + 0.42, hy + 0.05, hx, hy + 0.05);
    poly(shade(o.col, -0.25), hx, hy + 0.05, hx + 0.36, hy + 0.09 + l * 0.12, hx, hy + 0.15);
    poly('#f6efd8', hx + 0.32, hy + 0.04, hx + 0.38, hy + 0.04, hx + 0.35, hy + 0.12); poly('#f6efd8', hx + 0.2, hy + 0.04, hx + 0.26, hy + 0.04, hx + 0.23, hy + 0.11);
    eye(hx + 0.08, hy - 0.05, '#ffe14a', 0.035);
    if (l > 0.2) { poly('#ff7a1a', hx + 0.38, hy + 0.06, hx + 0.75, hy - 0.02, hx + 0.9, hy + 0.2, hx + 0.65, hy + 0.32); poly('#ffd94a', hx + 0.4, hy + 0.08, hx + 0.65, hy + 0.06, hx + 0.72, hy + 0.2); }
    wing(o.wing, -0.02, -0.7, 1.05 * o.span, fl);
  }

  // ---- The bestiary. Each area is 20 squares: two monsters, a halfway boss and an end boss. ----
  const M = (name, draw, look, size = 1) => ({ name, the: look.named ? name : 'the ' + name, size, draw: a => draw(look, a) });
  const AREAS = [
    { name: 'Farmland', ground: '#5d7d35', road: '#95794c', tint: 'rgba(255,214,120,.05)',
      monsters: [M('Rat', beast, { rat: 1, col: '#7a6450', tail: '#c08a86', long: 0.75, leg: 0.1, fat: 0.17, eyes: '#1a1010' }), M('Goblin', goblin, { skin: '#7d9a3c', top: '#8a5a34', belt: '#3c2a1c', buckle: '#a8a296', eyes: '#ffe14a' })],
      bosses: [M('Giant Rat', beast, { rat: 1, teeth: 1, col: '#5c4638', tail: '#b87a78', long: 0.95, leg: 0.14, fat: 0.26, eyes: '#ff4a2a' }, 1.55),
        M('Goblin Chief', goblin, { chief: 1, skin: '#5f8436', top: '#6b2a24', belt: '#2e2018', buckle: '#eab52a', ring: '#eab52a', iron: '#7d858c', cape: '#3a1614', fur: '#8a7458', eyes: '#ff8a2a' }, 1.4)] },
    { name: 'Forest', ground: '#35582c', road: '#6b5836', tint: 'rgba(10,40,20,.14)',
      monsters: [M('Wolf', beast, { col: '#7d7f84', long: 0.95, leg: 0.32, fat: 0.19, eyes: '#ffd23c' }), M('Forest Spider', spider, { col: '#4a3a2c', mark: '#a86a2a', eyes: '#ff5a3a' }, 0.8)],
      bosses: [M('Alpha Wolf', beast, { col: '#3a3d48', long: 1, leg: 0.34, fat: 0.23, eyes: '#ff4a2a' }, 1.5), M('Spider Queen', spider, { col: '#3b2348', mark: '#d8362a', eyes: '#7dff6a', crown: '#eab52a' }, 1.5)] },
    { name: 'Crypt', ground: '#4b4a55', road: '#6d6a70', stone: 1, tint: 'rgba(20,16,50,.24)',
      monsters: [M('Skeleton', person, { bony: 1, skin: '#e2dac0', top: '#e2dac0', legs: '#e2dac0', boots: '#cfc6a8', blade: '#8f8b86' }), M('Ghost', ghost, {})],
      bosses: [M('Bone Knight', person, { bony: 1, armoured: 1, skin: '#e2dac0', top: '#4d5568', legs: '#d5ccb0', boots: '#4d5568', helm: '#4d5568', horn: '#e2dac0', shoulder: '#5b6478', shield: '#4d5568', blade: '#c3ccd2', len: 0.9, wide: 0.18, eyes: '#5fe0ff' }, 1.5),
        M('Lich', person, { bony: 1, robe: 1, skin: '#d8dcc0', top: '#4a2468', legs: '#4a2468', crown: '#eab52a', staff: '#6aff8a', shoulder: '#5e3080', eyes: '#6aff8a' }, 1.55)] },
    { name: 'Volcano', ground: '#46332e', road: '#6a5048', lava: 1, tint: 'rgba(255,70,10,.10)',
      monsters: [M('Imp', fiend, { col: '#c2412c', wing: '#6e2030' }, 0.95), M('Hellhound', beast, { col: '#5a2420', long: 0.95, leg: 0.32, fat: 0.2, eyes: '#ffe14a', mane: '#ff7a1a' })],
      bosses: [M('Magma Brute', golem, { col: '#5b4a4c' }, 1.4), M('Greater Demon', fiend, { big: 1, col: '#8e1f24', wing: '#3a1424' }, 1.45)] },
    { name: "Dragon's Keep", ground: '#575266', road: '#7a3038', stone: 1, tint: 'rgba(40,10,50,.16)',
      monsters: [M('Black Knight', person, { top: '#3a3e4c', legs: '#2c303c', boots: '#1e212a', helm: '#3a3e4c', visor: '#ff4a2a', shoulder: '#4a4f60', shield: '#6a1f2a', blade: '#aab4bc' }), M('Drake', dragon, { col: '#4a7f8a', wing: '#2f5a68', belly: '#cfc49a', spike: '#24424c', span: 0.6 }, 0.8)],
      bosses: [M('Black Champion', person, { top: '#23222c', legs: '#1b1a22', boots: '#121118', helm: '#23222c', visor: '#c05aff', plume: '#8a2ac0', shoulder: '#34323f', shield: '#23222c', cape: '#4a1670', blade: '#8a5ad8', len: 0.95, wide: 0.19, glow: 1 }, 1.55),
        M('Elvargo', dragon, { named: 1, col: '#a82820', wing: '#641420', belly: '#e8b860', spike: '#3c0e12', span: 1.15 }, 1.75)] },
  ];

  // ---- Scenery ----
  const DECOR = [
    (k, t) => { if (k < 0.4) tree('#4f7a2c', t); else if (k < 0.7) wheat(t); else if (k < 0.88) bush('#5f8a34'); else fence(); },
    (k, t) => { if (k < 0.72) pine(t); else if (k < 0.86) mushroom(); else rock('#6a7064'); },
    (k, t) => { if (k < 0.5) grave(k); else if (k < 0.72) pillar('#6f6c7a'); else if (k < 0.86) candle(t); else bones(); },
    (k, t) => { if (k < 0.6) spire(); else if (k < 0.85) rock('#5b4540'); else bones(); },
    (k, t) => { if (k < 0.4) pillar('#8a8398'); else if (k < 0.75) brazier(t); else banner(t); },
  ];
  function tree(col, t) { shadow(0.5); limb('#6a4726', 0, 0, 0.02, -0.75, 0.2, 0.14); const s = Math.sin(t) * 0.015; blob(shade(col, -0.12), 0.2 + s, -0.95, 0.38, 0.32, 7); blob(col, -0.18 + s, -1.05, 0.42, 0.36, 7, 0.4); blob(shade(col, 0.08), 0.05 + s, -1.35, 0.36, 0.3, 7, 0.2); }
  function pine(t) { shadow(0.42); limb('#4c3420', 0, 0, 0, -0.4, 0.16); for (let i = 0; i < 3; i++) { const y = -0.28 - i * 0.42, w = 0.52 - i * 0.12; poly(shade('#2c5a34', -0.2 + i * 0.06), 0, y - 0.72, w, y, 0, y + 0.1); poly(shade('#2c5a34', 0.08 + i * 0.06), 0, y - 0.72, -w, y, 0, y + 0.1); } }
  function wheat(t) { for (let i = 0; i < 7; i++) { const x = -0.36 + i * 0.12, s = Math.sin(t * 1.5 + i) * 0.03, y = (i % 2) * 0.12; limb('#b8923a', x, y, x + s, y - 0.45, 0.04); blob('#e2bd52', x + s, y - 0.52, 0.055, 0.12, 5); } }
  function bush(col) { shadow(0.36); blob(shade(col, -0.1), 0.14, -0.2, 0.26, 0.22, 7); blob(col, -0.1, -0.26, 0.3, 0.26, 7, 0.3); eye(-0.15, -0.3, '#d8362a', 0.03); eye(0.05, -0.2, '#d8362a', 0.03); eye(0.2, -0.27, '#d8362a', 0.03); }
  function fence() { for (const y of [-0.42, -0.22]) limb('#8a6a42', -0.5, y, 0.5, y, 0.08); for (const x of [-0.38, 0, 0.38]) limb('#a07c4e', x, 0, x, -0.56, 0.11, 0.09); }
  function mushroom() { shadow(0.2); limb('#e6dcc4', 0, 0, 0, -0.2, 0.12); poly('#b8322a', -0.22, -0.18, -0.12, -0.36, 0.1, -0.38, 0.23, -0.18); eye(-0.05, -0.28, '#f6efd8', 0.03); eye(0.1, -0.25, '#f6efd8', 0.025); }
  function rock(col) { shadow(0.36); blob(col, 0, -0.17, 0.33, 0.24, 6, 0.3); blob(shade(col, 0.05), 0.24, -0.08, 0.15, 0.12, 5); }
  function grave(k) { shadow(0.3); poly('#5d5c68', -0.22, 0, -0.22, -0.5, -0.1, -0.64, 0.12, -0.64, 0.24, -0.5, 0.24, 0); poly('#83828e', -0.22, 0, -0.22, -0.5, -0.1, -0.64, 0.05, -0.64, 0.16, -0.48, 0.16, 0); poly('#4b4a55', -0.06, -0.52, 0, -0.52, 0, -0.2, -0.06, -0.2); poly('#4b4a55', -0.14, -0.43, 0.08, -0.43, 0.08, -0.37, -0.14, -0.37); }
  function pillar(col) { shadow(0.36); limb(shade(col, -0.1), 0, 0.02, 0, -0.14, 0.62); limb(col, 0, -0.12, 0, -1.25, 0.4, 0.36); limb(shade(col, 0.05), 0, -1.22, 0, -1.4, 0.6); }
  function candle(t) { shadow(0.16); limb('#e6dcc4', 0, 0, 0, -0.3, 0.11); flame(0, -0.3, 0.6, t); limb('#d5caae', 0.17, 0.05, 0.17, -0.14, 0.1); flame(0.17, -0.14, 0.5, t + 2); }
  function flame(x, y, s, t) { const f = Math.sin(t * 9 + x * 20) * 0.04; poly('#ff7a1a', x - 0.13 * s, y, x + 0.13 * s, y, x + f, y - 0.5 * s); poly('#ffe14a', x - 0.07 * s, y, x + 0.07 * s, y, x + f * 0.6, y - 0.28 * s); }
  function brazier(t) { shadow(0.26); limb('#2e2a36', 0, 0, 0, -0.5, 0.1); poly('#3e3948', -0.24, -0.66, 0.24, -0.66, 0.13, -0.46, -0.13, -0.46); flame(0, -0.64, 1.1, t); }
  function banner(t) { shadow(0.2); limb('#6a4726', 0, 0, 0, -1.5, 0.08); const s = Math.sin(t * 2) * 0.03; poly('#8c1f2c', 0, -1.45, 0.48, -1.42, 0.46 + s, -0.75, 0.24 + s, -0.88, 0.02, -0.72); poly('#eab52a', 0.24, -1.3, 0.34, -1.14, 0.24, -0.98, 0.14, -1.14); }
  function flag(t) {                                // marks the best run: gold, flying to the right
    const w = i => Math.sin(t * 4 - i * 1.6) * 0.04;
    shadow(0.16); limb('#6a4726', 0, 0, 0, -1.4, 0.08); blob('#ffe27a', 0, -1.42, 0.07, 0.07, 6);
    poly('#ffd23c', 0.03, -1.36, 0.36, -1.33 + w(1), 0.36, -0.93 + w(1), 0.03, -0.92); poly('#d99a1c', 0.36, -1.33 + w(1), 0.74, -1.36 + w(2), 0.58, -1.14 + w(2), 0.74, -0.94 + w(2), 0.36, -0.93 + w(1));
    poly('#7a1c12', 0.29, -1.29 + w(1), 0.35, -1.18 + w(1), 0.46, -1.17 + w(1), 0.38, -1.09 + w(1), 0.41, -0.98 + w(1), 0.29, -1.04 + w(1), 0.17, -0.98 + w(1), 0.2, -1.09 + w(1), 0.12, -1.17 + w(1), 0.23, -1.18 + w(1));
  }
  function bones() { limb('#d8cfb0', -0.2, 0, 0.15, -0.1, 0.06); limb('#c4ba98', -0.12, -0.12, 0.2, 0.02, 0.06); blob('#e2dac0', 0.02, -0.14, 0.11, 0.1, 7); eye(0.0, -0.14, '#1a1420', 0.022); eye(0.07, -0.14, '#1a1420', 0.022); }
  function spire() { shadow(0.4); poly('#33231f', 0, 0.06, 0.4, 0, 0.12, -1.15); poly('#6b514a', 0, 0.06, -0.36, 0, 0.12, -1.15); poly('#ff7a1a', 0.0, -0.1, 0.09, -0.4, 0.05, -0.62, 0.13, -0.38, 0.06, -0.05); }

  // ---- The title logo, in hand-set 7 by 8 pixel letters ----
  const GLYPHS = {
    P: '1111110 1100011 1100011 1111110 1100000 1100000 1100000 1100000', R: '1111110 1100011 1100011 1111110 1101100 1100110 1100011 1100011',
    O: '0111110 1100011 1100011 1100011 1100011 1100011 1100011 0111110', J: '0001111 0000011 0000011 0000011 0000011 1100011 1100011 0111110',
    E: '1111111 1100000 1100000 1111100 1100000 1100000 1100000 1111111', C: '0111110 1100011 1100000 1100000 1100000 1100000 1100011 0111110',
    T: '1111111 0011000 0011000 0011000 0011000 0011000 0011000 0011000', V: '1100011 1100011 1100011 1100011 0110110 0110110 0011100 0001000',
    A: '0011100 0110110 1100011 1100011 1111111 1100011 1100011 1100011', S: '0111110 1100011 1100000 0111110 0000011 0000011 1100011 0111110',
    U: '1100011 1100011 1100011 1100011 1100011 1100011 1100011 0111110' };
  const LOGO = { w: 244, h: 74 };
  function logo() {
    const word = (text, x, y, s, colors, side) => {
      const cells = [...text].flatMap((ch, i) => GLYPHS[ch].split(' ').flatMap((row, r) => [...row].map((on, k) => +on && [x + (i * 8 + k) * s, y + r * s, r]).filter(Boolean)));
      const each = (col, dx, dy, grow = 0) => { for (const [cx, cy, r] of cells) rect(col || colors[r], cx + dx - grow, cy + dy - grow, s + grow * 2, s + grow * 2); };
      for (let d = s + 1; d > 0; d--) each(d > s ? '#0b1a3d' : side, 0, d, 1);      // the solid edge below the letters
      each('#0b1a3d', 0, 0, 1); each('', 0, 0);
      for (const [cx, cy] of cells) if (!cells.some(q => q[0] === cx && q[1] === cy - s)) rect('#fffbe0', cx, cy, s, 1);   // light on every top edge
    };
    word('PROJECT', 67, 4, 2, Array(8).fill('#9fd0ff'), '#1f5fd0');
    word('VASCUAS', 12, 32, 4, ['#fff0a0', '#ffe45c', '#ffd23c', '#ffbe2c', '#ffa21f', '#f8821a', '#e85f18', '#d04416'], '#7a1c12');
  }

  // ---- Behind the logo: Nickenor at night. W and H are the canvas size in pixels, and t is 0 when motion is off. ----
  const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  function glow(x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function ridge(col, W, base, rise, step, seed, lit) {
    const pts = []; for (let i = -1; i * step <= W + step; i++) pts.push([i * step + (rnd(seed + i) - 0.5) * step * 0.6, base - (i & 1 ? 1 : 0.35) * rise * (0.6 + rnd(seed + i * 3.7) * 0.4)]);
    poly(col, -step, W * 4, ...pts.flat(), W + step, W * 4);
    if (lit) for (let i = 1; i < pts.length; i++) if (pts[i][1] < pts[i - 1][1]) poly(lit, pts[i][0], pts[i][1], pts[i][0] + step * 0.12, pts[i][1] + rise * 0.7, pts[i][0] - step * 0.3, pts[i][1] + rise * 0.5);
  }
  function flyingDragon(x, y, s, t) {               // a silhouette, facing right
    const f = Math.sin(t * 3.4), col = '#090714'; c.save(); c.translate(x, y - f * s * 0.05); c.scale(s, s);
    const wing = (x, tip, back) => poly(col, x + 0.12, 0, x + tip * 0.45, -0.42 * f - 0.14, x + tip, -0.66 * f - 0.06, x + tip * 0.75 + back * 0.3, -0.34 * f + 0.02, x + tip * 0.4 + back * 0.6, -0.26 * f + 0.05, x + back, -0.1 * f + 0.06, x - 0.14, 0.05);
    wing(0.1, 0.28, -0.12); wing(-0.02, -0.5, -0.4);
    poly(col, -0.32, 0, -0.1, -0.1, 0.16, -0.12, 0.32, -0.05, 0.26, 0.09, 0, 0.13, -0.2, 0.09); limb(col, 0.24, -0.01, 0.46, -0.13, 0.14, 0.08);
    poly(col, 0.42, -0.2, 0.66, -0.11, 0.62, -0.06, 0.43, -0.07); poly(col, 0.46, -0.16, 0.36, -0.27, 0.51, -0.19);
    poly(col, -0.26, 0, -0.62, 0.06 + f * 0.04, -0.86, -0.02 + f * 0.08, -0.6, 0.11 + f * 0.04, -0.22, 0.08); poly(col, -0.8, 0.01 + f * 0.07, -0.98, -0.09 + f * 0.08, -0.92, 0.07 + f * 0.08); c.restore();
  }
  function keep(x, y, s, t) {                       // the dragon's keep, standing on (x, y)
    const wall = '#1a1636', side = '#2b2552', tower = (dx, w, h) => {
      rect(wall, x + (dx - w / 2) * s, y - h * s, w * s, h * s + 2); rect(side, x + (dx - w / 2) * s, y - h * s, w * s * 0.3, h * s + 2);
      poly('#141029', x + (dx - w * 0.75) * s, y - h * s, x + dx * s, y - (h + w * 1.5) * s, x + (dx + w * 0.75) * s, y - h * s); };
    tower(-0.62, 0.3, 0.75); tower(0.6, 0.28, 0.9); rect(wall, x - 0.6 * s, y - 0.5 * s, 1.2 * s, 0.5 * s + 2);
    for (let i = 0; i < 6; i++) rect(wall, x + (-0.55 + i * 0.2) * s, y - 0.6 * s, 0.11 * s, 0.12 * s);
    tower(0.02, 0.42, 1.2);
    const lamp = (dx, dy, i) => rect(shade('#ffb347', Math.sin(t * 7 + i * 2) * 0.16), Math.round(x + dx * s) - 1, Math.round(y - dy * s), 2, 3);
    lamp(0.02, 1.02, 0); lamp(-0.62, 0.58, 1); lamp(0.6, 0.72, 2); lamp(-0.3, 0.32, 3); lamp(0.33, 0.32, 4); glow(x, y - 0.5 * s, s * 1.5, '255,150,60', 0.12);
  }
  function night(W, H, t) {
    const u = H * 0.105, px = v => v * W, py = v => v * H, small = Math.min(W, H);
    ['#04050d', '#070817', '#0b0b22', '#10102e', '#17143b', '#201a49', '#2c2257', '#3a2a63'].forEach((col, i, all) => rect(col, 0, Math.floor(i * py(0.76) / all.length), W, H));
    for (let i = 0; i < 90; i++) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * (0.4 + rnd(i) * 0.9) + i)); rect(i % 9 ? '#c9d4ff' : '#ffffff', Math.floor(rnd(i + 0.3) * W), Math.floor(rnd(i + 0.7) ** 1.3 * py(0.62)), i % 13 ? 1 : 2, i % 13 ? 1 : 2); }
    c.globalAlpha = 1;
    const mr = small * 0.105, mx = px(W > H ? 0.86 : 0.77), my = Math.max(py(0.115), mr * 1.35);
    glow(mx, my, mr * 3.2, '190,200,255', 0.28); blob('#e4e2cf', mx, my, mr, mr, 14);
    blob('#c9c6b2', mx - mr * 0.35, my + mr * 0.25, mr * 0.2, mr * 0.17, 7); blob('#c9c6b2', mx + mr * 0.3, my - mr * 0.3, mr * 0.15, mr * 0.13, 7); blob('#c9c6b2', mx + mr * 0.25, my + mr * 0.45, mr * 0.11, mr * 0.09, 6);
    const lap = 14, at = t ? (t + 4) % lap / 7 : 0.62;                        // Elvargo passes the moon every 14 seconds, the first time soon after the page opens
    if (at < 1.3) flyingDragon(mx + (at - 0.62) * (W + mr * 5), my + (at - 0.62) * mr * -1.2, mr * 1.25, t || 0.4);

    ridge('#1b1840', W, py(0.75), py(0.13), Math.max(26, W * 0.13), 3, '#262152');
    const kx = px(0.76), ky = py(0.655), ks = H * 0.085;
    poly('#15122f', kx - H * 0.3, py(0.8), kx - ks * 1.0, ky, kx + ks * 1.0, ky, kx + H * 0.27, py(0.8)); poly('#211c47', kx - H * 0.3, py(0.8), kx - ks * 1.0, ky, kx - ks * 0.35, ky, kx - ks * 0.9, py(0.8));
    keep(kx, ky + 1, ks, t);
    ridge('#100f29', W, py(0.8), py(0.055), Math.max(20, W * 0.09), 40);
    for (let x = -4, i = 0; x < W + 8; i++) { const h = H * (0.045 + rnd(i + 9) * 0.05), y = py(0.8) + rnd(i + 2) * 3; if (Math.abs(x - px(0.7)) > H * 0.05) for (let k = 0; k < 3; k++) poly(k ? '#0c1524' : '#0a1220', x, y - h * (0.5 + k * 0.25), x + h * (0.26 - k * 0.06), y - h * k * 0.24, x - h * (0.26 - k * 0.06), y - h * k * 0.24); x += h * (0.3 + rnd(i + 5) * 0.5); }

    // the near ground, and the road to the keep
    rect('#12222a', 0, py(0.795), W, H); rect('#0f1c22', 0, py(0.86), W, H);
    for (let i = 0; i < W / 5; i++) { const y = py(0.81 + rnd(i + 0.1) * 0.19), x = Math.floor(rnd(i + 0.6) * W); rect(i % 3 ? '#1b323a' : '#25444a', x, Math.floor(y), 1, 2 + (y > py(0.9) ? 1 : 0)); }
    const hx = px(W > H ? 0.24 : 0.27), hy = py(0.93), road = q => [hx + (px(0.7) - hx) * q + Math.sin(q * 5.2) * W * 0.05 * (1 - q), hy + 2 - (hy - py(0.797)) * q ** 0.75, u * 0.75 * (1 - q) ** 1.4 + 1];
    for (let i = -9; i < 28; i++) { const [ax, ay, aw] = i < 0 ? [hx + i * hx / 9, hy + 2, u * 0.75] : road(i / 28), [bx, by, bw] = i < 0 ? [ax + hx / 9, ay, aw] : road((i + 1) / 28); poly(i % 2 ? '#39324f' : '#352e4a', ax - 1, ay - aw * 0.4, bx + 1, by - bw * 0.4, bx + 1, by + bw * 0.45, ax - 1, ay + aw * 0.45); }

    // the next blue square
    const [sx, sy] = road(0.3), e = u * 0.46, beat = t ? Math.sin(t * 3) * 0.5 + 0.5 : 0.6;
    glow(sx, sy, u * (1.7 + beat * 0.4), '60,140,255', 0.45 + beat * 0.2);
    const tile = (k, col) => poly(col, sx - e * k * 0.8, sy - e * k * 0.42, sx + e * k * 1.05, sy - e * k * 0.42, sx + e * k * 0.8, sy + e * k * 0.42, sx - e * k * 1.05, sy + e * k * 0.42);
    tile(1.2, '#9fd0ff'); tile(0.95, shade('#1f6bff', beat * 0.25));

    for (const [q, k, i] of [[W > H ? 0.1 : 0.08, 1, 1], [W > H ? 0.52 : 0.62, 0.8, 2], [0.93, 0.95, 3]]) {      // torches by the road
      const x = px(q), y = py(0.9 + k * 0.03 - (i === 2 ? 0.05 : 0)), s = u * k, f = 1 + Math.sin(t * 9 + i * 3) * 0.07 + Math.sin(t * 23 + i) * 0.04;
      glow(x, y - s, Math.min(s * 2.1, W * 0.24) * f, '255,140,50', 0.36); glow(x, y, Math.min(s * 1.3, W * 0.15) * f, '255,140,50', 0.14);
      c.save(); c.translate(x, y); c.scale(s, s); limb('#5b3a1e', 0, 0, 0, -0.85, 0.11, 0.13); poly('#3b3036', -0.13, -0.96, 0.13, -0.96, 0.08, -0.78, -0.08, -0.78); flame(0, -0.92, 1.15, t + i); c.restore();
    }
    c.save(); c.translate(hx, hy); c.scale(u, u); hero(6, 6, { t, walk: 0, moving: false, hit: 0 }); c.restore();
  }

  // ---- The victory card: sunrise over Nickenor, S pixels wide and H tall, with the hero in their own gear. The bottom is left for the numbers. ----
  function triumph(S, H, weapon, armour) {
    const floor = S * 0.69;
    ['#2c2257', '#4a2d6b', '#743a72', '#a34a6c', '#cf6458', '#ea8a4a', '#f7b451', '#ffd873'].forEach((col, i, all) => rect(col, 0, Math.floor(i * S * 0.62 / all.length), S, S));
    glow(S / 2, S * 0.56, S * 0.5, '255,244,190', 0.75); blob('#fff3c0', S / 2, S * 0.56, S * 0.16, S * 0.16, 16);
    ridge('#8a4a68', S, S * 0.66, S * 0.12, S * 0.12, 3, '#a85c6c'); ridge('#5a3a5c', S, S * 0.69, S * 0.06, S * 0.09, 40);
    rect('#4f7a2c', 0, S * 0.665, S, S);
    for (let i = 0; i < 170; i++) rect(i % 3 ? '#5d8c35' : '#426826', Math.floor(rnd(i + 0.6) * S), Math.floor(S * 0.67 + rnd(i + 0.1) * S * 0.16), 2, 1 + i % 2);
    const at = (x, y, s, draw) => { c.save(); c.translate(x, y); c.scale(s, s); draw(); c.restore(); };
    at(S * 0.09, S * 0.7, S * 0.12, () => DECOR[1](0.1, 0)); at(S * 0.93, S * 0.7, S * 0.13, () => DECOR[1](0.1, 0));
    const e = S * 0.13; rect('#9fd0ff', S / 2 - e - 2, floor - e * 0.3 - 2, e * 2 + 4, e * 0.6 + 4); rect('#1f6bff', S / 2 - e, floor - e * 0.3, e * 2, e * 0.6);
    at(S / 2, floor, S * 0.205, () => hero(weapon, armour, { t: 0, walk: 0, moving: false, hit: 0 }));
    rect('#2b251d', 0, S * 0.8, S, H); rect('#7a6b56', 0, S * 0.8, S, 2);
    for (const q of [1, 2]) for (const y of [0.82, 0.95]) rect('#4a4034', Math.round(S * q / 3), Math.round(S * y), 1, Math.round(S * 0.1));
    c.save(); c.translate(Math.round((S - LOGO.w) / 2), 0); logo(); c.restore();
  }

  // ---- The intro: an office seen from the side. The floor is y = 0, and x0 to y1 is the part on screen. ----
  const NICK = { top: '#8fb4d8', legs: '#3c4256', boots: '#2a211c', tie: '#c0392b', hair: '#5a3a1e', glasses: '#111114', fat: 1 };
  const BOSS = { skin: '#d59a78', top: '#3b3f4d', legs: '#2c303c', jacket: 1, tie: '#7a1f2a', bald: '#b9b6ae' };
  const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  function windowPane(x) {
    rect('#6f6a5e', x - 0.85, -2.5, 1.7, 1.5); rect('#9cc7e0', x - 0.78, -2.43, 1.56, 1.36); poly('#b9dcec', x - 0.78, -2.43, x + 0.5, -2.43, x - 0.78, -1.5);
    for (let i = 0; i < 6; i++) {
      const h = 0.35 + (i * 37 % 11) / 14, bx = x - 0.78 + i * 0.26, col = i % 2 ? '#5f7388' : '#74889a';
      rect(col, bx, -1.07 - h, 0.26, h); rect(shade(col, -0.2), bx + 0.18, -1.07 - h, 0.08, h);
      for (let j = 0; j * 0.14 < h - 0.16; j++) if ((i * 5 + j * 3) % 4) rect('#f2d98a', bx + 0.05, -1.0 - h + j * 0.14, 0.05, 0.06);
    }
    rect('#6f6a5e', x - 0.03, -2.43, 0.06, 1.36); rect('#857f70', x - 0.92, -1.07, 1.84, 0.09);
  }
  function officePlant(t) { const s = Math.sin(t) * 0.015; for (let i = 0; i < 6; i++) { const q = -0.5 + i * 0.2; poly(shade('#3f7a3a', i % 2 ? 0.1 : -0.12), -0.05, -0.32, q + s, -0.98 + Math.abs(q) * 0.7, 0.06, -0.32); } poly('#a3562f', -0.2, -0.36, 0.2, -0.36, 0.14, 0, -0.14, 0); poly('#c06d40', -0.2, -0.36, 0.02, -0.36, 0, 0, -0.14, 0); }
  function cooler() { shadow(0.24); rect('#d8d6cc', -0.18, -0.75, 0.36, 0.75); rect('#b4b2a8', 0.06, -0.75, 0.12, 0.75); rect('#4f5a66', -0.1, -0.6, 0.2, 0.14); poly('#7fb6dc', -0.1, -0.75, -0.17, -0.85, -0.17, -1.2, 0.17, -1.2, 0.17, -0.85, 0.1, -0.75); poly('#a9d3ee', -0.1, -0.75, -0.17, -0.85, -0.17, -1.2, -0.04, -1.2, -0.04, -0.75); }
  function cabinet() { shadow(0.34); rect('#7d8478', -0.28, -1.05, 0.56, 1.05); rect('#646a60', 0.12, -1.05, 0.16, 1.05); for (const y of [-0.98, -0.65, -0.32]) { rect('#8f9689', -0.23, y, 0.33, 0.27); rect('#3e423b', -0.13, y + 0.1, 0.13, 0.04); } }
  function office(a) {
    const { x0, x1, y0, y1, t } = a, w = x1 - x0, from = Math.floor(x0), to = Math.ceil(x1);
    rect('#c9bd9f', x0, y0, w, -y0); rect('#a89b7e', x0, -0.75, w, 0.75); rect('#8a7d62', x0, -0.79, w, 0.06); rect('#5c5140', x0, -0.12, w, 0.12);
    if (y0 < -3.05) {                              // ceiling tiles and strip lights
      rect('#8f8a7e', x0, y0, w, -3.05 - y0);
      for (let y = -3.05; y > y0; y -= 0.55) rect('#7b766b', x0, y - 0.04, w, 0.04);
      for (let x = from; x <= to; x++) rect('#7b766b', x, y0, 0.04, -3.05 - y0);
    }
    for (let x = Math.floor(x0 / 2.3) * 2.3; x <= x1 + 1; x += 2.3) { rect('#5d594f', x - 0.6, -3.07, 1.2, 0.1); rect('#fff6d2', x - 0.55, -2.98, 1.1, 0.07); }
    rect('#59667a', x0, 0, w, y1);                 // carpet
    for (let x = from - 1; x <= to; x++) for (let y = 0; y < y1 / 0.45; y++) if ((x + y) & 1) rect('#526075', x, y * 0.45, 1, 0.45);
    rect('rgba(0,0,0,.22)', x0, 0, w, 0.07);
    for (let n = Math.floor(x0 / 4.6); n <= Math.ceil(x1 / 4.6); n++) windowPane(n * 4.6 - 0.95);
    // a sales chart going the wrong way
    rect('#6f6a5e', 0.7, -2.7, 1.5, 0.95); rect('#f1eee2', 0.76, -2.64, 1.38, 0.83);
    for (let i = 0; i < 5; i++) rect(['#3fa535', '#2f7dff', '#2f7dff', '#eab52a', '#c9302a'][i], 0.87 + i * 0.24, -1.9 - 0.6 + i * 0.11, 0.15, 0.6 - i * 0.11);
    const at = (x, draw) => { c.save(); c.translate(x, 0.04); draw(t); c.restore(); };
    at(-2.65, cooler); at(-3.7, cabinet); at(-4.35, cabinet); at(2.75, officePlant); at(3.6, cabinet); at(4.25, cabinet); at(-5.4, officePlant);
    // the boss sits behind the desk
    c.save(); c.translate(1.5, 0.06);
    poly('#26242b', 0.08, -1.12, 0.38, -1.16, 0.44, -0.4, 0.1, -0.4); poly('#3a3742', 0.08, -1.12, 0.2, -1.14, 0.24, -0.4, 0.1, -0.4); limb('#26242b', 0.24, -0.4, 0.24, 0, 0.1);
    c.scale(-1, 1); person(BOSS, { t, walk: 0, moving: false, hit: a.bossArm }); c.restore();
    c.save(); c.translate(0, 0.1);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0.5, -0.03, 1.6, 0.09);
    rect('#7a4f2c', 0.6, -0.56, 1.36, 0.56); rect('#8d5f37', 0.68, -0.48, 0.56, 0.4); rect('#8d5f37', 1.32, -0.48, 0.56, 0.4);
    rect('#a87443', 0.5, -0.65, 1.56, 0.1); rect('#5a381d', 0.5, -0.56, 1.56, 0.03);
    rect('#2b2d33', 1.78, -0.69, 0.26, 0.04); limb('#2b2d33', 1.93, -0.67, 1.93, -0.86, 0.06); poly('#3c3f47', 1.84, -1.18, 1.93, -1.2, 1.99, -0.8, 1.9, -0.78);
    rect('#efece0', 0.86, -0.68, 0.32, 0.03); rect('#dcd8c8', 0.9, -0.71, 0.3, 0.03);
    rect('#c9302a', 0.62, -0.79, 0.12, 0.14); rect('#8f1f1b', 0.7, -0.79, 0.04, 0.14); rect('#c9302a', 0.57, -0.76, 0.05, 0.03); rect('#c9302a', 0.57, -0.7, 0.05, 0.03); rect('#c9302a', 0.57, -0.76, 0.02, 0.09);
    c.restore();
    c.save(); c.translate(a.nickX, 0.16); c.scale(a.nickFace, 1); person(NICK, { t, walk: a.walk, moving: a.walking, hit: a.nickArm }); c.restore();
  }

  // ---- Loot, as icons one unit across around (0,0) ----
  function chicken() {
    for (const [x, y, r, s] of [[-0.17, 0.02, -0.5, 1], [0.2, 0.0, 0.45, 0.95], [0.02, 0.1, 0.05, 1.1]]) {
      c.save(); c.translate(x, y - 0.1); c.rotate(r); c.scale(s, s);
      poly('#8f4f16', -0.13, 0.24, -0.17, -0.02, -0.12, -0.27, 0.03, -0.35, 0.15, -0.24, 0.16, 0.05, 0.11, 0.25);
      poly('#e09a35', -0.1, 0.22, -0.14, -0.02, -0.09, -0.25, 0.03, -0.31, 0.06, 0, 0.02, 0.24); poly('#c4761f', 0.03, -0.31, 0.12, -0.22, 0.13, 0.05, 0.09, 0.22, 0.02, 0.24, 0.06, 0);
      for (const [i, j] of [[-0.06, -0.16], [-0.08, 0.02], [0.0, -0.06], [-0.03, 0.12]]) eye(i, j, '#ffd27a', 0.022);
      c.restore();
    }
    poly('#b3201b', -0.43, 0.14, 0.43, 0.14, 0.33, 0.44, -0.33, 0.44); poly('#d8433a', -0.43, 0.14, 0, 0.14, 0, 0.44, -0.33, 0.44);
    for (const x of [-0.26, 0.0, 0.24]) poly('#f3ecd8', x - 0.05, 0.14, x + 0.05, 0.14, x + 0.04 - x * 0.2, 0.44, x - 0.04 - x * 0.2, 0.44);
  }
  function ring() {
    c.lineWidth = 0.15; c.strokeStyle = '#8f6212'; c.beginPath(); c.ellipse(0, 0.14, 0.28, 0.27, 0, 0, 7); c.stroke();
    c.lineWidth = 0.09; c.strokeStyle = '#ffd23c'; c.beginPath(); c.ellipse(-0.01, 0.13, 0.28, 0.27, 0, 0, 7); c.stroke();
    c.lineWidth = 0.05; c.strokeStyle = '#fff3b0'; c.beginPath(); c.arc(-0.01, 0.13, 0.28, 2.6, 4); c.stroke();
    poly('#b8871c', -0.17, -0.12, 0.17, -0.12, 0.1, -0.02, -0.1, -0.02);
    poly('#7ff0a8', 0, -0.46, -0.2, -0.3, 0, -0.08); poly('#1fa35c', 0, -0.46, 0.2, -0.3, 0, -0.08); poly('#d5ffe4', 0, -0.46, -0.1, -0.31, 0.04, -0.29);
  }
  const LOOT = { chicken, ring, sword: () => excalibur(-0.27, 0.27, Math.PI / 4, 0.62, 0.17), armour: () => chest(LOOTED) };
  // Excalibur or Old God Armor falling to pieces. q runs from 0 to 1, around the middle of the item on the hero.
  function shatter(id, q) {
    const cols = id === 'sword' ? ['#ffffff', '#a9cdea', '#5fc4ff', '#ffe27a', '#c98f1c'] : ['#7a4fa8', '#4b2a6e', '#2f1a48', EYES, '#d9cdb2'];
    if (q < 0.18) { const r = 0.25 + q * 3; c.globalAlpha = 1 - q * 4; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; poly('#ffffff', Math.cos(a - 0.12) * 0.1, Math.sin(a - 0.12) * 0.1, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + 0.12) * 0.1, Math.sin(a + 0.12) * 0.1); } }
    c.globalAlpha = Math.min(1, (1 - q) * 3);
    for (let i = 0; i < 22; i++) {
      const a = rnd(i + 0.4) * Math.PI * 2, v = 0.5 + rnd(i + 0.8) * 0.9, along = rnd(i + 0.2) - 0.5, s = 0.07 + rnd(i + 0.6) * 0.09;
      const x = (id === 'sword' ? along * 0.55 : along * 0.4) + Math.cos(a) * v * q, y = (id === 'sword' ? -along * 0.8 : (rnd(i) - 0.5) * 0.7) + Math.sin(a) * v * q * 0.7 - q * 0.6 + q * q * 2.1;
      c.save(); c.translate(x, Math.min(y, 0.75)); c.rotate(a + q * (i % 2 ? 9 : -9)); poly(cols[i % 5], -s, s * 0.6, s * 0.2, -s, s, s * 0.5); c.restore();
    }
    c.globalAlpha = 1;
  }

  // Elvargo's shadow from straight above, flying right. One outline, so the shadow is one even shade.
  function dragonShadow(flap, alpha) {
    const w = 1 - flap * 0.16, half = [[2.05, 0.05], [1.95, 0.17], [1.62, 0.2], [1.42, 0.36], [1.45, 0.14], [0.95, 0.17], [0.72, 0.32], [0.95, 1.3 * w], [0.62, 2.35 * w], [0.2, 3.3 * w], [-0.12, 2.55 * w], [-0.62, 2.5 * w], [-0.4, 1.75 * w], [-0.85, 1.5 * w], [-0.42, 0.95 * w], [-0.62, 0.42], [-1.2, 0.17], [-2.1, 0.09 + flap * 0.03], [-2.45, 0.3], [-2.95, 0]];
    c.globalAlpha = alpha; poly('#07050c', ...half.flat(), ...half.slice(0, -1).reverse().flatMap(([x, y]) => [x, -y])); c.globalAlpha = 1;
  }
  function scorch(x, y, k) { c.globalAlpha = 0.8 * k; poly('#1c1210', x - 0.36, y - 0.02, x - 0.1, y - 0.24, x + 0.3, y - 0.18, x + 0.38, y + 0.08, x + 0.05, y + 0.24, x - 0.28, y + 0.16); c.globalAlpha = 1; }
  function inferno(x, y, s, t) {                    // one tongue of the fire carpet, standing on (x, y)
    const f = Math.sin(t * 11 + x * 7 + y * 5) * 0.09, g = Math.sin(t * 17 + x * 3) * 0.05;
    poly('#c62a12', x - 0.33 * s, y + 0.06, x + 0.33 * s, y + 0.06, x + 0.22 * s + f, y - 0.5 * s, x + f, y - (1.05 + g) * s, x - 0.2 * s + f * 0.5, y - 0.45 * s);
    poly('#ff7a1a', x - 0.24 * s, y + 0.05, x + 0.24 * s, y + 0.05, x + f * 0.8, y - (0.76 + g) * s); poly('#ffe14a', x - 0.13 * s, y + 0.04, x + 0.13 * s, y + 0.04, x + f * 0.5, y - 0.4 * s);
  }

  function heart(col = '#d8362a') { poly(shade(col, 0.1), 0, 0.42, -0.45, -0.05, -0.42, -0.3, -0.22, -0.42, 0, -0.24); poly(shade(col, -0.18), 0, 0.42, 0.45, -0.05, 0.42, -0.3, 0.22, -0.42, 0, -0.24); poly(shade(col, 0.5), -0.33, -0.12, -0.31, -0.26, -0.2, -0.31, -0.22, -0.2); }
  function chest(level) {
    if (level === LOOTED) for (const k of [-1, 1]) { poly('#d9cdb2', k * 0.3, -0.3, k * 0.5, -0.5, k * 0.45, -0.2); limb('#7a4fa8', k * 0.24, 0.1, k * 0.42, 0.22, 0.12, 0.08); limb('#7a4fa8', k * 0.42, 0.22, k * 0.36, 0.42, 0.08, 0.02); }
    const m = ARMOUR[level][1]; poly(shade(m, 0.12), 0, -0.36, -0.2, -0.42, -0.46, -0.28, -0.36, -0.05, -0.27, -0.1, -0.24, 0.42, 0, 0.42); poly(shade(m, -0.18), 0, -0.36, 0.2, -0.42, 0.46, -0.28, 0.36, -0.05, 0.27, -0.1, 0.24, 0.42, 0, 0.42); poly(shade(m, 0.35), -0.16, -0.18, -0.03, -0.14, -0.03, 0, -0.16, -0.05); if (level === ELDER) { poly(GILT, -0.24, 0.3, 0.24, 0.3, 0.24, 0.42, -0.24, 0.42); poly(GILT, -0.2, -0.42, 0, -0.36, 0.2, -0.42, 0, -0.24); }
    if (level === LOOTED) { blob('#1a1026', 0, 0.06, 0.2, 0.15, 9); blob(EYES, 0, 0.06, 0.15, 0.1, 9); poly('#10220d', 0, -0.05, 0.035, 0.06, 0, 0.17, -0.035, 0.06); }
  }

  return { use: ctx => { c = ctx; }, shade, poly, blob, shadow, hero, office, logo, LOGO, night, triumph, sword, heart, chest, charred, LOOT, LOOTED, shatter, dragonShadow, scorch, inferno, flag, AREAS, DECOR, WEAPONS, ARMOUR, ELDER, GILT };
})();
