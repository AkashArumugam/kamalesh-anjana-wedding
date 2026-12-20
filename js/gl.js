/* ============================================================
   gl.js  A small WebGL2 toolkit: maths, shader programs,
   textures and a stream of quads. No libraries.
   ============================================================ */
(() => {
'use strict';

/* ---------- 4x4 matrices (column major) ---------- */
const m4 = {
  id: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    return o;
  },
  persp(fovY, aspect, near, far) {
    const t = 1 / Math.tan(fovY / 2);
    return new Float32Array([t/aspect,0,0,0, 0,t,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0]);
  },
  look(e, a, u = [0, 1, 0]) {
    let zx = e[0]-a[0], zy = e[1]-a[1], zz = e[2]-a[2], l = 1 / (Math.hypot(zx, zy, zz) || 1); zx *= l; zy *= l; zz *= l;
    let xx = u[1]*zz-u[2]*zy, xy = u[2]*zx-u[0]*zz, xz = u[0]*zy-u[1]*zx; l = 1 / (Math.hypot(xx, xy, xz) || 1); xx *= l; xy *= l; xz *= l;
    const yx = zy*xz-zz*xy, yy = zz*xx-zx*xz, yz = zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
      -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]);
  },
  /* translate * rotateY * rotateX * rotateZ * scale */
  trs(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const cx = Math.cos(rx), s1 = Math.sin(rx), cy = Math.cos(ry), s2 = Math.sin(ry), cz = Math.cos(rz), s3 = Math.sin(rz);
    return new Float32Array([
      (cy*cz+s2*s1*s3)*sx, cx*s3*sx, (-s2*cz+cy*s1*s3)*sx, 0,
      (-cy*s3+s2*s1*cz)*sy, cx*cz*sy, (s2*s3+cy*s1*cz)*sy, 0,
      s2*cx*sz, -s1*sz, cy*cx*sz, 0,
      x, y, z, 1]);
  },
  inv(m) {
    const a = m, o = new Float32Array(16);
    const b00=a[0]*a[5]-a[1]*a[4], b01=a[0]*a[6]-a[2]*a[4], b02=a[0]*a[7]-a[3]*a[4], b03=a[1]*a[6]-a[2]*a[5], b04=a[1]*a[7]-a[3]*a[5], b05=a[2]*a[7]-a[3]*a[6],
          b06=a[8]*a[13]-a[9]*a[12], b07=a[8]*a[14]-a[10]*a[12], b08=a[8]*a[15]-a[11]*a[12], b09=a[9]*a[14]-a[10]*a[13], b10=a[9]*a[15]-a[11]*a[13], b11=a[10]*a[15]-a[11]*a[14];
    let d = b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06; d = 1 / (d || 1);
    o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d; o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d; o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d; o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
    o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d; o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d; o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d; o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
    o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d; o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d; o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d; o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
    o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d; o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d; o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d; o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;
    return o;
  },
  pt(m, p, w = 1) {
    const x = m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12]*w, y = m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13]*w,
          z = m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]*w, q = m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]*w;
    return [x, y, z, q];
  }
};

/* ---------- renderer helpers ---------- */
const VSIZE = 13;   /* per corner: position 3, texture 2, colour 4, settings 4 */
function Kit(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const kit = { gl, stats: { calls: 0, quads: 0 } };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), maxAniso = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  kit.maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);

  kit.program = (name, vs, fs) => {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + src); gl.compileShader(s); return s; };
    const p = gl.createProgram(), v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    const o = { p, u: null, name };
    o.ready = () => {
      if (o.u) return o;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + (gl.getShaderInfoLog(v) || '') + (gl.getShaderInfoLog(f) || '') + (gl.getProgramInfoLog(p) || ''));
      o.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let k = 0; k < n; k++) { const a = gl.getActiveUniform(p, k); o.u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
      return o;
    };
    return o;
  };

  /* a stream of quads, rewritten every frame */
  kit.stream = maxQuads => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(), data = new Float32Array(maxQuads * 4 * VSIZE); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    let off = 0; [3, 2, 4, 4].forEach((n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, VSIZE * 4, off); off += n * 4; });
    const idx = new Uint32Array(maxQuads * 6); for (let q = 0; q < maxQuads; q++) idx.set([q*4, q*4+1, q*4+2, q*4, q*4+2, q*4+3], q * 6);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const s = { vao, data, n: 0, max: maxQuads };
    s.upload = () => { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, s.n * 4 * VSIZE); };
    s.draw = (first, count) => { if (count <= 0) return; gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_INT, first * 24); kit.stats.calls++; kit.stats.quads += count; };
    return s;
  };

  /* a fixed grid mesh for cloth: positions are (u, v) in 0..1 */
  kit.grid = (nx, ny) => {
    const v = [], i = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) v.push(x / nx, y / ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + nx + 1; i.push(a, b, a + 1, a + 1, b, b + 1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { draw() { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, i.length, gl.UNSIGNED_SHORT, 0); kit.stats.calls++; } };
  };

  /* pictures arrive with straight alpha; the page works with premultiplied colour */
  kit.texture = (src, { repeat = false, mip = true, scale = 1 } = {}) => {
    let w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    const lim = Math.min(kit.maxSize, 4096), k = Math.min(scale, lim / w, lim / h);
    if (k < 1) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); src = c; w = c.width; h = c.height; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat === 'y' ? gl.CLAMP_TO_EDGE : wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat === 'x' ? gl.CLAMP_TO_EDGE : wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso); }
    return { t, w, h };
  };
  kit.free = tex => { if (tex && tex.t) gl.deleteTexture(tex.t); };
  return kit;
}

window.GLK = { m4, Kit, VSIZE };
})();
