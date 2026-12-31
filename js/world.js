/* ============================================================
   world.js  The 3D world. Painted pictures from the art folder
   stand as cards in real space; the camera walks among them.
   This file is the engine: pictures, cards, camera and drawing.
   scenes.js places everything and moves it with the story.
   ============================================================ */
(() => {
'use strict';
const { m4, Kit, VSIZE } = GLK;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, ramp = (t, a, b) => ease((t - a) / (b - a));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const WHITE = [1, 1, 1];

const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.3+vn(p*4.1+3.3)*.2; }`;

/* every card and effect goes through this one pair of shaders */
const VERT = `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec4 aC; layout(location=3) in vec4 aK;
uniform mat4 uVP; out vec3 vP; out vec2 vU; out vec4 vC; out vec4 vK;
void main(){ vP=aP; vU=aU; vC=aC; vK=aK; gl_Position=uVP*vec4(aP,1.); }`;
const FRAG = NOISE + `
in vec3 vP; in vec2 vU; in vec4 vC; in vec4 vK;   /* vK: kind, haze, softness, extra */
uniform sampler2D uTex; uniform vec3 uCam; uniform vec4 uFog; uniform vec4 uFogP; uniform vec4 uGrade; uniform float uT; out vec4 o;
void main(){
  float kind=vK.x; vec4 c; bool glow=false;
  if(kind<.5){                       /* a painted picture */
    c=texture(uTex,vU,vK.z); c.rgb*=vC.rgb;
    if(vK.w>0.){ vec3 s=c.rgb/max(c.a,.02); float gd=smoothstep(.26,.44,s.r-s.b)*smoothstep(.4,.62,s.r); float band=pow(max(0.,sin(vP.x*2.6+vP.y*1.9-uT*1.2)),20.); c.rgb+=gd*band*vK.w*vec3(1.,.92,.66)*c.a; }
    c*=vC.a;
  } else if(kind<1.5){               /* a lamp flame */
    vec2 q=vec2(vU.x,-vU.y); float t=uT*(5.+vK.w*3.)+vK.w*40.,y=(q.y+.8)/1.75; q.x+=(sin(t+y*3.)*.10+sin(t*1.7+y*6.)*.04)*y;
    float w=max(.0005,.95*sqrt(clamp(y,0.,1.))*(1.-smoothstep(.12,1.,y))),body=(1.-smoothstep(w*.4,w,abs(q.x)))*step(0.,y)*step(y,1.),core=(1.-smoothstep(0.,w*.55,abs(q.x)))*smoothstep(0.,.12,y)*(1.-smoothstep(.15,.7,y));
    vec3 col=mix(vec3(.90,.30,.03),vec3(1.,.60,.08),smoothstep(.1,.8,body)); col=mix(col,vec3(1.,.90,.42),core*.92);
    float fl=.93+.07*sin(t*1.3)*sin(t*.77),a=body*vC.a; c=vec4(col*a*fl,a); c.rgb+=vec3(1.,.55,.12)*exp(-dot(q,q)*2.4)*.10*vC.a;
  } else if(kind<2.5){               /* a soft glow */
    float r=length(vU),g=pow(max(0.,1.-r),2.); g*=1.+vK.w*.12*sin(uT*7.+vP.x*9.)*sin(uT*4.3); c=vec4(vC.rgb*g*vC.a,0.); glow=true;
  } else if(kind<3.5){               /* a shaft of sunlight */
    float i=(1.-smoothstep(.15,1.,abs(vU.x)))*(1.-smoothstep(-.4,1.,vU.y)*.85)*(.72+.28*vn(vec2(vU.x*3.+uT*.04+vK.w*7.,vU.y*1.6))); c=vec4(vC.rgb*i*vC.a,0.); glow=true;
  } else if(kind<4.5){               /* a soft shadow on the ground */
    float a=(1.-smoothstep(.1,1.,length(vU)))*vC.a; c=vec4(vC.rgb*a,a);
  } else if(kind<5.5){               /* the shadow a picture casts on what is behind it */
    float a=texture(uTex,vU,vK.z).a*vC.a; c=vec4(vC.rgb*a,a);
  } else if(kind<6.5){               /* a plastered wall */
    vec2 p=vec2(vP.x+vP.z*.83,vP.y); float m=fbm(p*1.6)*.6+fbm(p*6.5)*.4; vec3 col=vC.rgb*(.92+.13*m)*mix(.93,1.,smoothstep(0.,2.6,vP.y)); c=vec4(col,1.)*vC.a;
  } else if(kind<7.5){               /* a flat tint, edges faded: veils and mist */
    float e=min(vK.w,.98),a=(1.-smoothstep(e,1.,abs(vU.y)))*(1.-smoothstep(e,1.,abs(vU.x)))*vC.a; c=vec4(vC.rgb*a,a);
  } else {                           /* the sacred fire */
    vec2 u=vec2(vU.x,-vU.y*.5+.5); float t=uT*1.5+vK.w*9.; u.x-=(fbm(vec2(t*.35,vK.w*7.))-.5)*.7*u.y;
    vec2 q=vec2(u.x*2.6,u.y*2.5); float n=fbm(q*vec2(1.1,.85)-vec2(0.,t*1.75)+fbm(q*1.6-vec2(0.,t*2.3))*.8);
    float w=mix(.66,.07,pow(u.y,.72)),e=1.-abs(u.x)/max(.02,w),f=clamp((e*1.15+n*1.35-.60-u.y*1.08)*smoothstep(0.,.05,u.y),0.,1.);
    vec3 col=mix(vec3(.86,.16,.02),vec3(1.,.42,.05),smoothstep(0.,.35,f)); col=mix(col,vec3(1.,.74,.20),smoothstep(.3,.68,f)); col=mix(col,vec3(1.,.96,.74),smoothstep(.66,1.,f));
    float a=smoothstep(.02,.30,f)*vC.a; c=vec4(col*a,a*.9);
  }
  float d=distance(vP,uCam),f=clamp((1.-exp(-max(0.,d-uFogP.x)*uFog.a))*vK.y,0.,uFogP.y);
  if(glow) c.rgb*=1.-f; else c.rgb=mix(c.rgb,uFog.rgb*c.a,f);
  c.rgb*=uGrade.rgb; o=c;
}`;
const SKYV = `layout(location=0) in vec3 aP; out vec2 vQ; void main(){ vQ=aP.xy; gl_Position=vec4(aP.xy,.999,1.); }`;
const SKYF = NOISE + `
in vec2 vQ; uniform vec3 uRight; uniform vec3 uUp; uniform vec3 uFwd; uniform vec2 uTan; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uSunD; uniform vec4 uSunC; uniform vec4 uGrade; out vec4 o;
void main(){ vec3 d=normalize(uFwd+uRight*vQ.x*uTan.x+uUp*vQ.y*uTan.y); vec3 c=mix(uHor,uZen,pow(clamp(d.y,0.,1.),.55)); c=mix(c,uHor*vec3(1.,.96,.9),1.-smoothstep(-.3,0.,d.y));
  float s=max(0.,dot(d,uSunD)); c+=uSunC.rgb*(pow(s,5.)*.22+pow(s,40.)*.45)*uSunC.a; c+=(h21(gl_FragCoord.xy)-.5)/255.; o=vec4(c*uGrade.rgb,1.); }`;
/* silk: kind 0 the ribbon, kind 1 a hanging that unrolls */
const CLOTHV = `
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform mat4 uW; uniform vec4 uC; /* kind, slide, unrolled (ribbon: wave), seed */ uniform vec4 uS; /* length or width, height, twist, repeats */ uniform float uT;
out vec3 vP; out vec3 vN; out vec2 vU; out float vF;
vec3 rib(vec2 q){ float s=(q.x-.5)*uS.x,a=s*.95+uT*.5+uC.w,tw=uS.z*sin(a); return vec3(s,.16*uC.z*sin(s*1.1+uT*.7+uC.w),.30*uC.z*sin(s*.85+uT*.55+uC.w))+vec3(0.,cos(tw),sin(tw))*(q.y-.5)*uS.y; }
vec3 drape(vec2 q){ float s=q.y*uS.y,L=uC.z*uS.y*1.04,x=(q.x-.5)*uS.x; float w=.030*sin(q.x*23.+s*.9+uC.w)+.016*sin(q.x*51.-s*1.7+uT*.6)+.022*sin(s*1.9+uT*.9+uC.w);
  if(s<=L){ float k=smoothstep(0.,.5,L-s); return vec3(x,-s,w*k); } float R=.085+.075*(1.-uC.z),a=(s-L)/R,r=R*(1.-.30*min(1.,a/22.)); return vec3(x,-L-r*sin(a),r*(1.-cos(a))); }
void main(){ vec2 q=aQ; vec3 p,a,b; float e=.004; if(uC.x<.5){ p=rib(q); a=rib(q+vec2(e,0.)); b=rib(q+vec2(0.,e)); } else { p=drape(q); a=drape(q+vec2(e,0.)); b=drape(q+vec2(0.,e)); }
  vec3 n=normalize(cross(a-p,b-p)); vec4 w=uW*vec4(p,1.); vP=w.xyz; vN=mat3(uW)*n; vU=uC.x<.5?vec2(q.x*uS.w-uC.y,1.-q.y):vec2(q.x,q.y); vF=p.z; gl_Position=uVP*w; }`;
const CLOTHF = `
in vec3 vP; in vec3 vN; in vec2 vU; in float vF; uniform sampler2D uTex; uniform vec4 uC; uniform vec3 uCam; uniform vec3 uCol0; uniform vec3 uCol1; uniform vec3 uCol2; uniform vec4 uGrade; out vec4 o;
void main(){ vec4 t=texture(uTex,vU); vec3 n=normalize(vN),v=normalize(uCam-vP); if(dot(n,v)<0.) n=-n; vec3 l=normalize(vec3(-.4,.75,.55)),h=normalize(l+v); float nl=max(0.,dot(n,l)),sp=pow(max(0.,dot(n,h)),38.); vec3 c; float zari=0.;
  if(uC.x<.5){ c=t.rgb; zari=smoothstep(.10,.30,t.r-t.b)*smoothstep(.45,.7,t.g); }
  else { if(t.a<.5) discard; float wv=t.r; zari=t.g; vec3 body=mix(uCol1,uCol0,clamp(.25+1.1*wv,0.,1.)),edge=mix(uCol2*.6,uCol2,clamp(.2+1.2*wv,0.,1.)); c=mix(body,edge,t.b); c=mix(c,vec3(.93,.72,.30)*(.62+.7*wv),zari); }
  float fold=uC.x<.5?clamp(.98+vF*.6,.82,1.08):clamp(.80+vF*5.,.5,1.15); c*=(uC.x<.5?.74+.4*nl:.56+.5*nl)*fold; c+=mix(vec3(.25),vec3(1.,.86,.5),zari)*sp*(.25+zari*.7); c+=c*pow(1.-max(0.,dot(n,v)),2.5)*.25; o=vec4(c*uGrade.rgb,1.); }`;
/* still water with slow ripples */
const WATERF = NOISE + `
in vec3 vP; in vec2 vU; in vec4 vC; in vec4 vK; uniform vec3 uCam; uniform vec4 uFog; uniform vec4 uFogP; uniform vec4 uGrade; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; out vec4 o;
void main(){ vec2 q=vP.xz; float d=distance(vP,uCam),k=1./(1.+d*.06); vec3 v=normalize(uCam-vP);
  vec2 g=vec2(vn(q*vec2(1.3,3.1)+uT*.3)-.5,vn(q*vec2(2.,4.3)-uT*.33)-.5)*.5*k+vec2(vn(q*6.+uT*.7)-.5,vn(q*7.-uT*.6)-.5)*.16*k; vec3 n=normalize(vec3(g.x,1.,g.y));
  float fr=.08+.92*pow(1.-max(0.,dot(n,v)),3.); vec3 r=reflect(-v,n); vec3 sky=mix(uHor,uZen,pow(clamp(r.y,0.,1.),.5)); vec3 deep=vec3(.24,.52,.55);
  vec3 c=mix(deep,sky,fr); float sp=pow(max(0.,dot(r,normalize(vec3(-.3,.45,-.84)))),60.); c+=vec3(1.,.93,.75)*sp*.9; c+=vec3(1.)*smoothstep(.78,.86,vn(q*vec2(3.,9.)+vec2(uT*.2,0.)))*.10*k;
  float f=clamp((1.-exp(-max(0.,d-uFogP.x)*uFog.a))*vK.y,0.,uFogP.y); c=mix(c,uFog.rgb,f); float a=mix(.62,.93,fr)*vC.a; o=vec4(c*uGrade.rgb*a,a); }`;

window.World = function (canvas, opt = {}) {
  const kit = Kit(canvas); if (!kit) return null;
  const gl = kit.gl, ART = window.ART || {};
  const W = { kit, quality: 1, ready: false, still: false, wind: 0, fnSub: [0], wicks: [0, 0, 0, 0, 0], mapSpin: 0, bird: { p: [0, 2, 0], nod: 0 }, pics: { coupleSeat: 0 }, initLater: [], opt };
  const P = { card: kit.program('card', VERT, FRAG), sky: kit.program('sky', SKYV, SKYF), cloth: kit.program('cloth', CLOTHV, CLOTHF), water: kit.program('water', VERT, WATERF) };
  const MAXQ = 3200, stream = kit.stream(MAXQ), OUT = stream.data, Q = VSIZE * 4;
  const ST = new Float32Array(MAXQ * Q), KEY = new Float32Array(MAXQ), TEXOF = new Array(MAXQ); let nq = 0, ng = 0; const GROUND = new Int32Array(MAXQ), SORTED = [];
  const skyMesh = (() => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return vao; })();
  const clothMesh = kit.grid(96, 40);
  const white = (() => { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); return kit.texture(c, { mip: false }).t; })();

  /* ---------- pictures ---------- */
  const TX = {};
  const tex = name => TX[name] || (TX[name] = { name, m: ART[name] || { w: 64, h: 64 }, t: null, state: 0, p: null, img: null });
  const KEEP = { card: 1, ribbon: 1 }, FAR = { house: 1, garden: 1, gopuram: 1, palm: 1, clouds: 1 };
  /* phones with little memory hold fewer pictures at once, and far-off ones at half size */
  W.lean = (navigator.deviceMemory || 8) <= 4;
  /* pictures for later places are handed to the graphics chip one a frame, and never while the story is moving */
  const PHONE = matchMedia('(hover: none) and (pointer: coarse)').matches; let view = [innerWidth, innerHeight], line = Promise.resolve();
  const wanted = name => !W.ready || (envTex[W.env] && envTex[W.env].has(name));
  const turn = name => wanted(name) ? null : (line = line.then(() => new Promise(r => { const look = () => W.moving && !wanted(name) ? setTimeout(look, 50) : requestAnimationFrame(r); look(); })));
  function load(name) {
    const x = tex(name); if (x.state) return x.p;
    /* pictures made on the page (the card, the couple's own photos) are never fetched */
    if (name === 'plate' || name.startsWith('pic-') || name.endsWith('-text')) return Promise.resolve(x);
    x.state = 1;
    return x.p = new Promise(res => {
      const im = new Image();
      im.onload = async () => { try { if (im.decode) await im.decode().catch(() => {}); await turn(name); const r = kit.texture(im, { repeat: x.m.tile === 'xy' ? true : (x.m.tile || false), scale: W.lean && FAR[name] ? .5 : 1 }); x.t = r.t; x.state = 2; if (KEEP[name]) x.img = im; } catch (e) { console.warn(e); x.state = 3; } res(x); };
      im.onerror = () => { x.state = 3; res(x); }; im.src = 'art/' + name + '.webp';
    });
  }
  W.image = name => tex(name).img;
  /* a picture made on the page (the card, the names, the ribbon, a photo) */
  W.setCanvas = (name, src, o = {}) => { const x = tex(name); if (x.t) gl.deleteTexture(x.t); const r = kit.texture(src, { repeat: o.repeat || false }); x.t = r.t; x.state = 2; x.made = true; x.m = Object.assign({}, x.m, { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }, o.m || {}); return x; };

  /* ---------- camera ---------- */
  const cam = { eye: [0, 1.7, 6], look: [0, 1.9, 0], fov: .95, asp: 1, vp: m4.id(), right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1], w: 1, h: 1, wide: false };
  W.cam = cam;
  const halfW = d => Math.tan(cam.fov / 2) * d * cam.asp, halfH = d => Math.tan(cam.fov / 2) * d;
  function setCam() {
    const e = cam.eye, a = cam.look; let fx = a[0] - e[0], fy = a[1] - e[1], fz = a[2] - e[2], l = 1 / Math.hypot(fx, fy, fz); fx *= l; fy *= l; fz *= l;
    let rx = -fz, rz = fx; l = 1 / (Math.hypot(rx, rz) || 1); rx *= l; rz *= l;
    cam.fwd = [fx, fy, fz]; cam.right = [rx, 0, rz]; cam.up = [-rz * fy, rz * fx - rx * fz, rx * fy];
    cam.vp = m4.mul(m4.persp(cam.fov, cam.asp, .08, 400), m4.look(e, a));
  }
  W.screenOf = p => { const q = m4.pt(cam.vp, p); if (q[3] <= 0) return null; return [(q[0] / q[3] * .5 + .5) * view[0], (1 - (q[1] / q[3] * .5 + .5)) * view[1]]; };

  /* ---------- cards ---------- */
  let cards = [], curEnv = 'A'; const envTex = {};
  function card(o) {
    const c = Object.assign({ x: 0, y: 0, z: 0, ax: .5, ay: 1, rx: 0, ry: 0, rz: 0, s: 1, sy: 1, a: 1, tint: WHITE, fog: 1, mode: 0, lod: 0, k: 0, sway: 0, sf: 1.1, ph: Math.random() * 6.28, u0: 0, v0: 0, u1: 1, v1: 1, on: true, env: curEnv, ground: false, bias: 0, flip: false, par: null }, o);
    if (c.t) { c.tx = tex(c.t); (envTex[c.env] || (envTex[c.env] = new Set())).add(c.t); const m = c.tx.m; if (c.h && !c.w) c.w = c.h * m.w / m.h; else if (c.w && !c.h) c.h = c.w * m.h / m.w; else if (!c.w) { c.w = m.w / (m.ppm || 256); c.h = m.h / (m.ppm || 256); } }
    if (c.mode && c.mode !== 5 && !o.u1) { c.u0 = c.v0 = -1; c.u1 = c.v1 = 1; }
    if (c.nf === undefined) c.nf = c.t && !c.ground && c.mode === 0 ? 1 : 0;
    cards.push(c); return c;
  }
  /* something lying on the ground: w across, d deep, centred at x, z */
  const ground = o => card(Object.assign({ rx: -Math.PI / 2, ax: .5, ay: .5, ground: true, h: o.d }, o));
  /* an invisible mark that only records which pictures an environment needs */
  const need = (...names) => names.forEach(n => { tex(n); (envTex[curEnv] || (envTex[curEnv] = new Set())).add(n); });

  /* write one quad into the frame: p = four corners (top left, top right, bottom right, bottom left) */
  function quad(tx, key, isGround, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, u0, v0, u1, v1, r, g, b, a, mode, fog, lod, k) {
    if (nq >= MAXQ) return; const i = nq++, o = i * Q, S = ST;
    S[o] = x0; S[o + 1] = y0; S[o + 2] = z0; S[o + 3] = u0; S[o + 4] = v0;
    S[o + 13] = x1; S[o + 14] = y1; S[o + 15] = z1; S[o + 16] = u1; S[o + 17] = v0;
    S[o + 26] = x2; S[o + 27] = y2; S[o + 28] = z2; S[o + 29] = u1; S[o + 30] = v1;
    S[o + 39] = x3; S[o + 40] = y3; S[o + 41] = z3; S[o + 42] = u0; S[o + 43] = v1;
    for (let q = 0; q < 4; q++) { const j = o + q * 13 + 5; S[j] = r; S[j + 1] = g; S[j + 2] = b; S[j + 3] = a; S[j + 4] = mode; S[j + 5] = fog; S[j + 6] = lod; S[j + 7] = k; }
    TEXOF[i] = tx; if (isGround) GROUND[ng++] = i; else { KEY[i] = key; SORTED.push(i); }
  }
  W.quad = quad;
  /* how far in front of the camera a point is. Cards all face the same way, so this alone decides which is drawn over which */
  const depth = (x, y, z) => cam.eye[2] - z;
  W.depth = depth;
  function emit(c, time) {
    if (!c.on || c.a <= .004) return; const tx = c.tx; if (tx && tx.state !== 2) return;
    const w = c.w * c.s, h = c.h * c.s * c.sy; let X = c.x, Y = c.y, Z = c.z, rx = c.rx;
    if (c.par) { const cs = Math.cos(c.par.rx), sn = Math.sin(c.par.rx), y = Y * cs - Z * sn, z = Y * sn + Z * cs; X += c.par.o[0]; Y = y + c.par.o[1]; Z = z + c.par.o[2]; rx += c.par.rx; }
    const cz = Math.cos(c.rz), sz = Math.sin(c.rz), cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(c.ry), sy = Math.sin(c.ry);
    const lx0 = -c.ax * w, lx1 = lx0 + w, ly1 = c.ay * h, ly0 = ly1 - h;
    let st = 0, sb = 0; if (c.sway) { const sw = c.sway * (Math.sin(time * c.sf + c.ph) + .4 * Math.sin(time * c.sf * 2.3 + c.ph * 1.7)) + W.wind * c.sway * 1.5; if (c.ay < .5) sb = sw; else st = sw; }
    const P0 = (lx, ly, o) => { const a = lx * cz - ly * sz + o, b = lx * sz + ly * cz; return [X + a * cy + b * sx * sy, Y + b * cx, Z - a * sy + b * sx * cy]; };
    const p0 = P0(lx0, ly1, st), p1 = P0(lx1, ly1, st), p2 = P0(lx1, ly0, sb), p3 = P0(lx0, ly0, sb);
    const key = c.ground ? 0 : depth((p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, (p0[2] + p2[2]) / 2) + c.bias, t = c.tint;
    let al = c.a; if (c.nf && !c.ground) { al *= clamp((key - c.bias - .3) / .8); if (al <= .004) return; }
    quad(tx ? tx.t : null, key, c.ground, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], c.flip ? c.u1 : c.u0, c.v0, c.flip ? c.u0 : c.u1, c.v1, t[0], t[1], t[2], al, c.mode, c.fog, c.lod, c.k);
  }
  W.emit = emit;
  /* things with their own way of drawing (silk, water) take a place in the queue */
  const specials = [];
  const special = (key, fn, isGround) => { specials.push(fn); if (nq >= MAXQ) return; const i = nq++; TEXOF[i] = specials.length - 1; ST[i * Q + 9] = -1; if (isGround) GROUND[ng++] = i; else { KEY[i] = key; SORTED.push(i); } };
  W.special = special;

  /* ---------- look of the air: haze, sky, colour ---------- */
  const look = { fog: [1, .95, .86, .03], fogP: [6, .8, 0, 0], grade: [1, 1, 1, 1], zen: [.60, .80, .93], hor: [1, .93, .80], sunD: [-.33, .42, -.84], sunC: [1, .9, .7, 1] };
  W.look = look;

  /* ---------- size ---------- */
  let builders = [], lastW = 0, lastH = 0;
  W.resize = () => {
    /* measured from the canvas itself, which keeps its height while a phone's address bar slides away */
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, dpr = Math.min(window.devicePixelRatio || 1, PHONE ? 1.75 : 2) * W.quality, w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr)); view = [cw, ch];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    cam.w = w; cam.h = h; cam.asp = w / h; cam.wide = cam.asp >= 1.25; cam.fov = lerp(56, 39, ramp(cam.asp, .7, 1.6)) * Math.PI / 180;
    if (cw !== lastW || Math.abs(ch - lastH) > 130) { lastW = cw; lastH = ch; rebuild(); }
  };
  function rebuild() { cards = []; W.cards = cards; for (const k in envTex) envTex[k] = new Set(); for (const b of builders) b(); }
  W.rebuild = rebuild;

  /* ---------- drawing ---------- */
  function useCard(p) {
    p = p.ready(); gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, cam.vp); gl.uniform3fv(p.u.uCam, cam.eye); gl.uniform4fv(p.u.uFog, look.fog); gl.uniform4fv(p.u.uFogP, look.fogP); gl.uniform4fv(p.u.uGrade, look.grade); gl.uniform1f(p.u.uT, W.time);
    if (p.u.uTex) gl.uniform1i(p.u.uTex, 0); if (p.u.uZen) { gl.uniform3fv(p.u.uZen, look.zen); gl.uniform3fv(p.u.uHor, look.hor); } return p;
  }
  W.useCard = useCard; W.P = P; W.clothMesh = clothMesh;
  function drawList(list, n) {
    /* copy quads in order; break into runs that share a picture */
    let first = stream.n, count = 0, cur = null; const flush = () => { if (count) runs.push([cur || white, first, count]); first = stream.n; count = 0; cur = null; };
    for (let j = 0; j < n; j++) {
      const i = list[j], o = i * Q;
      if (ST[o + 9] === -1) { flush(); runs.push([null, TEXOF[i], 0]); continue; }
      const t = TEXOF[i]; if (t && cur && t !== cur) flush(); if (t && !cur) cur = t;
      OUT.set(ST.subarray(o, o + Q), stream.n * Q); stream.n++; count++;
    }
    flush();
  }
  const runs = [];
  function render() {
    kit.stats.calls = 0; kit.stats.quads = 0;
    gl.viewport(0, 0, cam.w, cam.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const s = P.sky.ready(); gl.useProgram(s.p); const tn = Math.tan(cam.fov / 2);
    gl.uniform3fv(s.u.uRight, cam.right); gl.uniform3fv(s.u.uUp, cam.up); gl.uniform3fv(s.u.uFwd, cam.fwd); gl.uniform2f(s.u.uTan, tn * cam.asp, tn); gl.uniform3fv(s.u.uZen, look.zen); gl.uniform3fv(s.u.uHor, look.hor);
    const sl = 1 / Math.hypot(...look.sunD); gl.uniform3f(s.u.uSunD, look.sunD[0] * sl, look.sunD[1] * sl, look.sunD[2] * sl); gl.uniform4fv(s.u.uSunC, look.sunC); gl.uniform4fv(s.u.uGrade, look.grade);
    gl.bindVertexArray(skyMesh); gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* far things first */
    SORTED.sort((a, b) => KEY[b] - KEY[a]);
    stream.n = 0; runs.length = 0; drawList(GROUND, ng); drawList(SORTED, SORTED.length); stream.upload();
    let p = useCard(P.card); gl.activeTexture(gl.TEXTURE0);
    for (const r of runs) {
      if (r[0] === null) { specials[r[1]](); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); p = useCard(P.card); gl.activeTexture(gl.TEXTURE0); continue; }
      gl.bindTexture(gl.TEXTURE_2D, r[0]); stream.draw(r[1], r[2]);
    }
  }
  W.begin = () => { nq = 0; ng = 0; SORTED.length = 0; specials.length = 0; };
  W.render = render;

  /* ---------- helpers for scenes ---------- */
  W.h = { clamp, lerp, ease, ramp, hex, card, ground, need, halfW, halfH, tex, load, quad, depth, special, emit, setCam, cam, look, m4, ART, WHITE, white: () => white };
  W.builders = builders; W.envTex = envTex; W.setEnv = e => { curEnv = e; };
  W.loadEnv = async e => { const names = [...(envTex[e] || [])]; await Promise.all(names.map(load)); };
  /* let go of pictures that none of the wanted places use (only on lean phones) */
  W.keepOnly = envs => { if (!W.lean) return; for (const n in TX) { const x = TX[n]; if (x.state !== 2 || x.made || envs.some(e => envTex[e] && envTex[e].has(n))) continue; gl.deleteTexture(x.t); x.t = null; x.state = 0; x.p = null; x.img = null; } };
  return W;
};
})();
