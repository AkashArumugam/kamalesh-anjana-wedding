/* ============================================================
   story.js  Fills the page from details.js, turns scrolling into
   story time, and handles touch, music, calendar and countdown.
   ============================================================ */
(() => {
'use strict';
const D = window.INVITE, W = D.words, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t); return t*t*(3-2*t); }, ramp = (t, a, b) => ease((t-a)/(b-a));
const back = t => { t = clamp(t); const c = 1.25; return 1+(c+1)*Math.pow(t-1, 3)+c*Math.pow(t-1, 2); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- names ---------- */
const guest = (new URLSearchParams(location.search).get('to') || '').replace(/\s+/g, ' ').trim().slice(0, 44);
const groom = D.groom.name || 'Groom', bride = D.bride.name || 'Bride', first = D.firstName === 'bride' ? bride : groom, second = D.firstName === 'bride' ? groom : bride, both = `${first} and ${second}`;
document.title = guest ? `${guest}, you are invited` : `${both}: wedding invitation`;
$('#greeting').textContent = `${W.plateDear} ${guest || W.plateEveryone}, ${W.plateLine}. ${W.plateKind}.`;
{ const h = $('#names'); h.append(el('span', '', first), el('span', 'amp', '&'), el('span', '', second)); h.setAttribute('aria-label', `${first} and ${second}`); if (D.nameStyle === 'serif' || /[^\u0000-\u024F]/.test(first + second)) h.classList.add('plain'); } $('#initials').textContent = D.initials || `${first[0]}&${second[0]}`;
$('#ribbonText').textContent = `${both}. ${W.ribbon.join('. ')}`; $('#footer').textContent = W.footer || `With love, ${both}`;

/* a blank item: a reminder in preview, gone otherwise */
function put(node, value, label) { if (value) { node.textContent = value; return true; } if (D.preview && label) { node.textContent = ''; node.append(el('span', 'todo', label)); return true; } node.remove(); return false; }
const dig = path => path.split('.').reduce((o, k) => (o || {})[k], { words: W, ...D });
$$('[data-fill]').forEach(n => put(n, n.dataset.fill.split('|').map(dig).find(Boolean), n.dataset.label));

/* ---------- toast ---------- */
let toastId; const toast = t => { const n = $('#toast'); n.textContent = t; n.classList.add('on'); clearTimeout(toastId); toastId = setTimeout(() => n.classList.remove('on'), 3600); };
const missing = what => toast(`This will work once the ${what} ${/s$/.test(what) ? 'are' : 'is'} added.`);

/* ---------- functions, one length of silk each ---------- */
const fnHost = $('#functions'), fns = D.functions;
const fnStages = fns.map(f => {
  const s = el('div', 'stage fn'), row = (k, v, label) => { if (!D.preview && (Array.isArray(v) ? !v.some(Boolean) : !v)) return null; const d = el('div'); d.append(el('dt', '', k)); const dd = el("dd"); if (Array.isArray(v)) { v = v.filter(Boolean); if (v.length) v.forEach(t => dd.append(el("span", "", t))); else put(dd, "", label); } else put(dd, v, label); d.append(dd); return d; };
  if (f.tamil) { const t = el('p', 'r ta', f.tamil); t.lang = 'ta'; s.append(t); } s.append(el('h2', 'r', f.name)); if (f.line) s.append(el('p', 'r line', f.line));
  const dl = el('dl', 'r'); dl.append(...[row("When", [f.date, f.time], "Date and time"), row('Where', f.venue || (f.date ? D.wedding.venue : ''), 'Venue name'), f.dress || D.preview ? row('Dress code', f.dress, 'What to wear') : null].filter(Boolean)); if (dl.children.length) s.append(dl);
  const map = f.map || (!f.venue || f.venue === D.wedding.venue ? D.wedding.map : ""); if (map || D.preview) { const d = el('div', 'r'), a = el('a', 'gold', 'Get directions'); link(a, map); d.append(a); s.append(d); }
  fnHost.append(s); return s;
});
fnHost.dataset.len = Math.max(1, fns.length)*135;
function link(a, url) { if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; } else { a.href = '#'; a.addEventListener('click', e => { e.preventDefault(); missing('map link'); }); } }
link($('#directions'), D.wedding.map);

/* ---------- the families' letter ---------- */
const leaves = [...W.letter, W.letterFrom || `The families of ${both}`].map((t, i, all) => { const l = el('p', 'leaf' + (i === all.length-1 ? ' from' : '')); l.append(el('span', '', t)); $('#leaves').append(l); return l; });

/* ---------- ticket and calendar ---------- */
const start = D.wedding.start ? new Date(D.wedding.start) : null, ist = o => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o });
put($('#tDay'), start && ist({ day: 'numeric' }).format(start), 'Day'); put($('#tMonth'), start && ist({ month: 'short', year: 'numeric' }).format(start), 'Month'); $('#tLine').textContent = both; put($('#tTime'), [D.wedding.time, D.wedding.venue].filter(Boolean).join(', '), 'Time and venue');
$('#addCal').addEventListener('click', () => {
  const list = fns.filter(f => f.start); if (!list.length && D.wedding.start) list.push({ name: 'Wedding', ...D.wedding }); if (!list.length) return missing('dates');
  const z = d => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, ''), esc = s => String(s || '').replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding invitation//EN', ...list.flatMap((f, i) => ['BEGIN:VEVENT', `UID:${z(f.start)}-${i}@wedding-invite`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(f.start)}`, ...(f.end ? [`DTEND:${z(f.end)}`] : []), `SUMMARY:${esc(`${f.name}: ${both}`)}`, `LOCATION:${esc((f.venue && f.venue !== D.wedding.venue ? [f.venue] : [D.wedding.venue, D.wedding.address]).filter(Boolean).join(", "))}`, ...(f.map || ((!f.venue || f.venue === D.wedding.venue) && D.wedding.map) ? [`URL:${f.map || D.wedding.map}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Wedding tomorrow', 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  const a = el('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'wedding.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

/* ---------- flip clock ---------- */
const target = start ? start.getTime() : D.preview ? Date.now()+100*864e5 : 0, units = [];
if (target) for (const n of ['Days', 'Hours', 'Minutes', 'Seconds']) { const u = el('div', 'unit'), f = el('div', 'flip'); f.setAttribute('aria-hidden', 'true'); const b = {}; for (const c of ['t', 'b', 'ft', 'fb']) f.append(b[c] = el('b', c)); u.append(f, el('span', '', n)); $('#clock').append(u); units.push({ f, b, v: null }); }
put($('#clockNote'), '', start ? '' : 'Counting to a sample date until yours is added');
function tick(quick) {
  if (!target) return; let s = Math.floor((target-Date.now())/1000); if (s <= 0) { if (!$('#clock').dataset.done) { $('#clock').dataset.done = 1; $('#clock').replaceChildren(el('p', 'lead', 'Just married')); } return; }
  const v = [Math.floor(s/86400), Math.floor(s/3600)%24, Math.floor(s/60)%60, s%60]; $('#clock').setAttribute('aria-label', `${v[0]} days, ${v[1]} hours and ${v[2]} minutes left until the wedding`);
  units.forEach((u, i) => { const t = String(v[i]).padStart(2, '0'); if (u.v === t) return; const o = u.v; u.v = t; const { t: T1, b: B1, ft, fb } = u.b; T1.dataset.n = t; if (quick || o === null || calm) { B1.dataset.n = t; return; } ft.dataset.n = o; fb.dataset.n = t; B1.dataset.n = o; u.f.classList.remove('go'); void u.f.offsetWidth; u.f.classList.add('go'); clearTimeout(u.id); u.id = setTimeout(() => { B1.dataset.n = t; u.f.classList.remove('go'); }, 640); });
}

/* ---------- album ---------- */
const photos = D.album.length ? D.album.slice(0, 8) : D.preview ? Array.from({ length: 5 }, (_, i) => ({ stand: i, alt: `Photo ${i+1} goes here` })) : [], ring = $('#ring'), cards = [];
let spin = 0, spinV = 0, shown = 0;
function buildAlbum() {
  photos.forEach((p, i) => { const b = el('button', 'card'); b.type = 'button'; const im = el('img'); im.alt = p.alt || `Photo ${i+1}`; im.draggable = false; im.decoding = 'async'; p.url = p.src || 'art/ph-photo.webp'; im.src = p.small || p.url; if (p.focus) im.style.objectPosition = p.focus; b.append(im); b.addEventListener('click', () => { if (dragged < 9) openPhoto(i); }); ring.append(b); cards.push(b); });
  const n = Math.max(photos.length, 3), lay = () => { const w = ring.offsetWidth, r = Math.max(w*.62/Math.tan(Math.PI/n), w*.62); ring.dataset.r = r; cards.forEach((c, i) => { c.style.transform = `rotateY(${i*360/photos.length}deg) translateZ(${r}px)`; }); }; lay(); addEventListener('resize', lay);
}
const box = $('#box'); const openPhoto = i => { shown = (i+photos.length)%photos.length; $('#boxImg').src = photos[shown].url; $('#boxImg').alt = cards[shown].firstChild.alt; $('#boxCount').textContent = `${shown+1} / ${photos.length}`; if (!box.open) box.showModal(); };
$('.x', box).onclick = () => box.close(); $('.prev', box).onclick = () => openPhoto(shown-1); $('.next', box).onclick = () => openPhoto(shown+1); box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') openPhoto(shown-1); if (e.key === 'ArrowRight') openPhoto(shown+1); }); let bx = 0; box.addEventListener('pointerdown', e => { bx = e.clientX; }); box.addEventListener('pointerup', e => { const d = e.clientX-bx; if (Math.abs(d) > 46) openPhoto(shown+(d < 0 ? 1 : -1)); });

/* ---------- blessing ---------- */
const verse = $('#verse'), vLines = W.verse.map(t => { const s = el('span', '', t); verse.append(s); return s; }); vLines.push(el('small', '', W.verseFrom)); vLines[vLines.length-1].lang = 'en'; verse.append(vLines[vLines.length-1]); $('#meaning').textContent = W.verseMeaning;
const lit = [0,0,0,0,0]; let held = 0;
const lightNext = () => { if (held < 5) { held++; navigator.vibrate && navigator.vibrate(8); } }; $('#lightLamp').addEventListener('click', lightNext);

/* ---------- contacts ---------- */
{ const c = $('#contacts'), list = D.contacts.length ? D.contacts : D.preview ? [{}] : []; for (const p of list) { const d = el('div'), n = el('span'); put(n, p.name, 'Contact name'); if (n.textContent) d.append(n); const wa = el('a', 'gold', 'WhatsApp'), call = el('a', 'glass', 'Call'), num = (p.phone || '').replace(/\D/g, ''); if (num) { wa.href = `https://wa.me/${num}?text=${encodeURIComponent(`Hi, I will attend the wedding of ${both}.`)}`; wa.target = '_blank'; wa.rel = 'noopener'; call.href = `tel:+${num}`; } else for (const a of [wa, call]) { a.href = '#'; a.addEventListener('click', e => { e.preventDefault(); missing('phone number'); }); } d.append(wa, call); c.append(d); } }

/* ---------- music ---------- */
const musicBtn = $('#music'), song = new Audio(); song.loop = true; song.preload = 'none'; song.src = D.song; let songOk = true, fadeId;
const setMusic = on => { musicBtn.setAttribute('aria-pressed', on); musicBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music'); };
function play(loud) { if (!songOk) { if (loud) missing('song'); return; } song.volume = 0; song.play().then(() => { setMusic(true); clearInterval(fadeId); fadeId = setInterval(() => { song.volume = Math.min(.8, song.volume+.04); if (song.volume >= .8) clearInterval(fadeId); }, 90); }).catch(() => { setMusic(false); if (loud) missing('song'); }); }
song.addEventListener('error', () => { songOk = false; setMusic(false); if (!D.preview) musicBtn.hidden = true; }); let userOff = false; musicBtn.addEventListener('click', () => { if (song.paused) { userOff = false; songOk = true; if (song.error) song.load(); play(true); } else { userOff = true; song.pause(); setMusic(false); } });
/* music is on unless the guest turns it off. Browsers only allow sound after a touch, click or key, so start at the first one */
const kick = () => { if (!song.paused || userOff) return; play(false); }; for (const ev of ['pointerup', 'click', 'keydown', 'touchend']) addEventListener(ev, kick, { passive: true }); song.addEventListener('playing', () => { for (const ev of ['pointerup', 'click', 'keydown', 'touchend']) removeEventListener(ev, kick); }, { once: true }); addEventListener('load', kick); let wasOn = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { wasOn = !song.paused; song.pause(); } else if (wasOn) song.play().catch(() => {}); });

/* ---------- scroll to story time ---------- */
const scenes = $$('.scene'); if (!photos.length) scenes[10].dataset.len = 25;
let tops = [], vh = innerHeight; const stages = scenes.map(s => $('.stage', s)), kids = new Map([...stages, ...fnStages].map(s => [s, $$('.r', s)]));
const HOLD = [0, .55, .38, .72, .60, .60, .62, .46/Math.max(1, fns.length), .56, .50, .50, .74, 1];
/* how much scrolling the story takes: 1 is quick, higher is gentler (set in details.js) */
const PHONE = matchMedia('(hover: none) and (pointer: coarse)').matches, tune = (v, usual) => { if (v && typeof v === 'object') v = v[PHONE ? 'phone' : 'desktop']; return v === undefined || isNaN(+v) ? usual : +v; };
const PACE = clamp(tune(D.scrollPace, PHONE ? .55 : 2.8), .3, 5);
/* where the story stands still: once a section has arrived, it stays for a few scrolls before moving on (holdScrolls in details.js) */
const REST = clamp(tune(D.holdScrolls, PHONE ? 1.1 : 3), 0, 8), STOPS = scenes.map((s, k) => k === 7 ? fns.map((f, i) => (i+.46)/fns.length) : k === 12 ? [.4] : k === 0 || (k === 10 && !photos.length) ? [] : [HOLD[k]]);
/* runs: how much of each scene's height moves the story. rest: the height of one hold */
let runs = [], rest = 0;
function layout(force) {
  const h = innerHeight, w = innerWidth; if (!force && w === layout.w && Math.abs(h-vh) < 130) return; layout.w = w; vh = h; rest = calm ? 0 : Math.round(REST*Math.max(vh, 730));
  let y = 0; tops = []; runs = [];
  scenes.forEach((s, i) => { const end = i === scenes.length-1, len = +s.dataset.len/100, run = Math.round((end ? len-1 : len)*PACE*vh), H = run+STOPS[i].length*rest+(end ? vh : 0); s.style.height = H+'px'; tops.push(y); runs.push(run); y += H; });
  if (world) { world.resize(); if (STEP) park = 1; }
}
const timeAt = y => {
  let k = 0; while (k < tops.length-1 && y >= tops[k+1]) k++; let d = y-tops[k];
  for (const q of STOPS[k]) { const at = q*runs[k]; if (d <= at) break; if (d < at+rest) { d = at; break; } d -= rest; }
  return k+clamp(d/runs[k], 0, .9999);
};
/* the scroll position for a moment of the story; a moment that holds is entered just inside its hold */
const yAt = (k, q) => tops[k]+runs[k]*q+STOPS[k].reduce((a, s) => a+(q > s+1e-3 ? rest : q > s-1e-3 ? rest*.08 : 0), 0);
/* ---------- moving between sections ----------
   A move is one continuous flight of the story: it starts at whatever speed the story already has, and lands gently. */
let flight = null, vel = 0;
function fly(to, ms) { flight = { a: smooth, v: vel, b: to, t: 0, s: ms/1000 }; }
/* phones: one swipe plays one move to the next section, however hard or soft it is, and a section holds for two swipes at most.
   Swipes only decide when to leave; the page's own scroll position is put back in step unseen, once the finger and the momentum are done. */
const STEP = PHONE && !calm, RESTS = [0, ...STOPS.flatMap((a, k) => a.map(q => k+q)), 12.9999], bottom = () => document.documentElement.scrollHeight-innerHeight;
const nextRest = (t, dir) => dir > 0 ? RESTS.find(r => r > t+1e-3) ?? 12.9999 : [...RESTS].reverse().find(r => r < t-1e-3) ?? 0;
const restAt = (t, dir) => t <= 0 ? 0 : t > 12.99 ? bottom() : yAt(Math.floor(t), t-Math.floor(t))+(dir < 0 ? rest*.84 : 0);
let spot = 0, park = 0, swipe = null, touching = false, movedAt = 0, seenY = 0, waits = 0;
function parkNow() { scrollTo(0, restAt(spot, park)); seenY = scrollY; park = 0; }
function depart(dir) { const b = nextRest(spot, dir); if (Math.abs(b-spot) < 1e-3) return; spot = b; park = dir; waits = 0; fly(b, clamp(850+780*Math.abs(b-smooth), 1150, 2300)); }
function onSwipe(y, now) {
  if (y !== seenY) { if (!swipe) swipe = { y: seenY, done: false }; movedAt = now; seenY = y; }
  if (swipe && !swipe.done) { const d = y-swipe.y, raw = timeAt(y); if (Math.abs(d) > 24 && (d > 0 ? raw > spot+1e-3 : raw < spot-1e-3)) { swipe.done = true; depart(d > 0 ? 1 : -1); } }
  if (touching || now-movedAt < 110) return;
  if (swipe) { const d = y-swipe.y; if (!swipe.done && Math.abs(d) > 24 && ++waits > 1) depart(d > 0 ? 1 : -1); swipe = null; }
  if (park) parkNow();
}
if (STEP) {
  addEventListener('touchstart', () => { touching = true; if (park) parkNow(); seenY = scrollY; swipe = { y: seenY, done: false }; }, { passive: true });
  for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { touching = e.touches.length > 0; movedAt = performance.now(); }, { passive: true });
} else for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { if (flight) { flight = null; scrollTo(0, yAt(Math.floor(smooth), smooth-Math.floor(smooth))); } }, { passive: true });
const go = (k, q = HOLD[k], ms) => {
  if (calm) return scrollTo(0, yAt(k, q)); const to = Math.min(k+q, 12.9999); fly(to, ms || clamp(900+Math.abs(to-smooth)*420, 1300, 3400));
  if (STEP) { spot = to; park = 1; swipe = null; waits = 0; } else scrollTo(0, yAt(k, q));
};
$$('[data-go]').forEach(b => b.addEventListener('click', () => go(+b.dataset.go))); $('#enter').addEventListener('click', () => { play(false); go(1, HOLD[1], 3400); });
const menu = $('#menu'), menuBtn = $('#menuBtn'), menuItems = []; scenes.forEach((s, k) => { if (!s.dataset.name || (k === 10 && !photos.length)) return; const li = el('li'), b = el('button', '', s.dataset.name); b.type = 'button'; b.addEventListener('click', () => { openMenu(false); go(k); }); li.append(b); $('ul', menu).append(li); menuItems.push([k, b]); });
const openMenu = on => { menu.hidden = !on; menuBtn.setAttribute('aria-expanded', on); if (on) menuItems[0][1].focus({ preventScroll: true }); }; menuBtn.addEventListener('click', () => openMenu(menu.hidden)); addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { openMenu(false); menuBtn.focus(); } }); addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu, #menuBtn')) openMenu(false); });

/* ---------- how each piece of text arrives and leaves ---------- */
function act(stage, q, a, b, c, d) {
  const on = q > a-.01 && q < d; if (stage._on !== on) { stage._on = on; stage.classList.toggle('on', on); } if (!on) return false;
  const out = ramp(q, c, d), list = kids.get(stage); stage.style.setProperty('--veil', (ramp(q, a, b)*(1-out)).toFixed(3));
  for (let i = 0; i < list.length; i++) { const s = (b-a)*.16*i, k = calm ? 1 : ramp(q, a+s, a+s+(b-a)*.62), o = k*(1-out); list[i].style.opacity = o.toFixed(3); list[i].style.transform = calm ? '' : `translate3d(0,${((1-k)*38-out*54).toFixed(1)}px,${((k-1)*80).toFixed(1)}px) rotateX(${((k-1)*-46).toFixed(1)}deg)`; }
  return true;
}
function setStage(stage, on) { if (stage._on !== on) { stage._on = on; stage.classList.toggle('on', on); } return on; }
function page(T, dt) {
  const n = fns.length, nar = innerWidth < innerHeight;
  if (setStage(stages[0], T < .13)) { const o = 1-ramp(T, .02, .12); $('#enter').style.opacity = o; $('#enter').style.transform = `translateY(${(1-o)*30}px)`; }
  act(stages[1], T-1, .20, .42, .74, .86); setStage(stages[2], T > 2 && T < 3);
  { const q = T-3, st = stages[3]; if (setStage(st, q > .02 && q < .985)) { const o = ramp(q, .84, .98), lv = $('#leaves'); lv.style.opacity = 1-o; lv.style.transform = calm ? '' : `translate3d(0,${-o*90}px,0) rotateX(${o*26+(ptr.sy*-4)}deg) rotateY(${ptr.sx*5}deg)`; leaves.forEach((l, i) => { const k = (q-.04-i*.078)/.15, f = calm ? 1 : back(k); l.style.opacity = clamp(k*5); l.style.transform = `rotateX(${((1-f)*-112).toFixed(1)}deg)`; l.style.setProperty('--ink-in', calm ? 1 : clamp((q-.11-i*.078)/.12).toFixed(3)); }); } }
  act(stages[4], T-4, .34, .56, .72, .80); act(stages[5], T-5, .34, .56, .72, .80); act(stages[6], T-6, .30, .50, .80, .91);
  const f = (T-7)*n; fnStages.forEach((s, i) => act(s, f-i, .14, .40, .74, .85)); if (world) world.fnSub[0] = clamp(Math.floor(f+.16), 0, n-1);
  act(stages[8], T-8, .20, .42, .80, .90); if (act(stages[9], T-9, .06, .30, .84, .95)) { const tk = $('#ticket'); tk.style.transform += ` rotateY(${(ptr.sx*9).toFixed(1)}deg)`; }
  if (photos.length && act(stages[10], T-10, .06, .28, .82, .94)) { const inn = ramp(T-10, .04, .34); spinV *= Math.exp(-dt*1.7); spin += (spinV+(calm || dragging ? 0 : 7.5))*dt; ring.style.transform = `translateZ(${-ring.dataset.r*(nar ? 1.0 : 1.05)-(1-inn)*700}px) rotateX(${-5-ptr.sy*4}deg) rotateY(${(spin+(1-inn)*-150).toFixed(2)}deg)`; }
  { const q = T-11, st = stages[11]; if (setStage(st, q > .05 && q < .93)) { const o = ramp(q, .84, .92), inn = ramp(q, .05, .2); st.style.setProperty('--veil', inn*(1-o)*(.35+.65*clamp(lit[0]*2))); const s = lit.reduce((a, b) => a+b, 0); vLines.forEach((l, i) => { const k = calm ? 1 : clamp(s-[.2, 1.9, 3.4][Math.min(2, i)]); l.style.opacity = k*(1-o); l.style.transform = `translateY(${(1-k)*16}px)`; }); const m = calm ? 1 : clamp(s-3.9); $('#meaning').style.opacity = m*(1-o); const b = $('#lightLamp'), bo = ramp(q, .14, .22)*(1-ramp(q, .58, .64))*(s > 4.6 ? 0 : 1); b.style.opacity = bo; b.style.visibility = bo < .05 ? 'hidden' : ''; } }
  for (let k = 0; k < 5; k++) { const by = T > 11.9 ? 1 : ramp(T-11, .28+k*.062, .33+k*.062), to = Math.max(by, held > k && T > 11 ? 1 : 0); lit[k] += (to-lit[k])*(calm ? 1 : 1-Math.exp(-dt*5)); if (world) world.wicks[k] = T > 10.6 ? lit[k] : 0; } if (T < 10.5) held = 0;
  { /* the last scene: first only the button to float a lamp, over open water; the words and contacts come after */
    const q = T-12, st = stages[12]; if (setStage(st, q > .1)) { st.style.setProperty('--veil', ramp(q, .58, .84).toFixed(3)); kids.get(st).forEach((n, i) => { const early = n.contains(floatBtn), a0 = early ? .12 : .58+.035*i, k = calm ? 1 : ramp(q, a0, a0+(early ? .1 : .16)); n.style.opacity = k.toFixed(3); n.style.transform = calm ? '' : `translate3d(0,${((1-k)*34).toFixed(1)}px,0)`; }); } }
  const now = Math.floor(T); if (now !== page.k) { page.k = now; menuItems.forEach(([k, b]) => k === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); if (now === 9 || now === 8) tick(true); }
}

/* ---------- touch and pointer ---------- */
const ptr = { on: false, x: 0, y: 0, vx: 0, vy: 0, sx: 0, sy: 0, tx: 0, ty: 0, down: false, last: 0 }; let dragged = 0, dragging = false, inRing = false, story = 0;
addEventListener('pointermove', e => { const x = e.clientX/innerWidth*2-1, y = 1-e.clientY/innerHeight*2, now = performance.now(), dt = Math.max(8, now-ptr.last)/1000, dx = e.clientX-(ptr.px ?? e.clientX), dy = e.clientY-(ptr.py ?? e.clientY);
  if (now-ptr.last < 120) { ptr.vx = ptr.vx*.5+(x-ptr.x)/dt*.5; ptr.vy = ptr.vy*.5+(y-ptr.y)/dt*.5; } ptr.x = x; ptr.y = y; ptr.px = e.clientX; ptr.py = e.clientY; ptr.last = now; if (e.pointerType === 'mouse') { ptr.tx = x; ptr.ty = y; }
  if (ptr.down) { dragged += Math.abs(dx)+Math.abs(dy); if (inRing) { dragging = true; spin += dx*.34; spinV = clamp(dx*.34/dt, -260, 260); } else if (story > 6.1 && story < 6.95) world && world.push(clamp(dx*.0032+dy*.0016, -.12, .12)); else if (story > 8 && story < 8.95 && world) world.mapSpin = clamp(world.mapSpin+dx*.006, -1.1, 1.1); } }, { passive: true });
addEventListener('pointerdown', e => { ptr.down = true; ptr.px = e.clientX; ptr.py = e.clientY; ptr.x = e.clientX/innerWidth*2-1; ptr.y = 1-e.clientY/innerHeight*2; ptr.vx = ptr.vy = 0; ptr.last = performance.now(); dragged = 0; inRing = !!(e.target.closest && e.target.closest('.ringWrap')); }, { passive: true });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { ptr.down = false; dragging = false; inRing = false; }, { passive: true });
if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', e => { if (e.gamma === null || !matchMedia('(pointer: coarse)').matches) return; ptr.tx = clamp(e.gamma/28, -1, 1); ptr.ty = clamp((45-(e.beta || 45))/40, -1, 1); }, { passive: true });

const sayings = [`Kee-kee! Come along${guest ? ', ' + guest : ''}.`, 'Mind the flowers.', 'A thousand lamps, and I counted them all.', 'This letter is safe with me.', 'Sunrise is at the far end.']; let saidAt = 0, said = 0, bubbleUntil = 0;
addEventListener('click', e => { if (!world || !world.ready || dragged > 12 || e.target.closest('button, a, dialog, nav, .ringWrap')) return; const b = world.screenOf(world.bird.p);
  if (b && Math.hypot(b[0]-e.clientX, b[1]-e.clientY) < Math.max(46, innerWidth*.07)) { world.bird.nod = 1.4; $('#bubble').textContent = sayings[said++%sayings.length]; bubbleUntil = performance.now()+2600; return; }
  if (story >= 1 && story < 2.4) world.poke(1.5); else if (story > 6.1 && story < 6.95) world.push(.75); else if (story > 11.1 && story < 11.7) lightNext(); else if (story > 12.1) world.floatLamp(e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2); });
$('#pushSwing').addEventListener('click', () => world && world.push(swingSide = -swingSide)); let swingSide = .8; const floatBtn = $('#floatLamp'); floatBtn.addEventListener('click', () => { if (!world) return; for (let k = 0; k < 3; k++) setTimeout(() => world.floatLamp(), k*260); });

/* ---------- start ---------- */
let world = null, smooth = 0, t0 = 0, last = 0, slow = 0, seen = 0;
const ready = () => { document.body.classList.remove('loading'); };
async function begin() {
  const all = [first, second, guest, W.plateTamil, W.plateEveryone, ...W.ribbon, 'அன்புடன் Aa'].join(' ');
  try { await Promise.race([Promise.all(['600 60px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond"', '60px "Pinyon Script"', '600 40px "Noto Serif Tamil"'].map(f => document.fonts.load(f, all))), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  document.documentElement.scrollTop = 0; if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  buildAlbum(); tick(true); setInterval(() => { if (story > 8.6 && story < 10.2) tick(false); }, 1000);
  try {
    world = window.World($('#world'), { fns });
    if (world) {
      if (Math.min(innerWidth, innerHeight) < 600 && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4)) world.quality = .84;
      world.still = calm; await world.init();
      const everyone = guest || W.plateEveryone;
      world.setPlate(Art.card(world.image('card'), everyone, { tamil: W.plateTamil, kind: W.plateKind, dear: W.plateDear, line: W.plateLine }));
      const silk = world.image('ribbon'); world.setRibbon(narrow => Art.banner(silk, `${first} & ${second}`, W.ribbon, narrow));
      if (fns.length) world.setSilks(fns.map(f => f.silk));
      pictures(); world.warm();
    }
  } catch (e) { console.error(e); world = null; }
  if (!world) document.body.classList.add('flat'); layout(true); addEventListener('resize', () => layout(false)); addEventListener('orientationchange', () => setTimeout(() => layout(true), 250));
  t0 = last = performance.now(); requestAnimationFrame(loop); setTimeout(ready, 250);
}
/* the couple's own pictures; until they are added the world shows its flower wreaths.
   A cut-out (PNG with a see-through background) stands free. An ordinary photo fills the doorway,
   and on the swing it is set inside the wreath of flowers. */
function pictures() {
  const plain = src => /\.jpe?g($|\?)/i.test(src), open = (src, done) => { const im = new Image(); im.onload = () => { try { done(im); } catch (e) { console.warn('Pictures need a web address to appear in 3D. Open the site through a web server.', e); } }; im.src = src; };
  for (const id of ['groom', 'bride']) { const src = D[id].photo; if (src) open(src, im => { world.pics[id + 'Full'] = plain(src); world.setPicture(id, im); }); }
  world.pics.coupleSeat = D.couplePictureLegs || 0; const cp = D.couplePicture; if (!cp) return;
  if (!plain(cp)) return open(cp, im => world.setPicture('couple', im));
  open('art/ph-couple.webp', ring => open(cp, im => {
    const c = el('canvas'), g = c.getContext('2d'), w = c.width = ring.naturalWidth, h = c.height = ring.naturalHeight, rx = w*.392, ry = h*.36, k = Math.max(rx*2/im.naturalWidth, ry*2/im.naturalHeight), pw = im.naturalWidth*k, ph = im.naturalHeight*k;
    g.drawImage(ring, 0, 0); g.save(); g.beginPath(); g.ellipse(w/2, h/2, rx, ry, 0, 0, 7); g.clip(); g.drawImage(im, w/2-pw/2, h/2-ph*.46, pw, ph); g.restore();
    /* lay the ring of flowers back over the photo's edge */
    const m = el('canvas'), mg = m.getContext('2d'); m.width = w; m.height = h; mg.drawImage(ring, 0, 0); mg.globalCompositeOperation = 'destination-out'; mg.beginPath(); mg.ellipse(w/2, h/2, rx*.9, ry*.87, 0, 0, 7); mg.fill(); g.drawImage(m, 0, 0);
    world.pics.coupleFramed = true; world.setPicture('couple', c);
  }));
}
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const dt = Math.min(.1, (now-last)/1000); last = now;
  const y = scrollY;
  if (calm) { const T = timeAt(y); smooth = Math.floor(T)+[0, .6, .38, .72, .6, .6, .62, (Math.floor((T-7)*fns.length)+.46)/fns.length, .56, .5, .5, .74, .99][Math.floor(T)]; }
  else {
    if (STEP) onSwipe(y, now);
    if (flight) {
      const f = flight; if (!f.t) f.t = now-dt*1000; const s = clamp((now-f.t)/1000/f.s), p = 1-s, was = smooth;
      smooth = f.a+f.v*f.s*s*p*p*p+(f.b-f.a)*s*s*(6-8*s+3*s*s); vel = (smooth-was)/Math.max(dt, .001); if (s >= 1) { smooth = f.b; vel = 0; flight = null; }
    } else if (STEP) { smooth = spot; vel = 0; }
    else {
      /* computers: the story follows the scroll like a weight on a spring, so separate wheel clicks melt into one movement. It plays at most about one scene in two seconds */
      const T = timeAt(y), gap = T-smooth;
      if (Math.abs(gap) > 3) { smooth += gap*(1-Math.exp(-dt*14)); vel = 0; }
      else {
        const k = clamp(Math.floor(smooth), 0, runs.length-1), soft = .36, w = 2/soft, x = w*dt, e = 1/(1+x+.48*x*x+.235*x*x*x), most = .9*PACE*vh/runs[k]*soft, c = clamp(smooth-T, -most, most), goal = smooth-c, m = (vel+w*c)*dt;
        vel = (vel-w*m)*e; let to = goal+(c+m)*e; if ((gap > 0) === (to > T)) { to = T; vel = 0; } smooth = to;
      }
    }
  }
  story = smooth;
  ptr.on = ptr.down || now-ptr.last < 160; const d = Math.exp(-dt*6); ptr.vx *= d; ptr.vy *= d; ptr.sx += (ptr.tx-ptr.sx)*(1-Math.exp(-dt*3.2)); ptr.sy += (ptr.ty-ptr.sy)*(1-Math.exp(-dt*3.2));
  if (world && world.ready) { world.wind = (world.wind || 0)*Math.exp(-dt*2)+clamp(vel*1.3, -2, 2)*dt*3; world.moving = !!flight || Math.abs(vel) > .02; try { world.frame(smooth, calm ? 12 : (now-t0)/1000, calm ? 1 : dt, ptr); } catch (e) { console.error(e); world = null; document.body.classList.add('flat'); }
    /* keep it smooth: draw fewer pixels on slower phones */
    if (seen++ > 50 && world) { slow = slow*.97+dt*.03; if (seen > 120 && !world.moving && slow > .024 && world.quality > .52) { world.quality *= .84; world.resize(); slow = .016; seen = 60; } } }
  page(smooth, dt);
  const bb = $('#bubble'), show = now < bubbleUntil && world; bb.classList.toggle('on', !!show); if (show) { const p = world.screenOf(world.bird.p), w = bb.offsetWidth; bb.style.transform = `translate(${clamp(p[0]-w/2, 10, innerWidth-w-10)}px, ${clamp(p[1]-92, 70, innerHeight-90)}px)`; }
}
window.INVITE_DEBUG = { get T() { return story; }, jump: t => { const k = Math.min(12, Math.floor(t)); scrollTo(0, yAt(k, t-k)); smooth = spot = t; vel = park = 0; flight = swipe = null; seenY = scrollY; }, get world() { return world; } };
begin();
})();
