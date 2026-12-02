'use strict';
/* Сказочная карта (SVG 1600×900) и шесть символов-подсказок. Рисуется кодом — картинки не нужны. */

/* ---------- символы ---------- */
function symbolSVG(kind, size) {
  const s = size || 100;
  const wrap = (inner, defs) => `<svg viewBox="0 0 100 100" width="${s}" height="${s}" class="sym">${defs ? '<defs>' + defs + '</defs>' : ''}${inner}</svg>`;
  if (kind === 'snowflake') {
    let arms = '';
    for (let i = 0; i < 6; i++) {
      arms += `<g transform="rotate(${i * 60} 50 50)"><line x1="50" y1="50" x2="50" y2="8"/><line x1="50" y1="22" x2="40" y2="13"/><line x1="50" y1="22" x2="60" y2="13"/><line x1="50" y1="34" x2="42" y2="27"/><line x1="50" y1="34" x2="58" y2="27"/></g>`;
    }
    return wrap(`<g stroke="#6f8fbf" stroke-width="5.5" stroke-linecap="round" fill="none">${arms}</g><circle cx="50" cy="50" r="6" fill="#e9f2ff" stroke="#7f9bc2" stroke-width="2"/>`,
      `<linearGradient id="sv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef5ff"/><stop offset=".5" stop-color="#9fb8da"/><stop offset="1" stop-color="#5f7fae"/></linearGradient>`);
  }
  if (kind === 'tulip') {
    return wrap(`<path d="M50 92 C50 75 50 62 50 52" stroke="#3f7a3a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M50 78 C38 72 30 62 30 52 C40 56 47 64 50 72Z" fill="#4f8f46"/><path d="M50 82 C62 76 70 66 71 56 C61 60 53 68 50 76Z" fill="#4f8f46"/>
      <path d="M50 56 C34 54 28 38 31 20 C38 28 44 30 50 22 C56 30 62 28 69 20 C72 38 66 54 50 56Z" fill="url(#tg)" stroke="#9a6a08" stroke-width="2.2"/>
      <path d="M50 22 C46 34 46 46 50 56 C54 46 54 34 50 22Z" fill="#c9312b" opacity=".85"/>`,
      `<linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#d79a14"/></linearGradient>`);
  }
  if (kind === 'rhomb') {
    return wrap(`<path d="M50 6 L94 50 L50 94 L6 50Z" fill="#d62b22"/><path d="M50 20 L80 50 L50 80 L20 50Z" fill="#fff6ea"/>
      <path d="M50 31 L69 50 L50 69 L31 50Z" fill="#d62b22"/><path d="M50 42 L58 50 L50 58 L42 50Z" fill="#f2b632"/>
      <g fill="#d62b22"><rect x="47" y="0" width="6" height="6"/><rect x="47" y="94" width="6" height="6"/><rect x="0" y="47" width="6" height="6"/><rect x="94" y="47" width="6" height="6"/></g>`);
  }
  if (kind === 'ribbon') {
    return wrap(`<path d="M6 40 C22 26 34 54 50 40 C66 26 78 54 94 40 L94 60 C78 74 66 46 50 60 C34 74 22 46 6 60Z" fill="#8a1f33" stroke="#5e1222" stroke-width="2"/>
      <path d="M10 50 C24 40 34 60 50 50 C66 40 76 60 90 50" stroke="#e6b63c" stroke-width="3" fill="none" stroke-dasharray="6 4"/>`);
  }
  if (kind === 'snow') {
    return wrap(`<ellipse cx="50" cy="80" rx="44" ry="14" fill="#ffffff" stroke="#b8cde6" stroke-width="2"/>
      <g fill="#6f8db5"><ellipse cx="38" cy="78" rx="5" ry="8" transform="rotate(-15 38 78)"/><ellipse cx="60" cy="70" rx="5" ry="8" transform="rotate(-15 60 70)"/></g>
      <g stroke="#7f9bc2" stroke-width="3.5" stroke-linecap="round"><line x1="50" y1="12" x2="50" y2="52"/><line x1="33" y1="22" x2="67" y2="42"/><line x1="33" y1="42" x2="67" y2="22"/></g>
      <g fill="#fff" stroke="#b8cde6"><circle cx="18" cy="24" r="4"/><circle cx="84" cy="18" r="3"/><circle cx="82" cy="46" r="4"/><circle cx="14" cy="52" r="3"/></g>`);
  }
  if (kind === 'card') {
    return wrap(`<rect x="8" y="22" width="84" height="58" rx="5" fill="#fffaf0" stroke="#c0392b" stroke-width="3"/>
      <path d="M8 26 L50 56 L92 26" fill="none" stroke="#c0392b" stroke-width="3"/>
      <g fill="#c0392b"><rect x="12" y="74" width="6" height="3"/><rect x="22" y="74" width="6" height="3"/><rect x="32" y="74" width="6" height="3"/><rect x="62" y="74" width="6" height="3"/><rect x="72" y="74" width="6" height="3"/><rect x="82" y="74" width="6" height="3"/></g>
      <rect x="70" y="30" width="14" height="16" fill="none" stroke="#1d3f7a" stroke-width="2" stroke-dasharray="3 2"/>`);
  }
  return wrap('');
}

/* ---------- маленький генератор случайных чисел, чтобы лес всегда рос одинаково ---------- */
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------- тропинки ---------- */
function routePoints() { return [HOME, ...STOPS]; }
/* Кривая от точки a к b с изгибом в сторону. */
function segPath(a, b, bend) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const k = bend == null ? 0.18 : bend;
  const cx = mx - dy / len * len * k, cy = my + dx / len * len * k;
  return `M${a.x} ${a.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}`;
}
const BENDS = [-0.22, 0.2, -0.25, 0.22, 0.25, -0.2];   // изгиб каждого отрезка: Троицк→Устюг, Устюг→Татарстан…
function segmentD(i) { const p = routePoints(); return segPath(p[i], p[i + 1], BENDS[i]); }

/* ---------- карта ---------- */
/* opts: opened — сколько остановок открыто (0…6); target — индекс остановки «под снегом с вопросом»;
   blank — для печати (без символов и подписей героев). */
function drawMap(opts) {
  const o = Object.assign({ opened: 0, target: -1, blank: false, walking: -1 }, opts);
  const rnd = seeded(7);
  let svg = `<svg class="map" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfeefe"/><stop offset="1" stop-color="#f7fbff"/></linearGradient>
    <radialGradient id="vign" cx=".5" cy=".5" r=".75"><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#9fc0e6" stop-opacity=".45"/></radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
    <radialGradient id="cloud" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d3e3f5"/></radialGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>`;

  /* холмы-сугробы */
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 1600, y = 120 + rnd() * 760, r = 80 + rnd() * 140;
    svg += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * 0.35).toFixed(0)}" fill="#ffffff" opacity=".7"/>`;
  }
  /* реки: Сухона у Устюга, Волга, Кама, Белая, Уй у Троицка */
  const river = (d, w) => `<path d="${d}" fill="none" stroke="#a9cdf0" stroke-width="${w + 8}" stroke-linecap="round" opacity=".5"/><path d="${d}" fill="none" stroke="#7fb4e6" stroke-width="${w}" stroke-linecap="round"/>`;
  svg += river('M40 120 C140 150 220 120 300 150 C360 170 420 140 520 120', 7);
  svg += river('M-10 470 C120 480 200 540 300 580 C380 610 470 600 540 650 C590 690 560 780 600 910', 11);
  svg += river('M960 120 C900 220 930 300 880 420 C840 520 740 560 640 600 C610 615 590 640 575 660', 9);
  svg += river('M1180 900 C1140 800 1080 760 1010 720 C960 690 900 600 860 470', 7);
  svg += river('M1600 700 C1550 690 1520 690 1480 690 C1440 690 1400 700 1360 720', 6);
  /* подписи рек */
  const rl = (x, y, t, r) => `<text x="${x}" y="${y}" transform="rotate(${r || 0} ${x} ${y})" class="river-l">${t}</text>`;
  svg += rl(120, 505, 'Волга', 14) + rl(905, 260, 'Кама', -70) + rl(1095, 790, 'Белая', 35);

  /* Уральские горы между Башкортостаном и Троицком */
  let mtn = '';
  const peaks = [];
  for (let y = 90; y <= 650; y += 52) {
    const base = 1335 - (y - 90) / 560 * 90;
    peaks.push([base - 50 + (rnd() - .5) * 24, y + (rnd() - .5) * 14], [base + 45 + (rnd() - .5) * 24, y + 22 + (rnd() - .5) * 14]);
  }
  peaks.sort((p, q) => p[1] - q[1]).forEach(([x, y]) => {
    const h = 56 + rnd() * 30, w = h * 1.05;
    mtn += `<path d="M${x - w} ${y + h * .5} L${x} ${y - h * .5} L${x + w} ${y + h * .5}Z" fill="#93adcb" stroke="#7f9cbf" stroke-width="2"/>
      <path d="M${x - w * .3} ${y - h * .2} L${x} ${y - h * .5} L${x + w * .3} ${y - h * .2} L${x + w * .12} ${y - h * .12} L${x} ${y - h * .22} L${x - w * .14} ${y - h * .1}Z" fill="#fff"/>
      <path d="M${x} ${y - h * .5} L${x + w} ${y + h * .5} L${x + w * .25} ${y + h * .5}Z" fill="#5f7ea3" opacity=".4"/>`;
  });
  svg += `<g>${mtn}</g><text x="1400" y="470" class="area-l" transform="rotate(-82 1400 470)">Уральские горы</text>`;

  /* лес — ёлочки там, где нет остановок и подписей */
  const keep = routePoints().map(p => [p.x, p.y]).concat([[1300, 400], [1300, 200], [1300, 600]]);
  let trees = '';
  for (let i = 0; i < 150; i++) {
    const x = 20 + rnd() * 1560, y = 40 + rnd() * 840;
    if (keep.some(([kx, ky]) => Math.hypot(kx - x, ky - y) < 120)) continue;
    if (Math.abs(x - 1270) < 120 && y < 720) continue;
    if (x > 1360 && x < 1440 && y > 300 && y < 640) continue;
    const h = 26 + rnd() * 22;
    trees += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><rect x="-2" y="0" width="4" height="${h * .2}" fill="#7a5537"/>
      <path d="M0 ${-h} L${h * .38} ${-h * .35} L${h * .2} ${-h * .35} L${h * .45} 0 L${-h * .45} 0 L${-h * .2} ${-h * .35} L${-h * .38} ${-h * .35}Z" fill="${rnd() < .5 ? '#3f7d5c' : '#356f52'}"/>
      <path d="M0 ${-h} L${h * .18} ${-h * .62} L${-h * .18} ${-h * .62}Z" fill="#fff" opacity=".9"/></g>`;
  }
  svg += `<g class="trees">${trees}</g>`;

  /* тропинки: вся — бледным пунктиром, пройденная — красным пунктиром, как на значке Троши */
  for (let i = 0; i < STOPS.length; i++) {
    const d = segmentD(i);
    svg += `<path d="${d}" class="trail-ghost"/>`;
    if (i < o.opened && !(o.walking === i)) svg += `<path d="${d}" class="trail"/>`;
  }
  if (o.walking >= 0) svg += `<path id="walkpath" d="${segmentD(o.walking)}" class="trail trail-draw"/>`;

  /* дом — Троицк: въездная стела (белая арка со шпилем и гербом, кирпичная стенка, «1743» и «ТРОИЦК») */
  let bricks = '';
  for (let r = 0; r < 3; r++) for (let x = -116 + (r % 2) * 9; x < 112; x += 18) bricks += `<rect x="${x}" y="${2 + r * 11}" width="16" height="9" rx="1"/>`;
  svg += `<g class="home" transform="translate(${HOME.x} ${HOME.y}) scale(.86)">
    <ellipse cx="0" cy="40" rx="140" ry="16" fill="#fff" opacity=".95"/>
    <rect x="-118" y="0" width="236" height="36" fill="#c8683f"/>
    <g fill="#d97b52">${bricks}</g>
    <rect x="-118" y="-3" width="236" height="5" fill="#e59a75"/>
    <rect x="-46" y="-70" width="16" height="106" fill="#c8683f"/><rect x="30" y="-70" width="16" height="106" fill="#b85d37"/>
    <rect x="-48" y="-74" width="20" height="6" fill="#e59a75"/><rect x="28" y="-74" width="20" height="6" fill="#e59a75"/>
    <path d="M-30 36 L-30 -112 L30 -112 L30 36 L18 36 L18 -64 A18 18 0 0 0 -18 -64 L-18 36Z" fill="#fbf8f1" stroke="#d8cfbf" stroke-width="2"/>
    <path d="M18 36 L18 -64 A18 18 0 0 0 0 -82 L0 -112 L30 -112 L30 36Z" fill="#e9e2d5" opacity=".6"/>
    <path d="M-18 36 L-18 -64 A18 18 0 0 1 18 -64 L18 36Z" fill="#cfe3f7"/>
    <path d="M-36 -112 L36 -112 L32 -152 L-32 -152Z" fill="#fbf8f1" stroke="#d8cfbf" stroke-width="2"/>
    <path d="M-10 -142 L10 -142 L10 -128 Q10 -120 0 -116 Q-10 -120 -10 -128Z" fill="#fff" stroke="#d4a72c" stroke-width="2.5"/>
    <g fill="#c0392b"><rect x="-6.5" y="-139" width="2.4" height="7"/><rect x="-8.7" y="-136.8" width="6.8" height="2.4"/>
      <rect x="4.1" y="-139" width="2.4" height="7"/><rect x="1.9" y="-136.8" width="6.8" height="2.4"/>
      <rect x="-1.2" y="-130" width="2.4" height="7"/><rect x="-3.4" y="-127.8" width="6.8" height="2.4"/></g>
    <rect x="-14" y="-160" width="28" height="8" fill="#fbf8f1" stroke="#d8cfbf" stroke-width="1.5"/>
    <ellipse cx="0" cy="-163" rx="9" ry="4" fill="#2f3440"/>
    <path d="M-7 -165 L7 -165 L2.5 -226 L0 -236 L-2.5 -226Z" fill="#fbf8f1" stroke="#d8cfbf" stroke-width="1.5"/>
    <g font-family="Rubik, Segoe UI, sans-serif" font-weight="900" fill="#fff" stroke="#55708f" stroke-width="3" paint-order="stroke" stroke-linejoin="round">
      <text x="-84" y="-4" text-anchor="middle" font-size="31">1743</text>
      <text x="86" y="-4" text-anchor="middle" font-size="24">ТРОИЦК</text></g>
    <text y="76" class="stop-l" style="font-size:26px">Троицк — ${HOME.note}</text></g>`;

  /* остановки */
  STOPS.forEach((s, i) => {
    const open = i < o.opened, isTarget = i === o.target;
    svg += `<g class="stop ${open ? 'open' : 'closed'} ${isTarget ? 'target' : ''}" data-i="${i}" transform="translate(${s.x} ${s.y})">`;
    if (open && !o.blank) {
      svg += `<g class="pop"><circle r="62" fill="#fff" stroke="#c0392b" stroke-width="5"/><circle r="54" fill="none" stroke="#f2c14e" stroke-width="2" stroke-dasharray="4 5"/>
        <g transform="translate(-42 -42)">${symbolSVG(s.clue, 84)}</g>
        <text y="96" class="stop-l">${s.place}</text><text y="120" class="stop-n">${s.ded} и ${s.girl}</text></g>`;
    } else if (o.blank) {
      svg += `<circle r="62" fill="#fff" stroke="#c0392b" stroke-width="4" stroke-dasharray="10 8"/><text y="96" class="stop-l">${s.place}</text>`;
    } else {
      svg += `<g class="snowcap"><ellipse cx="0" cy="12" rx="82" ry="58" fill="#b9d0ea" opacity=".55" filter="url(#soft)"/><circle cx="-30" cy="8" r="40" fill="url(#cloud)"/><circle cx="28" cy="6" r="44" fill="url(#cloud)"/><circle cx="0" cy="-22" r="46" fill="url(#cloud)"/>
        <ellipse cx="0" cy="30" rx="76" ry="22" fill="#fff"/></g>`;
      if (isTarget) svg += `<text y="18" class="qmark">?</text>`;
    }
    svg += `</g>`;
  });

  /* снежинки сверху и рамка */
  for (let i = 0; i < 70; i++) svg += `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 900).toFixed(0)}" r="${(1.5 + rnd() * 3).toFixed(1)}" fill="#fff" opacity=".85"/>`;
  svg += `<rect width="1600" height="900" fill="url(#vign)"/>`;
  svg += `<rect x="10" y="10" width="1580" height="880" rx="26" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round" opacity=".9"/>`;
  svg += `</svg>`;
  return svg;
}
