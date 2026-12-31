/* ============================================================
   art.js  The few pictures that depend on the words: the card
   with the guest's name, the couple's names, and the ribbon.
   Everything else is painted ahead of time (see the art folder).
   ============================================================ */
(() => {
'use strict';
const SERIF = '"Cormorant Garamond", "Times New Roman", serif', SCRIPT = '"Pinyon Script", "Cormorant Garamond", cursive', TAMIL = '"Noto Serif Tamil", "Latha", serif';
const MAROON = '#6E0F22', BROWN = '#8A6A3A', GOLDS = ['#8A5A12', '#E9BE5A', '#FFF1B8', '#DDA53C', '#8A5A12'];
const tamil = t => /[஀-௿]/.test(t), latin = t => /^[\u0000-ɏ\s]*$/.test(t);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* the right typeface for a piece of text */
function face(text, px, o = {}) {
  if (tamil(text)) return `${o.w || 600} ${Math.round(px * (o.script ? .62 : .86))}px ${TAMIL}`;
  if (o.script && latin(text)) return `${Math.round(px)}px ${SCRIPT}`;
  return `${o.italic ? 'italic ' : ''}${o.w || 600} ${Math.round(px * (o.script ? .8 : 1))}px ${SERIF}`;
}
/* shrink until it fits */
function fit(g, text, px, max, o) { let s = px; g.font = face(text, s, o); while (s > px * .36 && g.measureText(text).width > max) { s *= .94; g.font = face(text, s, o); } return s; }
function spaced(g, text, x, y, gap) {
  const chars = [...text]; let w = 0; for (const ch of chars) w += g.measureText(ch).width + gap; w -= gap; let px = x - w / 2; g.textAlign = 'left';
  for (const ch of chars) { g.fillText(ch, px, y); px += g.measureText(ch).width + gap; } g.textAlign = 'center';
}
function gold(g, y0, y1) { const gr = g.createLinearGradient(0, y0, 0, y1); GOLDS.forEach((c, i) => gr.addColorStop(i / (GOLDS.length - 1), c)); return gr; }

/* the card held in front of the flowers. img is the painted blank card */
function card(img, guest, L) {
  const W = 1024, H = 800, c = canvas(W, H), g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = MAROON; fit(g, L.tamil, 54, 700); g.fillText(L.tamil, W / 2, 262);
  g.fillStyle = '#A0762A'; g.font = `600 23px ${SERIF}`; spaced(g, L.kind.toUpperCase(), W / 2, 306, 7);
  g.fillStyle = BROWN; g.font = `italic 500 38px ${SERIF}`; g.fillText(L.dear, W / 2, 392);
  /* the name: one line if it fits, two if it is long */
  const words = guest.split(' '), script = latin(guest); let lines = [guest];
  g.font = face(guest, 118, { script });
  if (g.measureText(guest).width > 1250 && words.length > 1) {
    let best = 1, gap = 1e9;
    for (let i = 1; i < words.length; i++) { const d = Math.abs(g.measureText(words.slice(0, i).join(' ')).width - g.measureText(words.slice(i).join(' ')).width); if (d < gap) { gap = d; best = i; } }
    lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  const px = lines.length > 1 ? 86 : 118, lh = lines.length > 1 ? 92 : 0, y0 = 512 - (lines.length - 1) * lh / 2;
  lines.forEach((t, i) => { fit(g, t, px, 820, { script }); g.fillStyle = MAROON; g.shadowColor = 'rgba(180,130,40,.35)'; g.shadowOffsetY = 2; g.fillText(t, W / 2, y0 + i * lh); g.shadowColor = 'transparent'; g.shadowOffsetY = 0; });
  g.fillStyle = BROWN; fit(g, L.line, 30, 640, { italic: true, w: 500 }); g.fillText(L.line, W / 2, 628);
  return c;
}

/* the couple's names: deep red letters edged in gold, with a pale glow so they read over any scene */
function names(first, amp, second, style) {
  const script = style !== 'serif', W = 1400, c = canvas(W, 900), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const rows = [[first, 250, 250], [amp, 120, 400], [second, 250, 590]]; let top = 1e9, bot = 0, wide = 0;
  const draw = pass => rows.forEach(([t, px, y], i) => {
    const s = fit(g, t, px, 1240, { script: script && i !== 1, italic: i === 1, w: i === 1 ? 500 : 600 }), m = g.measureText(t);
    top = Math.min(top, y - s * .86); bot = Math.max(bot, y + s * .34); wide = Math.max(wide, m.width);
    if (pass === 0) { g.shadowColor = 'rgba(255,246,222,.95)'; g.shadowBlur = 34; g.fillStyle = 'rgba(255,246,222,.9)'; g.fillText(t, W / 2, y); g.fillText(t, W / 2, y); g.shadowColor = 'transparent'; g.shadowBlur = 0; }
    else if (i === 1) { g.fillStyle = gold(g, y - s * .7, y + s * .1); g.strokeStyle = 'rgba(110,60,10,.75)'; g.lineWidth = 2.5; g.strokeText(t, W / 2, y); g.fillText(t, W / 2, y); }
    else { g.strokeStyle = gold(g, y - s * .7, y + s * .2); g.lineWidth = Math.max(4, s * .034); g.strokeText(t, W / 2, y); const gr = g.createLinearGradient(0, y - s * .7, 0, y + s * .2); gr.addColorStop(0, '#A01F36'); gr.addColorStop(1, '#5A0B1B'); g.fillStyle = gr; g.fillText(t, W / 2, y); }
  });
  draw(0); draw(1);
  /* crop to the letters */
  const pad = 60, x0 = Math.max(0, Math.floor(W / 2 - wide / 2 - pad)), y0 = Math.max(0, Math.floor(top - pad)), w = Math.min(W - x0, Math.ceil(wide + pad * 2)), h = Math.min(900 - y0, Math.ceil(bot - top + pad * 2));
  const o = canvas(w + (w & 1), h + (h & 1)); o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h); return o;
}

/* the silk banner: the couple's names, then the invitation itself on its own panel, then the last phrase.
   narrow: phones get the invitation stacked on several lines so it can be large.
   returns the canvas and where the invitation panel sits on it (middle and width, in canvas pixels) */
function banner(img, names, words, narrow) {
  const H = 640, EDGE = 88, GAP = 250, m = canvas(8, 8).getContext('2d'), it = t => ({ italic: !tamil(t), w: 600 }), wide = (t, px, o) => { m.font = face(t, px, o); return m.measureText(t).width; };
  const halves = t => { const w = t.split(' '); if (w.length < 2) return [t]; let best = null; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(' '), w.slice(i).join(' ')], l = Math.max(...a.map(x => x.length)); if (!best || l < best.l) best = { a, l }; } return best.a; };
  const big = narrow ? halves(words[0]) : [words[0]], small = words[1] || '', px = narrow ? 142 : 158, lines = big.map(t => [t, px, it(t)]), mw = Math.max(...lines.map(([t, p, o]) => wide(t, p, o)));
  if (small) { let p = narrow ? 88 : 100; while (p > 50 && wide(small, p, it(small)) > Math.max(mw, 700)) p -= 2; lines.push([small, p, it(small)]); }
  const tw = Math.max(...lines.map(([t, p, o]) => wide(t, p, o))), side = [[names, 190, { script: latin(names) }], ...words.slice(2, 3).map(t => [t, 140, it(t)])];
  const parts = [side[0], null, ...side.slice(1)].map(s => s ? { w: wide(...s), s } : { w: tw }), total = parts.reduce((a, q) => a + q.w + GAP, 0), k = Math.min(1, 4096 / total), W = Math.round(total * k), c = canvas(W, Math.round(H * k)), g = c.getContext('2d');
  g.scale(W / total, W / total); g.imageSmoothingQuality = 'high';
  const n = Math.max(1, Math.round(total / 1024)), tile = total / n;
  for (let i = 0; i < n; i++) { g.drawImage(img, 0, 72, 512, 112, i * tile, EDGE - 2, tile + 1, H - 2 * EDGE + 4); g.drawImage(img, 0, 0, 512, 46, i * tile, 0, tile + 1, EDGE); g.drawImage(img, 0, 210, 512, 46, i * tile, H - EDGE, tile + 1, EDGE); }
  const put = (t, p, o, x, y) => { g.font = face(t, p, o); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(60,4,14,.75)'; g.shadowBlur = 10; g.shadowOffsetY = 4; const gr = g.createLinearGradient(0, y - p * .5, 0, y + p * .5); gr.addColorStop(0, '#FFF9E2'); gr.addColorStop(.55, '#FFEBB0'); gr.addColorStop(1, '#F3CC74'); g.fillStyle = gr; g.fillText(t, x, y); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  let x = GAP / 2, mid = 0;
  for (const q of parts) {
    const cx = x + q.w / 2;
    if (q.s) put(...q.s, cx, H / 2);
    else { mid = cx; const lh = lines.map(([, p], i) => p * (i === lines.length - 1 && small ? 1.25 : 1.22)), sum = lh.reduce((a, b) => a + b, 0); let y = H / 2 - sum / 2; lines.forEach(([t, p, o], i) => { put(t, p, o, cx, y + lh[i] / 2); y += lh[i]; }); }
    x += q.w;
    /* a small lotus mark between phrases */
    const lx = x + GAP / 2; g.fillStyle = '#FBE08E'; for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, H / 2); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(16, -30, 0, -56); g.quadraticCurveTo(-16, -30, 0, -9); g.fill(); g.restore(); } g.beginPath(); g.arc(lx, H / 2, 10, 0, 7); g.fill(); x += GAP;
  }
  return { canvas: c, mid: mid * W / total, tw: tw * W / total };
}

window.Art = { card, names, banner, SERIF, SCRIPT, TAMIL };
})();
