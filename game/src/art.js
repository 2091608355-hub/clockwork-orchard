'use strict';
/* All artwork for The Clockwork Orchard is drawn in code as SVG:
   a layered orchard backdrop, mechanical fruit enemies, the gardener
   automaton hero, and a small stroke-icon set for cards and intents.
   No image files, no external assets. */

/* ---------- small stroke icons (24x24 viewBox) ---------- */
const ICON_PATHS = {
  shears: 'M6 4l12 13M18 4L6 17M5 20a2.4 2.4 0 1 0 0-4.8A2.4 2.4 0 0 0 5 20zM19 20a2.4 2.4 0 1 0 0-4.8A2.4 2.4 0 0 0 19 20z',
  bark: 'M7 3v18M12 3v18M17 3v18M7 8c2 1 3-1 5 0M12 15c2 1 3-1 5 0',
  saw: 'M3 15l14-9 4 4-13 8H5zM7 18l1.5 1.5M11 16l1.5 1.5M15 14l1.5 1.5',
  seed: 'M12 21c-4-3-6-7-6-11 4 0 8 2 10 6-1 3-2 4-4 5zM12 21c0-6 2-10 6-13',
  nettle: 'M12 21V9M12 13c-4 0-6-2-7-6 4 0 6 2 7 6zM12 11c4 0 6-2 7-6-4 0-6 2-7 6z',
  spade: 'M14 3l7 7M17 6l-6.5 6.5M11 9c-3 1-6 5-7 10 5-1 9-4 10-7z',
  sprout: 'M12 21v-8M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-6 7-6 0 4-3 6-7 6z',
  bee: 'M8 10a5 6 0 1 0 8 0 5 6 0 1 0-8 0M9 8l6 8M15 8l-6 8M7 5C5 3 3 3 2 4M17 5c2-2 4-2 5-1',
  hedge: 'M4 20v-6a4 4 0 0 1 4-4 5 5 0 0 1 8 0 4 4 0 0 1 4 4v6zM4 20h16',
  mulch: 'M3 18c3-2 6-2 9 0s6 2 9 0M3 13c3-2 6-2 9 0s6 2 9 0M8 9c1-2 3-3 4-3s3 1 4 3',
  roots: 'M12 3v7M12 10c-4 2-6 5-7 10M12 10c0 4 0 7-1 11M12 10c4 2 6 5 7 10M12 10c-2 3-2 6-4 9M12 10c2 3 2 6 4 9',
  can: 'M7 10h9v9H7zM16 12l5-4M21 8l-1 4M9 10c0-3 2-5 5-5',
  compost: 'M5 9h14l-2 12H7zM4 9h16M9 5c1-1 5-1 6 0',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2',
  graft: 'M12 21v-9M12 12c-3 0-5-2-5-5 3 0 5 2 5 5zM12 12c3 0 5-2 5-5-3 0-5 2-5 5zM8 17h8',
  mist: 'M7 4h6v4l2 3v9H6v-9l1-3zM10 4v4M18 8h3M18 12h3M17 16h3',
  chainsaw: 'M3 9h7l10 5-2 4-9-3H3zM6 12h2M13 13l4 2M5 9V6h5v3',
  vine: 'M5 21C5 13 9 9 12 6c2-2 5-3 7-3 0 4-2 7-5 8-3 1-5 4-5 10M14 11c2 0 4 1 5 3-2 1-4 0-5-3z',
  rain: 'M7 15h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 9.5 3.6 3.6 0 0 0 7 15zM8.5 18.5l-1 2.5M13 18.5l-1 2.5M17.5 18.5l-1 2.5',
  bag: 'M7 8h10l1 13H6zM9 8c0-3 6-3 6 0M9 14h6',
  shield: 'M12 3l7 3v6c0 5-3 7-7 9-4-2-7-4-7-9V6z',
  bramble: 'M4 20c4-8 12-8 16-14M6 15l-2-4M11 12l-1-5M16 9l1-5M9 17l-4 1M14 14l-1 5',
  pipes: 'M4 20V9a3 3 0 0 1 3-3h13M4 14h9a3 3 0 0 1 3 3v3M17 3v3M20 3v3',
  spring: 'M7 3h10M8 3c6 3-6 5 0 8s-6 5 0 8M7 21h10M16 3c-6 3 6 5 0 8s6 5 0 8',
  blossom: 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0M12 12a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M12 12a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0',
  pumpkin: 'M12 7c-5-2-9 2-9 7s4 8 9 7c5 1 9-2 9-7s-4-9-9-7zM12 7c-2 4-2 10 0 14M12 7c2 4 2 10 0 14M12 7c0-2 1-3 3-4',
  seasons: 'M12 21a9 9 0 1 1 9-9M21 3v6h-6M12 8v4l3 3',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  heart: 'M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z',
  bloom: 'M12 21v-7M12 14c-4 1-7-1-8-5 4-1 7 1 8 5zM12 14c4 1 7-1 8-5-4-1-7 1-8 5zM12 14c-2-3-2-7 0-10 2 3 2 7 0 10z',
  apple: 'M12 8c-4-3-9 0-9 5 0 5 4 8 6 8 1 0 2-1 3-1s2 1 3 1c2 0 6-3 6-8 0-5-5-8-9-5zM12 8c0-3 2-5 5-5 0 3-2 5-5 5z',
  stone: 'M4 18l4-11h8l4 11zM8 7l4 6 4-6',
  vial: 'M10 3h4M11 3v5l-3 4v9h8v-9l-3-4V3M8 15h8',
  glove: 'M8 21v-8a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v6c2-1 4 0 4 2 0 4-3 7-7 7z',
  glass: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9',
  sword: 'M5 19L17 7M14 4l6 6-3 1-4-4zM5 19l-2 2M7 15l2 2',
  up: 'M12 20V6M6 11l6-6 6 6',
  down: 'M12 4v14M6 13l6 6 6-6',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v10M15 9.5c-.6-1-5.4-1-5.4 1 0 2.6 6 1.4 6 4 0 2-5 2-6 .5',
  drop: 'M12 3c3 4 6 7.5 6 11a6 6 0 1 1-12 0c0-3.5 3-7 6-11z',
  skull: 'M6 18v-6a6 6 0 1 1 12 0v6l-3 2v-3h-6v3zM9.5 13h.01M14.5 13h.01',
  campfire: 'M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-5 1 1 2 1 2-1 0-1 0-2 1-3zM4 21l16-3M20 21L4 18',
  shop: 'M4 9l1-5h14l1 5M4 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M5 12v9h14v-9M9 21v-5h6v5',
  chest: 'M3 10h18v10H3zM3 10c0-4 4-6 9-6s9 2 9 6M10 10h4v5h-4z',
  question: 'M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.8.3-.9 1-.9 1.7M12 17h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  crown: 'M3 18l-1-9 6 4 4-7 4 7 6-4-1 9zM4 21h16',
  potion: 'M10 3h4M11 3v4l-4 5a5.5 5.5 0 1 0 10 0l-4-5V3M8 15h8',
  deck: 'M7 4h11v16H7zM4 7v13h3M10 9h5M10 13h5',
};
function iconSvg(name, size, color) {
  const d = ICON_PATHS[name] || ICON_PATHS.gear;
  return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' +
    (color || 'currentColor') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
}

/* A gear outline path centered at (cx, cy) - used in bellies and the sky. */
function gearPath(cx, cy, rOuter, rInner, teeth) {
  let d = '';
  const steps = teeth * 2;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    const x = (cx + Math.cos(a) * r).toFixed(1);
    const y = (cy + Math.sin(a) * r).toFixed(1);
    d += (i === 0 ? 'M' : 'L') + x + ' ' + y;
  }
  return d + 'Z';
}
function gearSvg(cx, cy, r, fill, cls) {
  return '<g class="' + (cls || '') + '"><path d="' + gearPath(cx, cy, r, r * 0.8, 9) + '" fill="' + fill + '"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.34) + '" fill="rgba(20,16,10,0.55)"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.15) + '" fill="#f2cd7e"/></g>';
}

/* ---------- layered orchard backdrop (1280x800, sliced to cover) ---------- */
function orchardBackdropSvg() {
  let fruit = '';
  let seed = 1234567;
  const rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const fruitColors = ['#ffb347', '#ff7a6b', '#ffd97a', '#c39bd3', '#9be15d'];
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * 1280), y = 240 + Math.floor(rnd() * 330);
    const r = 3 + rnd() * 5;
    fruit += '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 2.6).toFixed(1) + '" fill="' + fruitColors[i % 5] + '" opacity="0.16"/>' +
             '<circle cx="' + x + '" cy="' + y + '" r="' + r.toFixed(1) + '" fill="' + fruitColors[i % 5] + '" opacity="0.9"/>';
  }
  let trees = '';
  for (let row = 0; row < 3; row++) {
    const baseY = 470 + row * 78;
    const dark = ['#274435', '#1d3529', '#14261d'][row];
    const canopyR = 62 + row * 26;
    for (let i = 0; i < 9; i++) {
      const x = -40 + i * 160 + (row % 2) * 70;
      trees += '<rect x="' + (x - 7) + '" y="' + (baseY - 60) + '" width="14" height="72" rx="6" fill="' + dark + '"/>' +
        '<circle cx="' + x + '" cy="' + (baseY - 86) + '" r="' + canopyR + '" fill="' + dark + '"/>' +
        '<circle cx="' + (x - canopyR * 0.62) + '" cy="' + (baseY - 56) + '" r="' + (canopyR * 0.62) + '" fill="' + dark + '"/>' +
        '<circle cx="' + (x + canopyR * 0.62) + '" cy="' + (baseY - 56) + '" r="' + (canopyR * 0.62) + '" fill="' + dark + '"/>';
    }
  }
  let stars = '';
  for (let i = 0; i < 70; i++) {
    stars += '<circle cx="' + Math.floor(rnd() * 1280) + '" cy="' + Math.floor(rnd() * 240) +
      '" r="' + (0.8 + rnd() * 1.6).toFixed(1) + '" fill="#ffe9c4" opacity="' + (0.35 + rnd() * 0.6).toFixed(2) + '"/>';
  }
  return '<svg class="backdrop" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#1c2a4a"/><stop offset="0.45" stop-color="#4a3560"/>' +
    '<stop offset="0.72" stop-color="#b05a4a"/><stop offset="1" stop-color="#e8975a"/></linearGradient>' +
    '<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#2c4a33"/><stop offset="1" stop-color="#101f16"/></linearGradient></defs>' +
    '<rect width="1280" height="800" fill="url(#sky)"/>' + stars +
    '<circle cx="1060" cy="128" r="58" fill="#ffe3ae" opacity="0.95"/>' +
    '<circle cx="1060" cy="128" r="86" fill="#ffcf87" opacity="0.22"/>' +
    gearSvg(150, 120, 92, 'rgba(24,20,38,0.55)', 'gear-spin-slow') +
    gearSvg(290, 66, 46, 'rgba(24,20,38,0.45)', 'gear-spin-rev') +
    gearSvg(1190, 300, 70, 'rgba(24,20,38,0.4)', 'gear-spin-slow') +
    '<path d="M0 470 Q 320 410 640 455 T 1280 440 V800 H0 Z" fill="url(#ground)"/>' +
    trees + fruit +
    '<path d="M470 800 Q 600 640 640 560 Q 690 640 830 800 Z" fill="#3a2e22" opacity="0.85"/>' +
    '<rect width="1280" height="800" fill="rgba(10,10,24,0.18)"/></svg>';
}

/* ---------- enemy sprites ---------- */
function enemyEyes(cx, cy, gap, angry) {
  const brow = angry ? 7 : 2;
  return '<circle cx="' + (cx - gap) + '" cy="' + cy + '" r="10" fill="#fff7e0"/>' +
    '<circle cx="' + (cx + gap) + '" cy="' + cy + '" r="10" fill="#fff7e0"/>' +
    '<circle cx="' + (cx - gap) + '" cy="' + (cy + 1) + '" r="5" fill="#241a12"/>' +
    '<circle cx="' + (cx + gap) + '" cy="' + (cy + 1) + '" r="5" fill="#241a12"/>' +
    '<circle cx="' + (cx - gap + 2) + '" cy="' + (cy - 2) + '" r="1.8" fill="#fff"/>' +
    '<circle cx="' + (cx + gap + 2) + '" cy="' + (cy - 2) + '" r="1.8" fill="#fff"/>' +
    '<path d="M' + (cx - gap - 11) + ' ' + (cy - 13) + ' L' + (cx - gap + 10) + ' ' + (cy - 13 + brow) +
    ' M' + (cx + gap + 11) + ' ' + (cy - 13) + ' L' + (cx + gap - 10) + ' ' + (cy - 13 + brow) +
    '" stroke="#241a12" stroke-width="4.5" stroke-linecap="round"/>';
}
function enemyMouth(cx, cy, w) {
  let teeth = '';
  for (let i = 0; i < 4; i++) {
    const x = cx - w / 2 + (i + 0.5) * (w / 4);
    teeth += '<path d="M' + (x - 4) + ' ' + cy + ' L' + (x + 4) + ' ' + cy + ' L' + x + ' ' + (cy + 8) + ' Z" fill="#fff7e0"/>';
  }
  return '<rect x="' + (cx - w / 2) + '" y="' + cy + '" width="' + w + '" height="13" rx="6" fill="#3a1f1f"/>' + teeth;
}
function rivets(cx, cy, r, color) {
  let out = '';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    out += '<circle cx="' + (cx + Math.cos(a) * r).toFixed(1) + '" cy="' + (cy + Math.sin(a) * r).toFixed(1) +
      '" r="3" fill="' + color + '" opacity="0.75"/>';
  }
  return out;
}
function enemyBodyShape(shape, body, belly, leaf) {
  switch (shape) {
    case 'apple': case 'peach': case 'plum':
      return '<path d="M100 52 C 84 36 52 40 44 70 C 36 100 54 146 78 152 C 88 154 94 150 100 150 C 106 150 112 154 122 152 C 146 146 164 100 156 70 C 148 40 116 36 100 52 Z" fill="' + body + '"/>' +
        (shape !== 'apple' ? '<path d="M100 54 C 92 86 92 118 100 148" stroke="rgba(0,0,0,0.22)" stroke-width="5" fill="none"/>' : '') +
        '<ellipse cx="72" cy="76" rx="14" ry="24" fill="#ffffff" opacity="0.18" transform="rotate(-18 72 76)"/>';
    case 'pear':
      return '<path d="M100 34 C 116 34 122 52 128 72 C 150 88 158 112 150 132 C 142 150 122 156 100 156 C 78 156 58 150 50 132 C 42 112 50 88 72 72 C 78 52 84 34 100 34 Z" fill="' + body + '"/>' +
        '<ellipse cx="76" cy="104" rx="12" ry="22" fill="#ffffff" opacity="0.2" transform="rotate(-14 76 104)"/>';
    case 'lemon':
      return '<path d="M34 100 C 50 62 84 46 104 50 C 134 44 160 66 166 96 C 172 126 146 152 112 154 C 76 156 44 134 34 100 Z" fill="' + body + '"/>' +
        '<circle cx="38" cy="98" r="9" fill="' + body + '"/><circle cx="164" cy="98" r="9" fill="' + body + '"/>' +
        '<ellipse cx="76" cy="80" rx="16" ry="10" fill="#ffffff" opacity="0.28" transform="rotate(-24 76 80)"/>';
    case 'grapes': {
      let circles = '';
      const rows = [[100, 52], [78, 74], [122, 74], [64, 100], [100, 100], [136, 100], [82, 126], [118, 126], [100, 148]];
      for (const p of rows) {
        circles += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="24" fill="' + body + '"/>' +
          '<circle cx="' + (p[0] - 7) + '" cy="' + (p[1] - 8) + '" r="6" fill="#ffffff" opacity="0.28"/>';
      }
      return circles;
    }
    case 'cherries':
      return '<path d="M66 92 C 76 58 96 40 124 34 M134 92 C 130 62 126 46 124 34" stroke="#5a3d22" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<circle cx="64" cy="118" r="38" fill="' + body + '"/><circle cx="136" cy="118" r="38" fill="' + body + '"/>' +
        '<circle cx="50" cy="104" r="9" fill="#ffffff" opacity="0.3"/><circle cx="122" cy="104" r="9" fill="#ffffff" opacity="0.3"/>';
    case 'melon':
      return '<ellipse cx="100" cy="104" rx="68" ry="54" fill="' + body + '"/>' +
        '<path d="M62 58 C 48 92 48 118 62 150 M100 50 C 92 88 92 122 100 158 M138 58 C 152 92 152 118 138 150" stroke="rgba(16,60,34,0.55)" stroke-width="7" fill="none"/>' +
        '<ellipse cx="70" cy="78" rx="16" ry="9" fill="#ffffff" opacity="0.2" transform="rotate(-20 70 78)"/>';
    case 'tree':
      return '<path d="M84 158 L90 96 L110 96 L116 158 Z" fill="' + body + '"/>' +
        '<path d="M90 104 L52 72 M110 104 L150 68" stroke="' + body + '" stroke-width="13" stroke-linecap="round"/>' +
        '<circle cx="100" cy="58" r="44" fill="' + leaf + '"/><circle cx="62" cy="76" r="28" fill="' + leaf + '"/>' +
        '<circle cx="138" cy="76" r="28" fill="' + leaf + '"/>' +
        '<circle cx="82" cy="48" r="6" fill="#ffb347"/><circle cx="118" cy="66" r="6" fill="#ff7a6b"/><circle cx="100" cy="34" r="6" fill="#ffd97a"/>';
    case 'hive':
      return '<path d="M100 36 C 132 36 148 62 148 92 C 148 128 128 154 100 154 C 72 154 52 128 52 92 C 52 62 68 36 100 36 Z" fill="' + body + '"/>' +
        '<path d="M54 78 Q100 94 146 78 M52 104 Q100 120 148 104 M58 128 Q100 142 142 128" stroke="rgba(120,72,16,0.6)" stroke-width="8" fill="none"/>' +
        '<ellipse cx="40" cy="70" rx="22" ry="11" fill="#ffffff" opacity="0.55" transform="rotate(-32 40 70)"/>' +
        '<ellipse cx="160" cy="70" rx="22" ry="11" fill="#ffffff" opacity="0.55" transform="rotate(32 160 70)"/>';
    case 'mother':
      return '<path d="M78 168 L88 92 L112 92 L122 168 Z" fill="#5a3d2a"/>' +
        '<path d="M88 104 L40 66 M112 104 L162 60 M92 88 L58 44 M108 88 L144 40" stroke="#5a3d2a" stroke-width="14" stroke-linecap="round"/>' +
        '<circle cx="100" cy="52" r="50" fill="' + leaf + '"/><circle cx="54" cy="72" r="32" fill="' + leaf + '"/>' +
        '<circle cx="146" cy="72" r="32" fill="' + leaf + '"/><circle cx="100" cy="30" r="30" fill="#3d7d4c"/>' +
        '<circle cx="70" cy="44" r="7" fill="#ffb347"/><circle cx="128" cy="52" r="7" fill="#ff7a6b"/>' +
        '<circle cx="100" cy="72" r="8" fill="#ffd97a"/><circle cx="52" cy="84" r="6" fill="#c39bd3"/><circle cx="150" cy="88" r="6" fill="#ffb347"/>';
    default:
      return '<circle cx="100" cy="100" r="58" fill="' + body + '"/>';
  }
}
function enemySpriteSvg(enemy) {
  const art = enemy.def.art;
  const shape = art.shape;
  const big = enemy.def.boss || enemy.def.elite;
  let extra = '';
  if (shape === 'tree') {
    extra = '<g class="gear-spin"><path d="' + gearPath(158, 128, 30, 24, 12) + '" fill="#c8ccd4"/></g>' +
      '<circle cx="158" cy="128" r="8" fill="#5a3d22"/>';
  }
  if (shape === 'mother') {
    extra = '<circle cx="100" cy="122" r="21" fill="#ff5a6e"/><circle cx="100" cy="122" r="30" fill="#ff5a6e" opacity="0.25"/>' +
      '<path d="M100 136 C 88 124 84 114 90 106 C 95 100 100 104 100 108 C 100 104 105 100 110 106 C 116 114 112 124 100 136 Z" fill="#ffe3ae"/>' +
      gearSvg(52, 140, 17, '#8a6a3a', 'gear-spin') + gearSvg(150, 142, 14, '#8a6a3a', 'gear-spin-rev');
  }
  if (shape === 'hive') {
    extra = '<path d="M78 40 L86 22 L96 34 L104 20 L112 34 L122 24 L124 42 Z" fill="#f2cd7e" stroke="#b9822e" stroke-width="2"/>';
  }
  const faceY = shape === 'mother' ? 96 : (shape === 'tree' ? 118 : (shape === 'cherries' ? 112 : 92));
  const faceGap = shape === 'cherries' ? 36 : 21;
  const stemLeaf = (shape === 'tree' || shape === 'mother' || shape === 'hive' || shape === 'cherries') ? '' :
    '<path d="M100 50 C 100 38 104 30 112 24" stroke="#5a3d22" stroke-width="7" fill="none" stroke-linecap="round"/>' +
    '<path d="M112 24 C 126 12 144 14 150 16 C 148 30 132 40 116 34 Z" fill="' + art.leaf + '"/>';
  const bellyGear = (shape === 'mother' || shape === 'grapes' || shape === 'cherries') ? '' :
    gearSvg(100, shape === 'tree' ? 140 : 128, big ? 17 : 15, 'rgba(30,22,14,0.5)', 'gear-spin');
  return '<svg class="sprite" viewBox="0 0 200 190" aria-label="' + enemy.name + '">' +
    '<ellipse cx="100" cy="176" rx="56" ry="10" fill="rgba(0,0,0,0.35)"/>' +
    '<path d="M78 152 v16 M122 152 v16" stroke="#4a3626" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M64 170 h28 M108 170 h28" stroke="#33251a" stroke-width="9" stroke-linecap="round"/>' +
    enemyBodyShape(shape, art.body, art.belly, art.leaf) + stemLeaf +
    rivets(100, 102, 52, '#2c1e12') + bellyGear + extra +
    enemyEyes(100, faceY, faceGap, true) + enemyMouth(100, faceY + 18, 40) + '</svg>';
}

/* ---------- the gardener automaton hero ---------- */
function heroSpriteSvg() {
  return '<svg class="sprite" viewBox="0 0 200 190" aria-label="The Gardener">' +
    '<ellipse cx="100" cy="176" rx="52" ry="10" fill="rgba(0,0,0,0.35)"/>' +
    '<path d="M82 140 v30 M118 140 v30" stroke="#3d5a45" stroke-width="15" stroke-linecap="round"/>' +
    '<path d="M66 172 h30 M106 172 h30" stroke="#2c1e12" stroke-width="10" stroke-linecap="round"/>' +
    '<path d="M62 84 h76 l6 62 a8 8 0 0 1-8 9 H64 a8 8 0 0 1-8-9 Z" fill="#4d7a52"/>' +
    '<rect x="62" y="84" width="76" height="16" fill="#c9963c"/>' +
    gearSvg(100, 122, 19, '#e8b04b', 'gear-spin') +
    '<path d="M62 92 C 40 100 30 118 32 134" stroke="#b9822e" stroke-width="13" fill="none" stroke-linecap="round"/>' +
    '<path d="M138 92 C 160 84 170 68 168 52" stroke="#b9822e" stroke-width="13" fill="none" stroke-linecap="round"/>' +
    '<g transform="rotate(24 170 44)"><path d="M158 30 l22 24 M180 30 l-22 24" stroke="#d7dce4" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="156" cy="60" r="6" fill="none" stroke="#c73e3a" stroke-width="4"/>' +
    '<circle cx="182" cy="60" r="6" fill="none" stroke="#c73e3a" stroke-width="4"/></g>' +
    '<path d="M18 128 h26 v24 H18z M44 132 l14-8" stroke="#7a9e57" stroke-width="6" fill="#5d8a4a"/>' +
    '<circle cx="100" cy="56" r="34" fill="#d9a45a"/>' +
    '<circle cx="100" cy="56" r="34" fill="none" stroke="#8a5f24" stroke-width="3"/>' +
    '<ellipse cx="100" cy="30" rx="52" ry="11" fill="#7a9e3f"/>' +
    '<path d="M72 30 a28 20 0 0 1 56 0 Z" fill="#8fb84f"/>' +
    '<path d="M100 10 c2-6 8-8 12-8 0 6-4 10-12 8z" fill="#4d9e57"/>' +
    '<circle cx="87" cy="56" r="7" fill="#17301f"/><circle cx="113" cy="56" r="7" fill="#17301f"/>' +
    '<circle cx="89" cy="53" r="2.4" fill="#b8ffd0"/><circle cx="115" cy="53" r="2.4" fill="#b8ffd0"/>' +
    '<path d="M88 72 Q100 80 112 72" stroke="#5a3d1a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<circle cx="74" cy="68" r="6" fill="#e58a5a" opacity="0.65"/><circle cx="126" cy="68" r="6" fill="#e58a5a" opacity="0.65"/>' +
    gearSvg(64, 56, 10, '#b9822e', '') + gearSvg(136, 56, 10, '#b9822e', '') +
    '</svg>';
}
