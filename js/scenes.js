/* ============================================================
   scenes.js  Where everything stands and how it moves with the story.
   Three places: A the entrance and courtyard, B the long hall,
   D the garden that leads to the temple tank.
   ============================================================ */
(() => {
'use strict';
const base = window.World;
window.World = function (canvas, opt) {
  const W = base(canvas, opt); if (!W) return null;
  const { clamp, lerp, ease, ramp, hex, card, ground, need, halfW, halfH, tex, quad, depth, special, emit, setCam, cam, look, m4, ART, WHITE } = W.h;
  const kit = W.kit, gl = kit.gl, P = W.P, TAU = Math.PI * 2, PI = Math.PI, fns = (opt && opt.fns) || [], NF = Math.max(1, fns.length), CUT = 7 + .14 / NF;
  const IVORY = hex('#F8EFDA'), SHADE = [.30, .19, .12], WARM = [1, .78, .42];
  let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const back = t => { t = clamp(t); const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  /* ---------- small builders used everywhere ---------- */
  const shadow = (x, z, rx, rz, a = .34, y = .012) => ground({ mode: 4, x, z, y, w: rx * 2, d: rz * 2, tint: SHADE, a });
  /* a standing lamp with its flames; returns the flames so they can be lit */
  function lampAt(x, y, z, s, o = {}) {
    const m = ART.lamp || { w: 448, h: 904 }, c = card({ t: 'lamp', x, y, z, h: 1.41 * s }), fl = [];
    if (!o.noShadow) shadow(x, z + .05, .42 * s, .16 * s, .3, y + .012);
    const glow = card({ mode: 2, x, y: y + c.h * .88, z: z - .04, w: 1.5 * s, h: 1.5 * s, ay: .5, tint: WARM, a: .14, k: 1 }), halo = card({ mode: 4, x, y: y + c.h * .9, z: z - .02, w: 1.25 * s, h: .8 * s, ay: .5, tint: [1, .62, .16], a: .3 });
    for (const [px, py] of m.wicks || []) fl.push(card({ mode: 1, x: x + (px / m.w - .5) * c.w, y: y + (1 - py / m.h) * c.h - .012 * s, z: z + .015, w: .105 * s, h: .2 * s, k: rnd() }));
    return { c, fl, glow, halo };
  }
  /* flames for any picture that has wick points */
  const flameOf = (c, name, s = 1) => { const m = ART[name], out = []; for (const [px, py] of (m && m.wicks) || []) out.push(card({ mode: 1, x: c.x + ((c.flip ? m.w - px : px) / m.w - c.ax) * c.w, y: c.y + (c.ay - py / m.h) * c.h - .01, z: c.z + .012, w: .075 * s, h: .15 * s, k: rnd(), sway: c.sway, sf: c.sf, ph: c.ph })); return out; };
  /* a repeating strip */
  const strip = (t, x, y, z, w, h, o = {}) => { const m = ART[t] || { w: 4, h: 1 }; return card(Object.assign({ t, x, y, z, w, h, u1: w / (h * m.w / m.h) }, o)); };
  /* an arch on two pillars across the way */
  function bay(z, hx, ph, o = {}) {
    const aw = 2 * hx * 1408 / 1108;
    for (const s of [-1, 1]) { shadow(s * hx, z + .05, .42, .14); card({ t: 'pillar', x: s * hx, y: 0, z, h: ph }); }
    card({ t: 'arch', x: 0, y: ph - .04, z: z - .03, w: aw });
    if (o.swag) card({ t: 'swag', x: 0, y: ph + .22, z: z + .1, ay: 0, w: hx * 1.7, sway: .014 });
    if (o.lamp) { const l = card({ t: 'hang-lamp', x: 0, y: ph + aw * .44, z: z - .9, ay: 0, h: 1.25, sway: .03, sf: .8 }); flameOf(l, 'hang-lamp', 1.5); card({ mode: 2, x: 0, y: l.y - 1.0, z: z - .88, w: 1.5, h: 1.5, ay: .5, tint: WARM, a: .26, k: 1 }); }
    if (o.thor) strip('thoranam', 0, ph + .26, z + .16, 2 * hx + .1, .8, { ay: 0, sway: .012, sf: 1.4 });
    return aw;
  }
  /* a pair of banana plants with a garland between them */
  function gate(z, gx, o = {}) {
    for (const s of [-1, 1]) { shadow(s * gx, z + .05, .5, .18); card({ t: 'banana', x: s * gx, y: 0, z, h: 4.3, sway: .05, sf: .7, flip: s < 0 }); }
    card({ t: 'swag', x: 0, y: 3.55, z: z + .12, ay: 0, w: gx * 1.9, sway: .016 });
    if (o.bells) for (const [x, l] of [[-.5, .9], [0, 1.25], [.5, .9]]) card({ t: 'bell', x: x * gx, y: 3.3 - (x ? 0 : .28), z: z + .16, ay: 0, h: l, sway: .035, sf: 1.3 });
  }

  /* =====================================================================
     A  The entrance and the courtyard
     ===================================================================== */
  const A = { strings: [] };
  function buildA() {
    W.setEnv('A');
    const gx = A.gx = clamp(halfW(6.4) * .9, 1.02, 1.75), ph = A.ph = 3.0, aw = 2 * gx * 1408 / 1108, ah = aw * 736 / 1408, top = ph + ah;
    need('string-marigold', 'string-mix', 'string-rose', 'string-jasmine', 'parrot', 'parrot-fly', 'parrot-wing', 'petals', 'card', 'ribbon');
    ground({ t: 'floor', x: 0, z: -8, w: 44, d: 44, u1: 22, v1: 22 });
    /* far across the courtyard */
    card({ t: 'clouds', x: -9, y: 17, z: -70, w: 40, h: 14, ay: .5, u0: 0, u1: .52, v0: .04, v1: .44, fog: .35 });
    card({ t: 'clouds', x: 14, y: 13, z: -66, w: 30, h: 10, ay: .5, u0: .48, u1: 1, v0: .52, v1: .86, fog: .35 });
    for (const [x, z, s, f] of [[-10.5, -25, 1.15, 0], [10, -26, 1.25, 1], [-4.6, -27, 1.0, 1], [5.4, -28, 1.05, 0]]) card({ t: 'palm', x, y: 0, z, h: 13 * s, sway: .14, sf: .45, flip: !!f });
    card({ t: 'house', x: 0, y: 0, z: -20, w: 27 });
    /* the wedding stage */
    const mx = A.mx = clamp(halfW(6.7) * .74, 1.12, 1.95), mh = A.mh = 3.3, mz = A.mz = -7.6;
    ground({ t: 'kolam', x: 0, z: -4.3, y: .01, w: 3.5, d: 3.5 });
    for (const s of [-1, 1]) card({ t: 'pillar', x: s * mx * .9, y: 0, z: mz - 2.6, h: mh });
    strip('beam', 0, mh - .14, mz - 2.63, mx * 1.8 + 1.2, .5);
    card({ t: 'drape', x: -mx * .9 + .1, y: mh - .5, z: mz - 2.55, ax: 0, ay: 0, h: 2.9 });
    card({ t: 'drape', x: mx * .9 - .1, y: mh - .5, z: mz - 2.55, ax: 1, ay: 0, h: 2.9, flip: true });
    card({ t: 'swag', x: 0, y: mh - .55, z: mz - 2.5, ay: 0, w: mx * 1.5, sway: .015 });
    shadow(0, mz - 1.05, .95, .36, .4);
    card({ t: 'altar', x: 0, y: 0, z: mz - 1.15, w: 1.3 });
    A.fireGlow = card({ mode: 2, x: 0, y: 1.35, z: mz - 1.1, w: 3.6, h: 3.6, ay: .5, tint: [1, .62, .26], a: .34, k: 1 });
    A.fire = card({ mode: 8, x: 0, y: .66, z: mz - 1.13, w: 1.0, h: 1.55, k: .3 });
    lampAt(-1.0, 0, mz - .72, .92); lampAt(1.0, 0, mz - .72, .92);
    for (const s of [-1, 1]) flameOf(card({ t: 'hang-lamp', x: s * mx * .46, y: mh - .28, z: mz - 1.5, ay: 0, h: 1.0, sway: .03, sf: .8 }), 'hang-lamp', 1.2);
    card({ t: 'offerings', x: 0, y: .03, z: mz + .5, w: 1.55, rx: -1.02 });
    for (const s of [-1, 1]) { shadow(s * (mx - .46), mz + .3, .3, .12); card({ t: 'kalasam', x: s * (mx - .46), y: 0, z: mz + .26, h: .8 }); }
    for (const s of [-1, 1]) { shadow(s * mx, mz + .04, .42, .14); card({ t: 'pillar', x: s * mx, y: 0, z: mz, h: mh }); card({ t: 'banana', x: s * (mx + .78), y: 0, z: mz - .25, h: 4.4, sway: .05, sf: .7, flip: s > 0 }); }
    const cw = mx * 2 * 1.32, ch = cw / 3; card({ t: 'canopy', x: 0, y: mh + .543 * ch, z: mz + .05, ay: 0, w: cw, sway: .008, sf: .9 });
    /* the entrance */
    for (const s of [-1, 1]) card({ mode: 6, x: s * (aw / 2 + 6.4), y: 0, z: -.05, w: 13, h: top + .2, tint: IVORY });
    for (const s of [-1, 1]) strip('dado', s * (aw / 2 + 6.4), .98, -.04, 13, .42);
    for (const s of [-1, 1]) flameOf(card({ t: 'niche', x: s * (aw / 2 + 1.25), y: 1.38, z: -.03, h: 1.22, flip: s < 0 }), 'niche', 1.1);
    for (const s of [-1, 1]) { shadow(s * gx, .05, .42, .14); card({ t: 'pillar', x: s * gx, y: 0, z: 0, h: ph }); }
    card({ t: 'arch', x: 0, y: ph - .04, z: -.03, w: aw });
    strip('eave', 0, top - .1, .14, 27, .95);
    for (const s of [-1, 1]) { shadow(s * (gx + 1.0), .5, .5, .18); card({ t: 'banana', x: s * (gx + 1.0), y: 0, z: .5, h: 4.1, sway: .05, sf: .7, flip: s < 0 }); }
    for (const s of [-1, 1]) { shadow(s * (gx - .5), .72, .3, .12); card({ t: 'kalasam', x: s * (gx - .5), y: 0, z: .7, h: .82 }); }
    strip('thoranam', 0, ph + .26, .16, 2 * gx + .1, .8, { ay: 0, sway: .012, sf: 1.4 });
    A.top = ph - .28; A.zc = .08;
    const n = Math.max(9, Math.round((2 * gx - .5) / .15)), kinds = ['string-marigold', 'string-jasmine', 'string-mix', 'string-marigold', 'string-rose', 'string-jasmine', 'string-mix'];
    if (A.strings.length !== n) { A.strings = []; for (let i = 0; i < n; i++) A.strings.push({ x: 0, kind: kinds[i % 7], a: 0, v: 0, ph: rnd() * TAU, len: A.top - .1 - rnd() * .3, z: (i % 3) * .018 }); }
    A.strings.forEach((s, i) => { s.x = -gx + .25 + (i + .5) * (2 * gx - .5) / n; });
    ground({ t: 'kolam', x: 0, z: 2.9, y: .01, w: 2.7, d: 2.7 });
    const lx = clamp(halfW(4.6) * .7, .62, 1.6); lampAt(-lx, 0, 1.5, 1); lampAt(lx, 0, 1.5, 1);
    shadow(0, 3.0, .56, .2, .3); card({ t: 'urli', x: 0, y: 0, z: 2.95, w: clamp(halfW(3.2) * 1.3, .8, 1.3) });
    const pw = clamp(2 * halfW(4.4) * .8, 1.0, 1.9);
    A.plateSh = card({ t: 'plate', mode: 5, x: .06, y: 1.9, z: .9, ay: .5, w: pw * 1.25, h: pw * .98, tint: SHADE, a: .26, lod: 4 });
    A.plate = card({ t: 'plate', x: 0, y: 2.02, z: 2.0, ay: .5, w: pw, h: pw * 800 / 1024, k: .9, fog: 0 });
    /* light slanting into the courtyard */
    A.shafts = [-1.6, .2, 1.9].map((x, i) => card({ mode: 3, x: x - 1.2, y: 6.4, z: mz - .6 + i * .5, ay: 0, w: 1.7, h: 7.6, rz: -.34, tint: [1, .93, .74], a: .10, k: i * .37, fog: 0 }));
  }
  function curtain(time, dt, ptr, open) {
    const top = A.top, nseg = 9, hw = .064, zc = A.zc, eyeZ = cam.eye[2];
    const fade = clamp((eyeZ - zc - 1.25) / 1.3); if (fade <= 0) return;
    const px = ptr.on ? cam.eye[0] + ptr.x * halfW(Math.max(.5, eyeZ - zc)) : 1e6;
    for (const s of A.strings) {
      const tx = tex(s.kind); if (tx.state !== 2) continue;
      let f = Math.sin(time * .8 + s.ph) * .012 + W.wind * .05; const d = s.x - px; if (ptr.on) f += Math.exp(-d * d / .1) * clamp(ptr.vx, -3, 3) * .12;
      s.v += (f * 30 - s.a * 14 - s.v * 2.4) * dt; s.a = clamp(s.a + s.v * dt, -.5, .5);
      const dir = s.x < 0 ? -1 : 1, part = (dir * (A.gx - .16) - s.x) * open, L = s.len, rep = L / .465, z = zc + s.z, key = depth(s.x, top - L * .5, z);
      const at = u => [s.x + part * Math.pow(u, 1.5) + s.a * L * Math.pow(u, 1.3), top - L * u + open * L * .28 * u * u + Math.abs(s.a) * L * .1 * u * u];
      let x0 = 0, y0 = 0, nx0 = 0, ny0 = 0;
      for (let j = 0; j <= nseg; j++) {
        const u = j / nseg, a = at(u), b = at(Math.min(1, u + .02)), c = at(Math.max(0, u - .02)), tx_ = b[0] - c[0], ty_ = b[1] - c[1], l = Math.hypot(tx_, ty_) || 1, nx = -ty_ / l * hw, ny = tx_ / l * hw;
        if (j) quad(tx.t, key, false, x0 - nx0, y0 - ny0, z, x0 + nx0, y0 + ny0, z, a[0] + nx, a[1] + ny, z, a[0] - nx, a[1] - ny, z, 0, (j - 1) / nseg * rep, 1, u * rep, 1, 1, 1, fade, 0, 1, 0, 0);
        x0 = a[0]; y0 = a[1]; nx0 = nx; ny0 = ny;
      }
    }
  }
  /* camera stops: time, eye x y z, look x y z, then for wide screens: look height, look sideways, eye z */
  const CAM_A = [[0, 0, 1.72, 6.4, 0, 1.98, 0], [.55, 0, 1.7, 4.9, 0, 1.9, -2], [1.0, 0, 1.74, 3.1, 0, 1.0, -7.6, 1.7, -1.2], [1.55, 0, 1.76, 1.4, 0, .14, -7.6, 1.95, -2.4], [2.0, 0, 1.78, .9, 0, .2, -7.6, 1.95, -2.4], [2.5, 0, 1.8, .4, 0, .3, -7.6, 1.95, -2.4]];
  function frameA(T, time, dt, ptr) {
    Object.assign(look, { fog: [1, .95, .86, .028], fogP: [7, .78, 0, 0], grade: [1, 1, 1, 1], zen: [.58, .80, .94], hor: [1, .93, .80], sunD: [-.33, .42, -.84], sunC: [1, .9, .7, 1] });
    const open = ramp(T, .1, .62);
    /* the card floats, then lifts away as the flowers part */
    const up = ease(clamp((T - .08) / .44)), pl = A.plate;
    pl.y = 2.02 + Math.sin(time * 1.1) * .012 + up * 3.6; pl.z = 2.0 - up * .8; pl.rz = Math.sin(time * .7) * .008 + ptr.sx * .02; pl.a = 1 - ramp(T, .36, .5); pl.on = T < .52;
    A.plateSh.on = pl.on; A.plateSh.y = pl.y - .1; A.plateSh.a = .26 * (1 - up) * pl.a; A.plateSh.x = .06 - ptr.sx * .05;
    A.poke = (A.poke || 0) * Math.exp(-dt * 1.6); const fk = 1 + A.poke * .5;
    A.fire.s = fk; A.fireGlow.a = .30 + .1 * Math.sin(time * 6.1) * Math.sin(time * 3.7) + A.poke * .2; A.fireGlow.s = fk;
    for (const s of A.shafts) s.a = .09 * ramp(T, .6, 1.2);
    curtain(time, dt, ptr, open);
    /* sparks rising from the fire */
    for (let i = 0; i < 26; i++) {
      const sp = (time * (.16 + (i * .618 % 1) * .2) * (1 + A.poke * .6) + i * .37) % 1, a = i * 2.4 + sp * (3 + i % 5), r = (.06 + .34 * sp) * (.4 + (i * .31 % 1));
      const x = Math.cos(a) * r, y = .8 + sp * 2.4, z = A.mz - 1.1, s = .024 * (1 - sp * .5) * (1 + A.poke), al = (1 - sp) * Math.min(1, sp * 12) * (i < 12 + A.poke * 14 ? 1 : 0);
      if (al > .01) quad(null, depth(x, y, z) - .2, false, x - s, y + s, z, x + s, y + s, z, x + s, y - s, z, x - s, y - s, z, -1, -1, 1, 1, 1, .62, .2, al * 1.6, 2, 0, 0, 0);
    }
  }

  /* =====================================================================
     silk: the ribbon between A and B, and one hanging per function
     ===================================================================== */
  function drawCloth(texName, Wm, C, S, cols) {
    const tx = tex(texName); if (tx.state !== 2) return; const p = P.cloth.ready(); gl.useProgram(p.p);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    gl.uniformMatrix4fv(p.u.uVP, false, cam.vp); gl.uniformMatrix4fv(p.u.uW, false, Wm); gl.uniform4fv(p.u.uC, C); gl.uniform4fv(p.u.uS, S); gl.uniform1f(p.u.uT, W.time); gl.uniform3fv(p.u.uCam, cam.eye); gl.uniform4fv(p.u.uGrade, look.grade);
    if (cols) { gl.uniform3fv(p.u.uCol0, cols[0]); gl.uniform3fv(p.u.uCol1, cols[1]); gl.uniform3fv(p.u.uCol2, cols[2]); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t); gl.uniform1i(p.u.uTex, 0); W.clothMesh.draw();
  }
  /* the silk banner flies in, stops with its whole invitation in view, and flies on.
     While it is stopped, an ivory mist behind it hides the change from the courtyard to the hall. */
  let bannerOf = null, bannerNarrow = null;
  function makeBanner() { if (!bannerOf) return; const nar = cam.asp < 1; if (nar === bannerNarrow) return; bannerNarrow = nar; const b = bannerOf(nar); W.setCanvas('ribbon-text', b.canvas, { repeat: 'x', m: { mid: b.mid, tw: b.tw } }); }
  function ribbon(T) {
    const p = T - 2; if (p <= 0 || p >= 1) return; const tx = tex('ribbon-text'); if (tx.state !== 2) return;
    const m = tx.m, d = 3, hw = halfW(d), hh = halfH(d), u = Math.min(2 * hw * .86 / m.tw, 2 * hh * .46 / m.h), len = Math.max(m.w * u, 3 * hw), rep = len / (m.w * u);
    const far = p < .34 ? Math.pow(1 - p / .34, 2) : p > .66 ? -Math.pow((p - .66) / .34, 2) : 0, off = far * (hw + len / 2), mv = Math.min(1, Math.abs(far) * 3);
    const f = cam.fwd, r = cam.right, up = cam.up, at = (a, b, z) => [0, 1, 2].map(i => cam.eye[i] + f[i] * z + r[i] * a + up[i] * b), c = at(off, 0, d);
    const mist = clamp((.09 - Math.abs(p - .5)) / .055);
    if (mist > 0) { const q = at(0, 0, d + 1), X = hw * 3, Y = hh * 3, v = (a, b) => [0, 1, 2].map(i => q[i] + r[i] * a * X + up[i] * b * Y), a = v(-1, 1), b = v(1, 1), e = v(1, -1), g = v(-1, -1); quad(null, -95, false, ...a, ...b, ...e, ...g, -1, -1, 1, 1, .99, .955, .875, ease(mist), 7, 0, 0, .98); }
    special(-100, () => drawCloth('ribbon-text', m4.trs(c[0], c[1], c[2], Math.asin(clamp(f[1], -1, 1)), Math.atan2(-f[0], -f[2]), -.035), [0, .5 * rep - m.mid / m.w, .22 + .5 * mv, 1.3], [len, m.h * u, .07 + .22 * mv, rep]), false);
  }
  let silkCols = fns.map(f => (f.silk || ['#B21F36', '#7E1226', '#1F8C6E']).map(hex));
  function hangings(T) {
    const f = (T - 7) * NF; if (f <= 0 || T >= 8) return; const tx = tex('silk'); if (tx.state !== 2) return;
    const d = 2.3, hh = halfH(d) * 2.16, bw = Math.min(halfW(d) * 2.08, hh * .6), cols = Math.max(1, Math.ceil(halfW(d) * 2.02 / bw) | 1);
    for (let i = 0; i < NF; i++) {
      const q = f - i; if (q <= 0 || q > 1.2) continue; const last = i === NF - 1, un = ease(q / .14) * (last ? 1 - ease((q - .86) / .14) : 1); if (un <= .002) continue;
      for (let k = 0; k < cols; k++) {
        const off = (k - (cols - 1) / 2) * bw * .975, x = cam.eye[0] + off, y = cam.eye[1] + hh * .5, z = cam.eye[2] - d - i * .02 - Math.abs(off) * .03;
        special(-90 + i, () => drawCloth('silk', m4.trs(x, y, z), [1, 0, un, i * 3.1 + k * 1.7], [bw, hh, 0, 1], silkCols[i] || silkCols[0]), false);
      }
    }
  }

  /* =====================================================================
     B  The long hall: the letter, the groom's door, the bride's door, the swing
     ===================================================================== */
  const B = { swing: { a: 0, v: 0 }, par: { o: [0, 3.75, -33.5], rx: 0 }, doors: [] }, ZT = -5, ZG = -13, ZB = -25, ZS = -33.5, CEIL = 4.56;
  function door(z, who) {
    const fs = clamp(2 * halfW(4.4) * .96 / 2.19, .78, 1.16), hx = B.hx, fw = 2.19 * fs, fh = 3.2 * fs, ow = 1.4 * fs, d = { z, fs, who };
    for (const s of [-1, 1]) card({ mode: 6, x: s * (fw * .46 + 5), y: 0, z: z - .03, w: 10, h: CEIL, tint: IVORY });
    card({ mode: 6, x: 0, y: fh - .1, z: z - .03, w: fw, h: CEIL - fh + .1, tint: IVORY });
    for (const s of [-1, 1]) strip('dado', s * (fw * .46 + 5), .98, z - .02, 10, .42);
    d.alcove = card({ t: 'alcove', x: 0, y: .04, z: z - .55, h: 2.75 * fs, nf: 1 });
    const pic = tex('pic-' + who).state === 2;
    /* an ordinary photo fills the doorway; a cut-out stands in it; with neither, a wreath */
    const full = pic && W.pics[who + 'Full']; d.py = (pic ? (full ? .09 : .12) : .34) * fs;
    d.pic = pic ? card({ t: 'pic-' + who, x: 0, y: d.py, z: z - .3, h: (full ? 2.62 : 2.3) * fs, nf: 1 }) : card({ t: 'ph-portrait', x: 0, y: d.py, z: z - .3, h: 2.06 * fs, nf: 1 });
    if (pic && d.pic.w > ow * 1.02) { d.pic.s = ow * 1.02 / d.pic.w; }
    d.glow = card({ mode: 2, x: 0, y: 1.5 * fs, z: z - .4, w: 3.2 * fs, h: 3.6 * fs, ay: .5, tint: [1, .86, .55], a: 0 });
    d.L = card({ t: 'door-leaf', x: -ow / 2, y: .095 * fs, z: z + .01, ax: 0, h: 2.6 * fs });
    d.R = card({ t: 'door-leaf', x: ow / 2, y: .095 * fs, z: z + .01, ax: 1, h: 2.6 * fs, flip: true });
    card({ t: 'door-frame', x: 0, y: 0, z: z + .03, h: fh });
    card({ t: 'swag', x: 0, y: fh * .965, z: z + .1, ay: 0, w: fw * .9, sway: .012 });
    const ph = Math.min(.8, CEIL - fh - .52); if (ph > .42) { card({ t: 'ph-photo', x: 0, y: fh + .42 + ph * .109, z: z + .04, h: ph * .781 }); card({ t: 'frame', x: 0, y: fh + .42, z: z + .05, h: ph }); }
    const lx = Math.max(fw * .5 + .32, Math.min(hx - .1, 1.5)); d.lamps = [lampAt(-lx, 0, z + .55, .86), lampAt(lx, 0, z + .55, .86)];
    for (const s of [-1, 1]) { shadow(s * (lx + .8), z + .4, .3, .12); card({ t: 'kalasam', x: s * (lx + .8), y: 0, z: z + .36, h: .8 }); }
    return d;
  }
  function buildB() {
    W.setEnv('B'); need('silk', 'ribbon', 'parrot', 'parrot-fly', 'parrot-wing', 'petals');
    const hx = B.hx = clamp(halfW(4.4) * .93, 1.05, 2.0), ph = 3.0, wx = hx + 1.5;
    ground({ t: 'grass', x: 0, z: -52, w: 90, d: 60, u1: 45, v1: 30 });
    ground({ t: 'floor', x: 0, z: -15, w: 2 * wx + .2, d: 46, u1: wx + .1, v1: 23 });
    card({ t: 'ceiling', ground: true, rx: PI / 2, ax: .5, ay: .5, x: 0, y: CEIL, z: -13, w: 2 * wx, h: 37, u1: wx, v1: 18.5 });
    for (const s of [-1, 1]) {
      card({ mode: 6, ground: true, x: s * wx, y: 0, z: -13, ry: s * PI / 2, w: 37, h: CEIL, tint: IVORY });
      strip('dado', s * (wx - .01), .98, -13, 37, .42, { ry: s * PI / 2, ground: true });
      for (const z of [-2, -9, -17, -21, -29]) { card({ t: 'niche', ground: true, x: s * (wx - .02), y: 1.4, z, ry: s * PI / 2, h: 1.2 }); card({ mode: 1, x: s * (wx - .12), y: 1.74, z: z + s * .26, w: .08, h: .16, k: rnd() }); }
    }
    /* the garden beyond the hall, seen past the swing */
    card({ t: 'clouds', x: -6, y: 15, z: -90, w: 40, h: 14, ay: .5, u0: 0, u1: .52, v0: .04, v1: .44, fog: .35 });
    for (const [x, z, s, f] of [[-7.5, -47, 1.1, 0], [7, -48, 1.2, 1], [-2.6, -50, .95, 1], [3.6, -51, 1.0, 0]]) card({ t: 'palm', x, y: 0, z, h: 12 * s, sway: .14, sf: .45, flip: !!f });
    card({ t: 'garden', x: 0, y: 0, z: -44, w: 36 });
    /* sunlight through the left wall */
    B.shafts = [-1, -7, -11, -19, -23, -29].map((z, i) => card({ mode: 3, x: -1.4, y: CEIL + .3, z, ay: 0, w: 1.5, h: 5.6, rz: -.42, tint: [1, .93, .72], a: .11, k: i * .31, fog: 0 }));
    /* arches down the hall */
    bay(0, hx, ph, { swag: 1 }); bay(-4, hx, ph, { lamp: 1 }); bay(-8.6, hx, ph, {}); bay(-17, hx, ph, { lamp: 1 }); bay(-21, hx, ph, {}); bay(-29.4, hx, ph, { thor: 1 });
    /* the families' tray */
    const tw = clamp(2 * halfW(3.8) * .92, 1.05, 1.72); shadow(0, ZT + .1, tw * .5, .22, .34);
    B.tray = card({ t: 'thamboolam', x: 0, y: 0, z: ZT, w: tw, nf: 1 });
    const tl = card({ t: 'hang-lamp', x: 0, y: CEIL - .1, z: ZT - .6, ay: 0, h: 1.5, sway: .03, sf: .8 }); flameOf(tl, 'hang-lamp', 1.7);
    /* the two doors */
    B.doors = [door(ZG, 'groom'), door(ZB, 'bride')];
    /* the swing, in the open pavilion at the end */
    const sw = B.sw = clamp(2 * halfW(4.9) * .9 / 2.13, .7, 1.12), L = B.L = 3.75 - .64, par = B.par;
    strip('beam', 0, 3.62, ZS - .05, 2 * hx + 2.4, .5);
    for (const s of [-1, 1]) { shadow(s * (hx + .55), ZS - .2, .5, .18); card({ t: 'banana', x: s * (hx + .55), y: 0, z: ZS - .25, h: 4.3, sway: .05, sf: .7, flip: s < 0 }); }
    shadow(0, ZS, 1.0 * sw, .26, .3);
    const cx = 378 / 896 * 2.13 * sw;
    for (const s of [-1, 1]) { strip('chain', s * cx, 0, -.02, .055, L - .06, { ay: 0, par, u1: 1, v1: (L - .06) / .39 }); strip('string-jasmine', s * cx, 0, 0, .1, L - .1, { ay: 0, par, u1: 1, v1: (L - .1) / .4 }); }
    const pic = tex('pic-couple').state === 2;
    B.couple = pic ? card({ t: 'pic-couple', x: 0, y: -L + (W.pics.coupleFramed ? .02 : .03), z: .04, par, w: (W.pics.coupleFramed ? 1.72 : 1.5) * sw }) : card({ t: 'ph-couple', x: 0, y: -L + .02, z: .04, par, w: 1.72 * sw });
    if (pic && !W.pics.coupleFramed) B.couple.y = -L + .03 - B.couple.h * (W.pics.coupleSeat || 0);
    B.plank = card({ t: 'swing', x: 0, y: -L, z: .06, par, ay: 204 / 384, w: 2.13 * sw });
    for (const s of [-1, 1]) lampAt(s * (hx + .2), 0, ZS + 1.2, .9);
  }
  const CAM_B = [[2.5, 0, 1.7, 4.2, 0, 1.75, -5], [3.0, 0, 1.68, 1.6, 0, 1.5, -5, 1.4, -.6], [3.72, 0, 1.62, -1.15, 0, 1.36, -5.2, 1.15, -1.3, -.3], [4.15, 0, 1.64, -5.6, 0, 1.66, -13, 1.75, -1.5, -4.2], [4.6, 0, 1.66, -8.6, 0, 1.6, -13, 1.85, -1.8, -6.3], [4.8, 0, 1.66, -10, 0, 1.62, -16, 1.8, -1.2, -8], [5.0, 0, 1.66, -13.4, 0, 1.65, -22, 1.75, 0, -12.4], [5.2, 0, 1.66, -16.8, 0, 1.66, -25, 1.75, .9, -15.8],
    [5.6, 0, 1.66, -20.6, 0, 1.6, -25, 1.85, 1.8, -18.3], [5.8, 0, 1.66, -22, 0, 1.62, -28, 1.8, 1.2, -20], [6.0, 0, 1.66, -25.2, 0, 1.6, -33.5, 1.6, 0, -24.4], [6.2, 0, 1.64, -27.3, 0, 1.4, -33.5, 1.55, -.8, -26.4], [6.62, 0, 1.6, -28.6, 0, .96, -33.5, 1.6, -1.55, -27.5], [7.0, 0, 1.6, -29.2, 0, 1.0, -33.5, 1.6, -1.55, -27.9], [7.3, 0, 1.6, -29.4, 0, 1.0, -33.5, 1.6, -1.55, -28]];
  function frameB(T, time, dt, ptr) {
    Object.assign(look, { fog: [1, .94, .82, .034], fogP: [5, .8, 0, 0], grade: [1, .99, .955, 1], zen: [.58, .80, .94], hor: [1, .93, .80], sunD: [-.5, .4, -.76], sunC: [1, .9, .7, 1] });
    B.doors.forEach((d, i) => {
      const q = T - (4 + i), o = back(clamp((q - .16) / .36)), gone = ramp(q, .74, .86);
      d.L.ry = o * 1.86; d.R.ry = -o * 1.86; d.glow.a = .5 * ease(clamp((q - .16) / .3)) * (1 - gone);
      d.pic.a = 1 - gone; d.pic.y = d.py + ease(gone) * .5 + Math.sin(time * .9 + i) * .006; d.alcove.a = 1 - gone;
    });
    /* the swing answers a push, then settles */
    const s = B.swing; s.v += (-s.a * 4.4 - s.v * .42 + Math.sin(time * .9) * .02) * dt; s.a = clamp(s.a + s.v * dt, -.6, .6); B.par.rx = W.still ? 0 : s.a;
  }

  /* =====================================================================
     D  The garden path: the map, the date, the album, the lamp, the temple tank
     ===================================================================== */
  const D = { lamps: [], wick: [], path: [] }, ZM = -6, ZD = -18, ZA = -26, ZL = -34, ZW = -40, WY = -.62;
  function buildD() {
    W.setEnv('D'); need('silk', 'parrot', 'parrot-fly', 'parrot-wing', 'petals', 'float-lamp', 'pin');
    const gx = D.gx = clamp(halfW(4.6) * 1.02, 1.25, 2.5);
    /* the far bank, mirrored in the water before the water itself is laid over it */
    const far = (o, mir) => { card(o); if (mir) card(Object.assign({}, o, { y: 2 * WY - o.y, sy: -1, ground: true, a: .34, sway: 0, lod: 2.6 })); };
    card({ t: 'clouds', x: -16, y: 20, z: -130, w: 60, h: 20, ay: .5, u0: 0, u1: .52, v0: .04, v1: .44, fog: .3 });
    card({ t: 'clouds', x: 20, y: 15, z: -120, w: 46, h: 15, ay: .5, u0: .48, u1: 1, v0: .52, v1: .86, fog: .3 });
    far({ t: 'gopuram', x: 0, y: 0, z: -84, h: 30 }, 1);
    for (const [x, z, s, f] of [[-13, -80, 1.3, 0], [14, -81, 1.4, 1], [-22, -82, 1.2, 1], [23, -83, 1.25, 0], [-8, -86, 1.0, 1], [8.5, -87, 1.05, 0]]) far({ t: 'palm', x, y: 0, z, h: 13 * s, sway: .14, sf: .45, flip: !!f }, 1);
    strip('temple-wall', 0, 0, -78, 96, 3.2); card({ t: 'temple-wall', ground: true, x: 0, y: 2 * WY, z: -78, w: 96, h: 3.2, sy: -1, u1: 96 / 4.27, a: .4, lod: 2 });
    D.sunGlow = card({ mode: 2, x: 9, y: 9, z: -110, w: 70, h: 70, ay: .5, tint: [1, .86, .56], a: .0, fog: 0 });
    /* the lawn and the path go over the mirrored far bank, the water over them */
    ground({ t: 'grass', x: 0, z: -13.5, w: 120, d: 51, u1: 60, v1: 25.5 });
    ground({ t: 'floor', x: 0, z: -16, w: 3.4, d: 44, u1: 1.7, v1: 22 });
    /* the water and its lotuses */
    D.water = ground({ special: 1, x: 0, y: WY, z: -60, w: 110, d: 40 });
    for (let i = 0; i < 26; i++) { const x = (rnd() - .5) * 26, z = -41.5 - rnd() * 16, s = .5 + rnd() * .5; ground({ t: 'lotus-pad', x, y: WY + .01, z, w: s, d: s * .9, rz: rnd() * TAU }); if (i % 3 === 0) card({ t: 'lotus', x: x + .1, y: WY, z: z + .1, w: .5 + rnd() * .3, sway: .01, sf: .9 }); }
    /* steps down to the water */
    for (let k = 0; k < 4; k++) { ground({ t: 'stone', x: 0, y: -k * .2, z: -38.3 - k * .42, w: 26, d: .42, u1: 13, v1: .42 }); }
    /* along the path */
    for (const z of [-1.5, -11, -22, -30.5]) for (const s of [-1, 1]) { const u = card({ t: 'urli', x: s * (1.7 + .52), y: 0, z, w: .9 }); shadow(u.x, z + .05, .42, .14, .26); }
    gate(-10.4, gx, {}); gate(ZD, gx, { bells: 1 });
    /* the map */
    const mw = D.mw = clamp(2 * halfW(3.5) * .86, 1.15, 1.9);
    D.mapSh = shadow(0, ZM + .1, mw * .5, mw * .3, .3);
    D.map = card({ t: 'map', x: 0, y: 1.02, z: ZM, ay: .5, w: mw, rx: -.86 });
    D.pin = card({ t: 'pin', x: 0, y: 0, z: ZM, w: .15 * mw / 1.5, nf: 0 }); D.pinSh = card({ mode: 4, x: 0, y: 0, z: 0, w: .12, h: .07, ay: .5, rx: -.86, tint: SHADE, a: 0 });
    /* the album's pavilion */
    for (const s of [-1, 1]) { shadow(s * gx, ZA + .05, .42, .14); card({ t: 'pillar', x: s * gx, y: 0, z: ZA, h: 3.3 }); card({ t: 'drape', x: s * (gx - .12), y: 2.9, z: ZA + .06, ax: s < 0 ? 0 : 1, ay: 0, h: 2.8, flip: s > 0 }); }
    strip('beam', 0, 3.18, ZA - .02, 2 * gx + 1.3, .5); card({ t: 'swag', x: 0, y: 3.0, z: ZA + .1, ay: 0, w: gx * 1.5, sway: .014 });
    /* the blessing lamp on its carpet of flowers */
    ground({ t: 'rangoli', x: 0, y: .012, z: ZL, w: 3.3, d: 3.3 });
    for (const s of [-1, 1]) { shadow(s * (gx + .1), ZL - .55, .42, .14); card({ t: 'pillar', x: s * (gx + .1), y: 0, z: ZL - .6, h: 3.3 }); }
    strip('beam', 0, 3.18, ZL - .62, 2 * gx + 1.5, .5);
    for (const [x, l] of [[-.72, 1.0], [-.36, 1.35], [.36, 1.35], [.72, 1.0]]) card({ t: 'bell', x: x * gx, y: 3.0, z: ZL - .5, ay: 0, h: l, sway: .035, sf: 1.3 });
    D.big = lampAt(0, 0, ZL, 1.56); D.big.c.nf = 1;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39, x = Math.cos(a) * 1.25, z = ZL + Math.sin(a) * .9; const dy = card({ t: 'diya', x, y: .0, z, w: .2 }); flameOf(dy, 'diya', .8); }
    /* lamps set afloat by the guests */
    D.floats = D.floats || [];
  }
  function mapPoint(u, v, lift = 0) {
    const m = D.map, lx = (u - .5) * m.w, ly = (.5 - v) * m.h, cz = Math.cos(m.rz), sz = Math.sin(m.rz), a = lx * cz - ly * sz, b = lx * sz + ly * cz, cx = Math.cos(m.rx), sx = Math.sin(m.rx);
    return [m.x + a, m.y + b * cx - lift * sx, m.z + b * sx + lift * cx];
  }
  function drawWater() {
    const p = W.useCard(P.water), w = D.water, y = w.y, x0 = -55, x1 = 55, z0 = ZW, z1 = -78; gl.enable(gl.BLEND);
    /* one quad, written straight into a tiny buffer */
    if (!D.wbuf) { D.wvao = gl.createVertexArray(); gl.bindVertexArray(D.wvao); D.wbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, D.wbuf); const v = []; for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]]) v.push(x, y, z, 0, 0, 1, 1, 1, 1, 0, 1, 0, 0); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); let off = 0; [3, 2, 4, 4].forEach((n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 52, off); off += n * 4; }); }
    gl.bindVertexArray(D.wvao); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.bindVertexArray(null);
  }
  const CAM_D = [[7, 0, 1.7, 4, 0, 1.5, -6], [8.0, 0, 1.72, 1.2, 0, 1.2, -6, 1.2, .4], [8.56, 0, 1.84, -2.7, 0, .96, -6, .92, .85, -2.2], [9.0, 0, 1.72, -8.6, 0, 1.9, -18, 1.9, 0], [9.5, 0, 1.7, -12.6, 0, 2.15, -18, 1.9], [10.0, 0, 1.7, -19.6, 0, 2.0, -26, 1.8], [10.5, 0, 1.7, -21.4, 0, 2.05, -26, 1.75, 0, -20.2], [11.0, 0, 1.7, -26.6, 0, 1.9, -34, 1.6, -.9],
    [11.74, 0, 1.68, -28, 0, 2.27, -34, 1.5, -1.75, -27.4], [12.06, .95, 1.74, -33.2, .5, 2.0, -60, 2.6], [12.36, 0, 1.9, -36.8, 0, .7, -70, 5.5, -3], [12.56, 0, 1.92, -37, 0, 1.6, -72, 7, -5], [12.99, 0, 2.05, -37.5, 0, 7.2, -84, 12.5, -9], [14, 0, 2.05, -37.5, 0, 7.2, -84, 12.5, -9]];
  function frameD(T, time, dt, ptr) {
    const gold = ramp(T, 11.9, 12.8);
    Object.assign(look, { fog: [1, lerp(.96, .93, gold), lerp(.88, .78, gold), .013], fogP: [9, .74, 0, 0], grade: [1 + .03 * gold, 1 - .01 * gold, 1 - .07 * gold, 1], zen: [lerp(.56, .62, gold), lerp(.80, .80, gold), lerp(.95, .93, gold)], hor: [1, lerp(.93, .88, gold), lerp(.80, .66, gold)], sunD: [.1, lerp(.42, .2, gold), -.9], sunC: [1, .88, .62, 1 + gold] });
    D.sunGlow.a = .5 * gold;
    /* the map turns under a finger; the pin drops onto the place */
    const m = D.map, q = T - 8, mi = ART.map || {}; m.rz = W.mapSpin * .5 + Math.sin(time * .5) * .02; m.y = 1.02 + Math.sin(time * .9) * .012; m.a = 1 - ramp(q, .9, 1.0);
    const pp = mi.pin || [632, 452], drop = clamp((q - .26) / .2), bounce = drop < 1 ? (1 - drop) * (1 - drop) * 1.6 : Math.abs(Math.sin((q - .46) * 26)) * .05 * Math.exp(-(q - .46) * 14), pt = mapPoint(pp[0] / 1024, pp[1] / 1024, .004 + bounce);
    D.pin.x = pt[0]; D.pin.y = pt[1]; D.pin.z = pt[2] + .01; D.pin.a = clamp(drop * 4) * m.a; D.pin.on = q > .2;
    const ps = mapPoint(pp[0] / 1024, pp[1] / 1024, .004); D.pinSh.x = ps[0]; D.pinSh.y = ps[1]; D.pinSh.z = ps[2] + .005; D.pinSh.rz = m.rz; D.pinSh.a = .4 * drop * m.a / (1 + bounce * 8);
    D.mapSh.a = .3 * m.a; const mk = depth(m.x, m.y, m.z); D.pin.bias = mk - .3 - depth(D.pin.x, D.pin.y + D.pin.h * .5, D.pin.z); D.pinSh.bias = mk - .12 - depth(D.pinSh.x, D.pinSh.y, D.pinSh.z);
    /* marigold dots trace the road to the place */
    const path = mi.path || []; for (let i = 0; i < 22 && path.length > 1; i++) {
      const u = i / 21, f = u * (path.length - 1), k = Math.min(path.length - 2, Math.floor(f)), w = f - k, px = lerp(path[k][0], path[k + 1][0], w), py = lerp(path[k][1], path[k + 1][1], w), on = clamp((q - .34 - u * .22) * 14) * m.a; if (on <= 0) continue;
      const c = mapPoint(px / 1024, py / 1024, .012), s = .016 * D.mw * (1 + .25 * Math.sin(time * 4 - i * .7));
      quad(null, mk - .2, false, c[0] - s, c[1] + s, c[2], c[0] + s, c[1] + s, c[2], c[0] + s, c[1] - s, c[2], c[0] - s, c[1] - s, c[2], -1, -1, 1, 1, 1, .5, .08, on * 1.5, 2, 0, 0, 0);
    }
    /* the five wicks of the blessing lamp */
    D.big.fl.forEach((f, k) => { const v = clamp(W.wicks[k] || 0); f.a = v; f.s = .6 + .4 * v; }); const lit = W.wicks.reduce((a, b) => a + clamp(b), 0) / 5; D.big.glow.a = .16 * lit; D.big.glow.s = 1 + lit * .4; D.big.halo.a = .46 * lit;
    /* lamps on the water drift away slowly */
    const tx = tex('float-lamp');
    for (const f of D.floats) {
      f.t += dt; f.z -= dt * .24; f.x += Math.sin(f.t * .3 + f.ph) * dt * .07; const a = clamp(f.t * 1.5) * clamp((74 + f.z) / 8), bob = Math.sin(f.t * 1.4 + f.ph) * .02, w = .72, h = .54;
      if (a <= 0 || tx.state !== 2) continue; const key = depth(f.x, WY, f.z);
      /* its light lying on the water, the lotus lamp, the flame, a warm glow */
      quad(null, key + .02, false, f.x - .3, WY + .02, f.z + .02, f.x + .3, WY + .02, f.z + .02, f.x + .24, WY - 1.9, f.z + .02, f.x - .24, WY - 1.9, f.z + .02, -1, -1, 1, 1, 1, .7, .3, a * .34, 3, 0, 0, f.ph);
      quad(tx.t, key, false, f.x - w / 2, WY + h - .1 + bob, f.z, f.x + w / 2, WY + h - .1 + bob, f.z, f.x + w / 2, WY - .1 + bob, f.z, f.x - w / 2, WY - .1 + bob, f.z, 0, 0, 1, 1, 1, 1, 1, a, 0, 1, 0, 0);
      const fx = f.x + .15, fy = WY + .42 + bob; quad(null, key - .01, false, fx - .075, fy + .2, f.z, fx + .075, fy + .2, f.z, fx + .075, fy - .06, f.z, fx - .075, fy - .06, f.z, -1, -1, 1, 1, 1, 1, 1, a, 1, 0, 0, f.ph);
      quad(null, key - .02, false, fx - .8, fy + .8, f.z, fx + .8, fy + .8, f.z, fx + .8, fy - .8, f.z, fx - .8, fy - .8, f.z, -1, -1, 1, 1, 1, .7, .3, a * .26, 2, 0, 0, 1);
    }
    D.floats = D.floats.filter(f => f.z > -74);
  }
  W.floatLamp = (nx, ny) => {
    let x, z;
    if (nx !== undefined) { const tn = Math.tan(cam.fov / 2), dx = cam.fwd[0] + cam.right[0] * nx * tn * cam.asp + cam.up[0] * ny * tn, dy = cam.fwd[1] + cam.up[1] * ny * tn, dz = cam.fwd[2] + cam.right[2] * nx * tn * cam.asp + cam.up[2] * ny * tn; if (dy < -.02) { const t = (WY - cam.eye[1]) / dy; x = cam.eye[0] + dx * t; z = cam.eye[2] + dz * t; } }
    if (x === undefined || z > ZW - 1.5 || z < -70) { x = (rnd() - .5) * 8; z = ZW - 6 - rnd() * 9; }
    D.floats.push({ x, z, t: 0, ph: rnd() * 6 }); if (D.floats.length > 28) D.floats.shift();
  };

  /* =====================================================================
     the parrot
     ===================================================================== */
  const bird = W.bird; Object.assign(bird, { p: [.5, 3, 2], face: -1, fly: 0, env: 'A' });
  function perch(T) {
    if (T < 2.5) { const pl = A.plate; if (T < .1) return [pl.x + pl.w * .3, pl.y + pl.h * .5 - .015, pl.z + .02, -1]; if (T < 2.15) return [-A.mx + .5, A.mh - .12, A.mz + .12, 1]; return [3.5, 6, -5, 1]; }
    if (T < CUT) {
      if (T < 4.02) return [-B.tray.w * .36, B.tray.h * .52, ZT + .06, 1];
      for (let i = 0; i < 2; i++) if (T < 5.0 + i) { const d = B.doors[i]; return [(i ? -1 : 1) * .62 * d.fs, 3.2 * d.fs - .02, d.z + .08, i ? 1 : -1]; }
      const c = Math.cos(B.par.rx), s = Math.sin(B.par.rx), lx = -B.sw * .98, ly = -B.L + .12; return [lx, 3.75 + ly * c, ZS + ly * s + .08, 1];
    }
    if (T < 8.95) { const c = mapPoint(.1, .08, .02); return [c[0], c[1], c[2], 1]; }
    if (T < 9.95) return [-.42 * D.gx, 3.22, ZD + .16, 1];
    if (T < 10.95) return [D.gx - .52, 3.2, ZA + .1, -1];
    if (T < 12.02) return [-D.gx + .42, 3.2, ZL - .5, 1];
    return [4 + (T - 12) * 9, 7 + (T - 12) * 6, -60, 1];
  }
  function drawBird(T, time, dt, env) {
    const tg = perch(T), p = bird.p; if (!tg) return;
    if (bird.env !== env) { bird.env = env; p[0] = tg[0] + 2.2; p[1] = tg[1] + 1.6; p[2] = tg[2] + 2.5; }
    const dx = tg[0] - p[0], dy = tg[1] - p[1], dz = tg[2] - p[2], d = Math.hypot(dx, dy, dz);
    if (d > .03) { const sp = Math.min(d / Math.max(dt, .001), 1.4 + d * 1.6), k = sp * dt / d; p[0] += dx * k; p[1] += dy * k + Math.sin(time * 9) * .004 * Math.min(1, d); p[2] += dz * k; if (d > .12) bird.fly = Math.min(1, bird.fly + dt * 6); if (Math.abs(dx) > .05) bird.face = dx > 0 ? 1 : -1; }
    else { p[0] = tg[0]; p[1] = tg[1]; p[2] = tg[2]; bird.fly = Math.max(0, bird.fly - dt * 5); bird.face = tg[3]; }
    bird.nod = Math.max(0, bird.nod - dt * 1.6);
    const key = depth(p[0], p[1], p[2]) - .25, fl = bird.face < 0, S = 1.25;
    const put = (name, ax, ay, w, h, ox, oy, rz, sy, tint, kb) => {
      const tx = tex(name); if (tx.state !== 2) return; const cz = Math.cos(rz), sz = Math.sin(rz), x0 = -ax * w, x1 = x0 + w, y1 = ay * h * sy, y0 = y1 - h * sy, f = fl ? -1 : 1;
      const c = (lx, ly) => [p[0] + (ox + lx * cz - ly * sz) * f, p[1] + oy + lx * sz + ly * cz, p[2]], a = c(x0, y1), b = c(x1, y1), e = c(x1, y0), g = c(x0, y0);
      quad(tx.t, key + kb, false, a[0], a[1], a[2], b[0], b[1], b[2], e[0], e[1], e[2], g[0], g[1], g[2], 0, 0, 1, 1, tint, tint, tint, 1, 0, .5, 0, 0);
    };
    if (bird.fly > .5) {
      const ph = time * 22, tilt = clamp(dy * .6, -.4, .4);
      put('parrot-wing', .134, .852, .32 * S, .25 * S, .03 * S, .03 * S, tilt + .2, .25 + .75 * Math.sin(ph), .78, .02);
      put('parrot-fly', .5, .5, .41 * S, .16 * S, 0, 0, tilt, 1, 1, .01);
      put('parrot-wing', .134, .852, .32 * S, .25 * S, .02 * S, .02 * S, tilt + .1, .2 + .8 * Math.sin(ph - .5), 1, 0);
    } else put('parrot', .53, .646, .297 * S, .411 * S, 0, 0, Math.sin(time * 1.3) * .03 + Math.sin(bird.nod * 12) * .12 * Math.min(1, bird.nod), 1, 1, 0);
  }

  /* petals drifting through the air */
  const PET = Array.from({ length: 54 }, () => [rnd(), rnd(), rnd(), rnd(), rnd()]);
  function drawPetals(time, amount) {
    const tx = tex('petals'); if (tx.state !== 2 || amount <= 0) return; const bx = 7, by = 5, bz = 9, wrap = v => v - Math.floor(v);
    for (let i = 0; i < PET.length * amount; i++) {
      const q = PET[i], t = time * (.5 + q[3] * .4);
      const x = cam.eye[0] + (wrap(q[0] + Math.sin(t * .5 + q[4] * 9) * .03 + W.wind * .02 - cam.eye[0] / bx) - .5) * bx, y = cam.eye[1] + (wrap(q[1] - t * .07 - cam.eye[1] / by) - .5) * by, z = cam.eye[2] - 1 - wrap(q[2] + cam.eye[2] / bz) * bz;
      if (y < .05) continue; const s = .05 + q[4] * .035, rz = t * 1.7 + q[3] * 9, sq = Math.cos(t * 2.3 + q[4] * 20), cz = Math.cos(rz) * s, sz = Math.sin(rz) * s, k = Math.floor(q[2] * 4) / 4;
      const fz = clamp((cam.eye[2] - z - 1.1) / 1.5) * clamp((y - .05) / .5);
      quad(tx.t, depth(x, y, z), false, x + (-cz * sq + sz), y + (-sz * sq - cz), z, x + (cz * sq + sz), y + (sz * sq - cz), z, x + (cz * sq - sz), y + (sz * sq + cz), z, x + (-cz * sq - sz), y + (-sz * sq + cz), z, k, 0, k + .25, 1, 1, 1, 1, fz, 0, .6, 0, 0);
    }
  }

  /* =====================================================================
     camera and the frame
     ===================================================================== */
  /* the camera runs through its stops on one unbroken curve: it never brakes at a stop, and never swings past one */
  function camAt(keys, T, ptr) {
    let i = 0; while (i < keys.length - 2 && T >= keys[i + 1][0]) i++;
    const n = keys.length, K = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(n - 1, i + 2)]], wk = cam.wide ? ramp(cam.asp, 1.2, 1.5) : 0;
    /* a stop as seen on this screen: wide screens look level and a little to one side, from further back */
    const at = (k, j) => j === 3 && k[9] !== undefined ? lerp(k[3], k[9], wk) : j === 5 && k[7] !== undefined ? lerp(k[5], k[7], wk) : j === 4 && k[8] !== undefined ? lerp(k[4], k[8], wk) : k[j];
    const h0 = K[1][0] - K[0][0], h1 = K[2][0] - K[1][0], h2 = K[3][0] - K[2][0], u = clamp((T - K[1][0]) / h1), v = 1 - u;
    const slope = (ha, hb, da, db) => !ha ? db : !hb ? da : da * db <= 0 ? 0 : 3 * (ha + hb) / ((2 * hb + ha) / da + (hb + 2 * ha) / db);
    const run = j => { const a = at(K[0], j), b = at(K[1], j), c = at(K[2], j), d = at(K[3], j), s0 = h0 ? (b - a) / h0 : 0, s1 = (c - b) / h1, s2 = h2 ? (d - c) / h2 : 0; return b * v * v * (1 + 2 * u) + c * u * u * (3 - 2 * u) + h1 * (slope(h0, h1, s0, s1) * u * v * v - slope(h1, h2, s1, s2) * u * u * v); };
    for (let k = 0; k < 3; k++) { cam.eye[k] = run(1 + k); cam.look[k] = run(4 + k); }
    const pk = W.still ? 0 : 1; cam.eye[0] += ptr.sx * .18 * pk; cam.eye[1] += ptr.sy * .07 * pk; cam.look[0] += ptr.sx * .05 * pk;
    setCam();
  }
  W.builders.push(makeBanner, buildA, buildB, buildD);
  W.frame = (T, time, dt, ptr) => {
    W.time = time; W.resize(); W.begin();
    const env = T < 2.5 ? 'A' : T < CUT ? 'B' : 'D'; W.env = env;
    /* fetch the next place's pictures a little before they are needed */
    const want = env === 'A' ? (T > 1.4 ? 'AB' : 'A') : env === 'B' ? (T < 3.3 ? 'BA' : T > 6.1 ? 'BD' : 'B') : (T < 8.3 ? 'DB' : 'D');
    if (want !== W.want && !W.warming) { W.want = want; for (const e of want) W.loadEnv(e); W.keepOnly([...want]); }
    if (env === 'A') { camAt(CAM_A, T, ptr); frameA(T, time, dt, ptr); } else if (env === 'B') { camAt(CAM_B, T, ptr); frameB(T, time, dt, ptr); } else { camAt(CAM_D, T, ptr); frameD(T, time, dt, ptr); }
    const list = W.cards;
    for (let i = 0; i < list.length; i++) { const c = list[i]; if (c.env !== env) continue; if (c.special) { special(0, drawWater, true); continue; } emit(c, time); }
    ribbon(T); hangings(T);
    drawBird(T, time, dt, env); drawPetals(time, W.still ? 0 : env === 'B' ? .3 : T > 12 ? 1 : .7);
    W.render();
  };

  /* ---------- what the page asks for ---------- */
  W.init = async () => {
    W.resize(); await W.loadEnv('A');
    /* a page opened straight from a folder cannot hand its pictures to the graphics chip: say so and let the plain version show */
    if (![...W.envTex.A].some(n => tex(n).state === 2)) throw new Error('The pictures could not be read. Open the site through a web address, not as a file.');
    W.ready = true; W.loadEnv('B').then(() => { if (!W.lean) W.loadEnv('D'); });
  };
  /* draw each kind of scene once behind the loading screen, so nothing has to be prepared in the middle of a move */
  W.warm = () => {
    const p = [...bird.p], keep = { env: bird.env, face: bird.face, fly: bird.fly }, still = { on: false, x: 0, y: 0, vx: 0, vy: 0, sx: 0, sy: 0 };
    W.warming = true; try { for (const T of [2.38, 4.6, 8.56, 12.4]) W.frame(T, 0, 0, still); } catch (e) { console.warn(e); }
    W.warming = false; Object.assign(bird, keep); bird.p.splice(0, 3, ...p); W.frame(0, 0, 0, still);
  };
  W.setPlate = c => { W.setCanvas('plate', c); };
  W.setNames = () => {};
  W.setRibbon = make => { bannerOf = make; bannerNarrow = null; makeBanner(); };
  W.setSilks = list => { silkCols = list.map(s => (s || ['#B21F36', '#7E1226', '#1F8C6E']).map(hex)); };
  W.setPicture = (id, img) => { W.setCanvas('pic-' + id, img); W.rebuild(); };
  W.poke = v => { A.poke = Math.min(2, (A.poke || 0) + v); };
  W.push = v => { B.swing.v += v * 1.5; };
  /* numbers for testing */
  W.dbg = () => ({ env: W.env, sway: Math.max(...A.strings.map(s => Math.abs(s.a))).toFixed(3), poke: (A.poke || 0).toFixed(2), swing: B.swing.a.toFixed(3), spin: W.mapSpin.toFixed(2), floats: D.floats.length, wicks: W.wicks.map(v => v.toFixed(1)).join(' ') });
  return W;
};
})();
