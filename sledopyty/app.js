'use strict';
/* Карта «Следопыты Нового года»: встречи идут по шагам, пульт ∨ — дальше, ∧ — назад. */

const $ = id => document.getElementById(id);
const body = document.body, stage = $('stage'), mapL = $('maplayer'), scene = $('scene'), cap = $('cap'), menuL = $('menu'), dotsEl = $('dots');
const PTS = routePoints();                 // [Троицк, остановка 1 … 6]
const DED = s => `assets/heroes/${s.id}_ded.jpg`, GIRL = s => `assets/heroes/${s.id}_girl.jpg`;

/* ---------- сцена вписывается в экран ---------- */
function fit() { stage.style.setProperty('--s', Math.min(innerWidth / 1600, innerHeight / 900)); }
addEventListener('resize', fit); fit();

/* ---------- состояние ---------- */
let M = -1, step = 0, steps = [], cur = null, timers = [], mapKey = '', audio = null, lastKey = 0;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const store = {
  get() { try { return JSON.parse(localStorage.getItem('sledopyty.done') || '[]'); } catch (e) { return []; } },
  add(i) { const d = this.get(); if (!d.includes(i)) { d.push(i); try { localStorage.setItem('sledopyty.done', JSON.stringify(d)); } catch (e) {} } },
  reset() { try { localStorage.removeItem('sledopyty.done'); } catch (e) {} },
};

/* ---------- карта и Троша ---------- */
function troshaBox(pt) { return pt === HOME ? { x: pt.x - 290, y: pt.y - 150 } : { x: pt.x + 42, y: pt.y - 112 }; }
function placeTrosha(el, pt) { const b = troshaBox(pt); el.style.left = b.x + 'px'; el.style.top = b.y + 'px'; }

/* spec: opened, target, at (точка), walk (номер отрезка), focus (номер остановки) */
function renderMap(spec, force) {
  const key = JSON.stringify(spec);
  if (!force && key === mapKey) return;
  mapKey = key;
  const walk = spec.walk == null ? -1 : spec.walk;
  mapL.innerHTML = drawMap({ opened: spec.opened, target: spec.target == null ? -1 : spec.target, walking: walk }) +
    `<div class="trosha" id="trosha"><img src="assets/trosha_neutral.png" alt=""></div>`;
  const svg = mapL.querySelector('svg'), tr = $('trosha');
  if (spec.focus != null) { svg.classList.add('dim'); svg.querySelector(`.stop[data-i="${spec.focus}"]`).classList.add('focus'); }
  if (walk < 0) { placeTrosha(tr, spec.at || HOME); return; }

  /* идём по тропинке от PTS[walk] к PTS[walk+1] */
  const from = PTS[walk], to = PTS[walk + 1], path = svg.querySelector('#walkpath'), len = path.getTotalLength();
  const fresh = spec.fresh ? svg.querySelector(`.stop[data-i="${walk}"]`) : null;
  let melt = null;
  if (fresh) {
    fresh.style.visibility = 'hidden';
    melt = document.createElement('div'); melt.className = 'melt';
    melt.style.left = to.x + 'px'; melt.style.top = to.y + 'px';
    melt.innerHTML = '<i style="left:10px;top:50px;width:90px;height:90px"></i><i style="left:90px;top:46px;width:100px;height:100px"></i><i style="left:46px;top:6px;width:110px;height:110px"></i><i style="left:20px;top:100px;width:160px;height:60px"></i>';
    mapL.appendChild(melt);
  }
  /* тропинка проявляется вслед за Трошей: маска с растущей линией */
  const ns = 'http://www.w3.org/2000/svg', defs = svg.querySelector('defs');
  const mask = document.createElementNS(ns, 'mask'); mask.id = 'wm';
  mask.innerHTML = `<rect width="1600" height="900" fill="#000"/><path d="${path.getAttribute('d')}" stroke="#fff" stroke-width="16" fill="none" stroke-dasharray="${len} ${len}" stroke-dashoffset="${len}"/>`;
  defs.appendChild(mask); path.setAttribute('mask', 'url(#wm)');
  const mpath = mask.querySelector('path');
  const a = troshaBox(from), b = troshaBox(to);
  tr.classList.toggle('flip', to.x < from.x); tr.classList.add('walk');
  placeTrosha(tr, from);
  const dur = 3200, t0 = performance.now() + 600, myKey = mapKey;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  (function frame(now) {
    if (mapKey !== myKey) return;
    const t = Math.max(0, Math.min(1, (now - t0) / dur)), e = ease(t), p = path.getPointAtLength(len * e);
    const ox = (a.x - from.x) + ((b.x - to.x) - (a.x - from.x)) * e, oy = (a.y - from.y) + ((b.y - to.y) - (a.y - from.y)) * e;
    tr.style.left = (p.x + ox) + 'px'; tr.style.top = (p.y + oy) + 'px';
    mpath.setAttribute('stroke-dashoffset', len * (1 - e));
    if (t < 1) return requestAnimationFrame(frame);
    tr.classList.remove('walk', 'flip'); tr.classList.add('happy');
    tr.querySelector('img').src = 'assets/trosha_open.png';
    if (melt) { melt.classList.add('go'); fresh.style.visibility = ''; fresh.classList.add('fresh'); later(() => sparkleAt(stageToScreen(to.x, to.y)), 300); }
  })(performance.now());
}

/* ---------- помощники для сцен ---------- */
function setScene(html, veil) { scene.className = 'layer scene' + (veil === false ? '' : ' veil'); scene.innerHTML = html || ''; }
function stageToScreen(x, y) { const r = stage.getBoundingClientRect(), k = r.width / 1600; return { x: r.left + x * k, y: r.top + y * k }; }
function sparkle(el) { const r = el.getBoundingClientRect(); sparkleAt({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }
function sparkleAt(p) {
  const marks = ['✦', '❄', '★', '✧'], cols = ['#f2c14e', '#e2463a', '#2a5caa', '#3fae5a'];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('span'), ang = i / 16 * Math.PI * 2, d = 120 + Math.random() * 120;
    s.className = 'spark'; s.textContent = marks[i % 4]; s.style.color = cols[i % 4];
    s.style.left = p.x + 'px'; s.style.top = p.y + 'px';
    s.style.setProperty('--dx', Math.cos(ang) * d + 'px'); s.style.setProperty('--dy', Math.sin(ang) * d + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 1300);
  }
}
function zoomable(root) {
  root.querySelectorAll('[data-zoom]').forEach(f => f.addEventListener('click', e => {
    e.stopPropagation();
    const z = document.createElement('div'); z.className = 'zoomed';
    z.innerHTML = `<img src="${f.dataset.zoom}" alt="">`;
    z.addEventListener('click', () => z.remove());
    document.body.appendChild(z);
  }));
}
function closeZoom() { document.querySelectorAll('.zoomed').forEach(z => z.remove()); }
function stopAudio() { if (audio) { audio.pause(); audio = null; } }

/* ---------- сцены ---------- */
function envelope(s, open) {
  const inner = s ? symbolSVG(s.clue, 200) + `<div class="nm">${s.clueName}</div>` : `<div style="font-size:160px;font-weight:900;color:#c0392b">?</div>`;
  setScene(`<div class="env ${open ? 'still' : ''}" id="env"><div class="back"></div><div class="card">${inner}</div>
    <div class="flap"></div><div class="front"></div><div class="stripe"></div><div class="seal"><img src="assets/trosha_badge.png" alt=""></div></div>
    ${open ? '' : '<div class="env-note">Воспитатель читает письмо</div>'}`);
  if (open) later(() => { const e = $('env'); e.classList.add('open'); later(() => sparkle(e.querySelector('.card')), 1400); }, 150);
}

function pairSearch(s) {
  setScene(`<div class="pair" style="margin-bottom:60px">
      <div class="frame" data-zoom="${DED(s)}"><img src="${DED(s)}" alt=""></div>
      <div class="side-clue">${symbolSVG(s.clue, 180)}<span>${s.clueName}</span></div>
      <div class="frame girl" data-zoom="${GIRL(s)}"><img src="${GIRL(s)}" alt=""></div></div>
    <div class="say">Где на одежде спряталась подсказка? <b>Покажите!</b></div>`);
  zoomable(scene);
}

function lens(s) {
  setScene(`<div class="pair" style="align-items:center"><div class="lens" id="lens"><img src="${GIRL(s)}" alt=""><div class="ring"></div></div>
    <div class="side-clue" style="width:600px">${symbolSVG(s.clue, 170)}<span style="font-size:36px;font-weight:600;line-height:1.3">${s.where}</span></div></div>`);
  const box = $('lens'), img = box.querySelector('img');
  const go = () => {
    const W = box.clientWidth, H = box.clientHeight, iw = img.naturalWidth, ih = img.naturalHeight;
    const c = Math.max(W / iw, H / ih), rw = iw * c, rh = ih * c, offx = (W - rw) / 2, offy = (H - rh) / 2;
    const px = offx + s.zoom[0] * rw, py = offy + s.zoom[1] * rh, k = 2.4;
    img.style.transformOrigin = '0 0';
    img.style.transform = `translate(${W / 2 - k * px}px, ${H / 2 - k * py}px) scale(${k})`;
    box.classList.add('on');
  };
  later(() => img.complete ? go() : img.addEventListener('load', go), 500);
}

function choice(s) {
  const ids = CHOICES[s.id];
  setScene(`<div class="choices" id="choices">${ids.map(id => { const t = stopById(id);
      return `<div class="choice" data-id="${id}"><img src="${DED(t)}" alt=""><img class="g" src="${GIRL(t)}" alt=""></div>`; }).join('')}</div>
    <div class="say" id="say">Нажмите на ту пару, которую мы ищем</div>`);
  const solve = (el) => {
    cur.solved = true; el.classList.add('right'); $('choices').classList.add('solved');
    $('say').innerHTML = `Верно! Подсказка — <b>${s.clueName.toLowerCase()}</b>`; sparkle(el);
  };
  scene.querySelectorAll('.choice').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation(); if (cur.solved) return;
    if (el.dataset.id === s.id) solve(el);
    else { el.classList.remove('wrong'); void el.offsetWidth; el.classList.add('wrong'); $('say').innerHTML = `Посмотрите ещё раз на подсказку: <b>${s.clueName.toLowerCase()}</b>`; }
  }));
  cur.solved = false;
  cur.next = () => { if (cur.solved) return false; solve(scene.querySelector(`.choice[data-id="${s.id}"]`)); return true; };
}

function names(s, phrase) {
  setScene(`<div class="pair names" style="margin-bottom:70px">
      <div class="frame" data-zoom="${DED(s)}"><img src="${DED(s)}" alt=""><div class="lbl">${s.ded}<small>${s.dedMeans}</small></div></div>
      <div class="names-mid">${symbolSVG(s.clue, 150)}<div class="place">${s.place}</div><div class="people">${s.people}${s.placeNote ? ',<br>' + s.placeNote : ''}</div></div>
      <div class="frame girl" data-zoom="${GIRL(s)}"><img src="${GIRL(s)}" alt=""><div class="lbl">${s.girl}<small>${s.girlMeans}</small></div></div></div>
    <div class="phrase">${phrase || '«Мы узнали…, потому что заметили…»'}</div>`);
  zoomable(scene);
}

function stopCard(s, question) {
  setScene(`<div class="card-stop">
    <div class="left"><div class="ph"><img src="${DED(s)}" alt=""><img class="g" src="${GIRL(s)}" alt=""></div>
      ${question ? `<div class="cell q"><div class="t">Вопрос следопытам</div><b>${question}</b></div>` : ''}</div>
    <div class="right">
      <h2>${symbolSVG(s.clue, 70)}<span>${s.place}<br><small>${s.ded} и ${s.girl}</small></span></h2>
      <div class="cell"><div class="t">Сказка</div><b>${s.tale}</b></div>
      <div class="cell"><div class="t">Музыка</div><b>${s.music}</b><div id="mus"></div></div>
      <div class="cell"><div class="t">Игра</div><b>«${s.game}»</b><br>${s.rules}</div>
      <div class="cell"><div class="t">Мастерская</div><b>${s.craft}</b></div>
    </div></div>`);
  const a = new Audio(`assets/music/${s.id}.mp3`), box = $('mus');
  a.preload = 'metadata';
  a.addEventListener('loadedmetadata', () => {
    if (!box.isConnected) return;
    audio = a;
    box.innerHTML = '<button class="music-btn" id="mbtn">▶ Слушать</button><div class="music-none">наигрыш в народном духе, сыгран на компьютере</div>';
    const b = $('mbtn');
    const sync = () => { b.classList.toggle('playing', !a.paused); b.textContent = a.paused ? '▶ Слушать' : '❚❚ Пауза'; };
    b.addEventListener('click', e => { e.stopPropagation(); a.paused ? a.play() : a.pause(); });
    a.addEventListener('play', sync); a.addEventListener('pause', sync); a.addEventListener('ended', sync);
  });
  a.addEventListener('error', () => { if (box.isConnected) box.innerHTML = `<div class="music-none">файл assets/music/${s.id}.mp3 — положите запись, появится кнопка</div>`; });
}

function ending(text, small) {
  setScene(`<div class="end"><img src="assets/trosha_open.png" alt=""><div class="bubble">${text}${small ? `<small>${small}</small>` : ''}</div></div>`);
}

/* проверка маршрута: карточки рассыпались */
function scatter() {
  const pos = [[180, 150, -18], [520, 110, 14], [1150, 130, -8], [1330, 380, 20], [260, 520, 10], [980, 560, -16]];
  setScene(`<div class="scatter">${STOPS.map((s, i) => `<div class="sc" style="left:${pos[i][0]}px;top:${pos[i][1]}px;transform:rotate(${pos[i][2]}deg);animation-delay:${i * .15}s">${symbolSVG(s.clue, 140)}</div>`).join('')}</div>
    <div class="end" style="position:absolute;left:560px;top:300px"><img src="assets/trosha_open.png" alt="" style="height:380px"></div>
    <div class="say">Ой! Карточки Троши рассыпались и перепутались…</div>`);
}

function board() {
  const order = ['mari', 'rus', 'bash', 'udm', 'chu', 'tat'];
  setScene(`<div class="board"><div class="row">${STOPS.map(s => `<div class="slot" data-id="${s.id}"><div class="sy">${symbolSVG(s.clue, 120)}</div><div class="hole"></div><div class="nm"></div></div>`).join('')}</div>
    <div class="tray">${order.map(id => { const t = stopById(id); return `<div class="pc" data-id="${id}"><img src="${DED(t)}" alt=""><img class="g" src="${GIRL(t)}" alt=""></div>`; }).join('')}</div></div>
    <div class="say" id="say">Какая пара подходит к <b>светящемуся</b> знаку?</div>`);
  const activeSlot = () => scene.querySelector('.slot:not(.done)');
  const mark = () => { scene.querySelectorAll('.slot').forEach(x => x.classList.remove('active')); const a = activeSlot(); if (a) a.classList.add('active'); };
  const put = (id) => {
    const slot = scene.querySelector(`.slot[data-id="${id}"]`), pc = scene.querySelector(`.pc[data-id="${id}"]`);
    slot.querySelector('.hole').innerHTML = pc.innerHTML; slot.querySelector('.nm').textContent = stopById(id).place;
    slot.classList.add('done'); pc.remove(); sparkle(slot); mark();
    if (!activeSlot()) $('say').innerHTML = 'Все карточки на своих местах! <b>Молодцы, следопыты!</b>';
  };
  scene.querySelectorAll('.pc').forEach(pc => pc.addEventListener('click', e => {
    e.stopPropagation(); const a = activeSlot(); if (!a) return;
    if (pc.dataset.id === a.dataset.id) put(pc.dataset.id);
    else { pc.classList.remove('wrong'); void pc.offsetWidth; pc.classList.add('wrong'); }
  }));
  mark();
  cur.next = () => { const a = activeSlot(); if (!a) return false; put(a.dataset.id); return true; };
}

function riddle(r) {
  const s = stopById(r.stop), src = r.who === 'ded' ? DED(s) : GIRL(s), nm = r.who === 'ded' ? s.ded : s.girl;
  setScene(`<div class="riddle"><ol id="hints"></ol>
    <div class="frame ${r.who === 'girl' ? 'girl' : ''} hidden" id="rf" style="width:400px;height:600px"><img src="${src}" alt=""><div class="q">?</div><div class="lbl">${nm}<small>${s.place}</small></div></div></div>`);
  let shown = 0;
  const show = () => { $('hints').insertAdjacentHTML('beforeend', `<li><i>${shown + 1}</i>${r.hints[shown]}</li>`); shown++; };
  show();
  cur.next = () => {
    if (shown < r.hints.length) { show(); return true; }
    const f = $('rf'); if (f.classList.contains('hidden')) { f.classList.remove('hidden'); sparkle(f); return true; }
    return false;
  };
}

/* ---------- встречи: списки шагов ---------- */
function buildSteps(mi) {
  const m = MEETINGS[mi], L = [];
  const head = `Встреча ${mi + 1} · ${m.title}`;
  if (m.type === 'stop') {
    const i = STOPS.findIndex(s => s.id === m.stop), s = STOPS[i];
    const base = { opened: i, target: i, at: PTS[i] };
    const nextM = MEETINGS[mi + 1];
    L.push({ cap: head, sub: 'Куда ведёт тропинка?', map: base, run: () => setScene('', false) });
    L.push({ cap: 'Письмо от Троши', map: base, run: () => envelope(s, false) });
    L.push({ cap: 'Что лежит в конверте?', map: base, run: () => envelope(s, true) });
    L.push({ cap: 'Найдите подсказку на одежде', map: base, run: () => pairSearch(s) });
    L.push({ cap: 'Посмотрим поближе', map: base, run: () => lens(s) });
    L.push({ cap: 'Кто из них — наши герои?', map: base, run: () => choice(s) });
    L.push({ cap: 'Знакомьтесь!', map: base, run: () => names(s) });
    L.push({ cap: 'Отмечаем на карте', map: { opened: i + 1, walk: i, fresh: true }, run: () => setScene('', false) });
    L.push({ cap: s.place, map: { opened: i + 1, at: s }, run: () => stopCard(s, m.question) });
    L.push({ cap: '', map: { opened: i + 1, at: s }, run: () => ending('Спасибо, следопыты! Иду дальше по тропинке!', nextM ? 'Ждите новое письмо от Троши!' : '') });
  } else if (m.type === 'check') {
    const all = { opened: 6, at: STOPS[5] };
    L.push({ cap: head, sub: 'Вся карта открыта!', map: all, run: () => setScene('', false) });
    L.push({ cap: 'Письмо от Троши', map: all, run: () => envelope(null, false) });
    L.push({ cap: 'Карточки перепутались!', map: all, run: scatter });
    L.push({ cap: 'Разложим карточки по местам', map: all, run: board });
    RIDDLES.forEach((r, k) => L.push({ cap: `Узнай по трём приметам · ${k + 1}`, map: all, run: () => riddle(r) }));
    L.push({ cap: '', map: all, run: () => ending('Маршрут проверен! Карта готова к экскурсии.', 'Скоро вы станете экскурсоводами') });
  } else {
    const all = { opened: 6, at: HOME };
    L.push({ cap: head, sub: m.family ? 'Семейная встреча' : 'Покажем карту друзьям', map: all, run: () => setScene('', false) });
    L.push({ cap: 'Письмо от Троши', map: all, run: () => envelope(null, false) });
    STOPS.forEach((s, i) => {
      L.push({ cap: `Остановка ${i + 1} · ${s.place}`, map: { opened: 6, walk: i, focus: i }, run: () => setScene('', false) });
      L.push({ cap: `Остановка ${i + 1} · ${s.place}`, map: { opened: 6, at: s, focus: i }, run: () => names(s, 'Кто это? По какой примете узнали? Что мы сделали?') });
    });
    L.push({ cap: '', map: { opened: 6, at: STOPS[5] }, run: () => m.family
      ? ending('Спасибо, следопыты! Вы — настоящие проводники!', '«Нить единства»: передаём клубок и говорим, что хотим запомнить')
      : ending('Вы настоящие экскурсоводы!', 'Нарисуйте приглашения мамам и папам — ждём их в гости!') });
  }
  return L;
}

/* ---------- переходы ---------- */
function enter(n) {
  timers.forEach(clearTimeout); timers = []; stopAudio(); closeZoom();
  step = n; cur = Object.assign({}, steps[n]);
  renderMap(cur.map, cur.map.walk != null);
  cap.innerHTML = cur.cap ? `${cur.cap}${cur.sub ? `<small>${cur.sub}</small>` : ''}` : '';
  cur.run();
  dotsEl.innerHTML = steps.map((_, k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('');
  if (n === steps.length - 1) store.add(M);
}
function startMeeting(mi) {
  M = mi; steps = buildSteps(mi); mapKey = '';
  body.classList.remove('inmenu'); menuL.style.display = 'none';
  enter(0);
}
function showMenu() {
  timers.forEach(clearTimeout); timers = []; stopAudio(); closeZoom();
  M = -1; body.classList.add('inmenu'); menuL.style.display = '';
  const done = store.get(), nextI = MEETINGS.findIndex((_, i) => !done.includes(i));
  menuL.innerHTML = `<h1>Следопыты Нового года</h1><div class="sub">Карта путешествия с верблюжонком Трошей · выберите встречу</div>
    <div class="grid">${MEETINGS.map((m, i) => {
      const ic = m.type === 'stop' ? symbolSVG(stopById(m.stop).clue, 70) : m.type === 'check' ? '🧩' : m.family ? '🧶' : '🗺️';
      return `<div class="tile ${done.includes(i) ? 'done' : ''} ${i === nextI ? 'next' : ''}" data-i="${i}"><div class="ic">${ic}</div><div><div class="n">Встреча ${i + 1}</div><div class="t">${m.title}</div></div></div>`;
    }).join('')}</div>
    <div class="tools"><a href="letters.html" target="_blank">✉ Письма Троши для печати</a><a href="a4.html" target="_blank">🖨 Карта-письмо А4 для семей</a><button id="reset">Снять отметки ✓</button></div>
    <img class="tr" src="assets/trosha_neutral.png" alt="">
    <div class="keys">∨ — начать встречу в жёлтой рамке · цифры 1–9 — любая встреча<br>□ (F5) — на весь экран · H — все клавиши</div>`;
  menuL.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => startMeeting(+t.dataset.i)));
  $('reset').addEventListener('click', () => { store.reset(); showMenu(); });
  menuL.dataset.next = nextI < 0 ? 0 : nextI;
}

function next() {
  const now = performance.now(); if (now - lastKey < 300) return; lastKey = now; goFullscreen();
  if (body.classList.contains('showhelp')) { body.classList.remove('showhelp'); return; }
  if (document.querySelector('.zoomed')) { closeZoom(); return; }
  if (M < 0) { startMeeting(+menuL.dataset.next); return; }
  if (cur.next && cur.next()) return;
  if (step < steps.length - 1) enter(step + 1); else showMenu();
}
function prev() {
  const now = performance.now(); if (now - lastKey < 300) return; lastKey = now;
  if (document.querySelector('.zoomed')) { closeZoom(); return; }
  if (M < 0) return;
  if (step > 0) enter(step - 1); else showMenu();
}
function goFullscreen() { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }
function toggleFullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else goFullscreen(); }

const NEXT = ['PageDown', 'ArrowDown', 'ArrowRight', ' ', 'Enter', 'MediaTrackNext'];
const PREV = ['PageUp', 'ArrowUp', 'ArrowLeft', 'Backspace', 'MediaTrackPrevious'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key;
  if (k === 'F5') { e.preventDefault(); toggleFullscreen(); return; }
  if (NEXT.includes(k)) { e.preventDefault(); if (!e.repeat) next(); return; }
  if (PREV.includes(k)) { e.preventDefault(); if (!e.repeat) prev(); return; }
  if ('.bBиИю'.includes(k)) { e.preventDefault(); body.classList.toggle('isblack'); return; }
  if ('hHрР?'.includes(k)) { body.classList.toggle('showhelp'); return; }
  if ('mMьЬ'.includes(k) || k === 'Home') { showMenu(); return; }
  if ('fFаА'.includes(k)) { toggleFullscreen(); return; }
  if ('pPзЗ'.includes(k) || k === 'MediaPlayPause') { if (audio) audio.paused ? audio.play() : audio.pause(); return; }
  if (M < 0 && /^[1-9]$/.test(k)) startMeeting(+k - 1);
});
$('nextBtn').addEventListener('click', e => { e.stopPropagation(); next(); });
$('prevBtn').addEventListener('click', e => { e.stopPropagation(); prev(); });
$('homeBtn').addEventListener('click', e => { e.stopPropagation(); showMenu(); });
document.querySelector('.black').addEventListener('click', () => body.classList.remove('isblack'));
document.querySelector('.help').addEventListener('click', () => body.classList.remove('showhelp'));
try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}

/* ?m=2&s=4 — сразу открыть встречу и шаг (для проверки) */
const Q = new URLSearchParams(location.search);
if (Q.has('m')) { startMeeting(+Q.get('m')); if (Q.has('s')) enter(Math.min(+Q.get('s'), steps.length - 1)); } else showMenu();
window.__karta = { enter, next, prev, startMeeting, get step() { return step; } };
