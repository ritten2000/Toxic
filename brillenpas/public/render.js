import { framePoint } from './fit.js';

const VS = 'attribute vec3 p; attribute vec2 t; varying vec2 v; void main(){ v=t; gl_Position=vec4(p.xy*p.z,0.0,p.z); }';
const FS = 'precision mediump float; uniform sampler2D s; varying vec2 v; void main(){ gl_FragColor=texture2D(s,v); }';
const COLS = 48;

export class GlassesRenderer {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.gl = this.canvas.getContext('webgl', { premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL is niet beschikbaar in deze browser.');
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const [name, size, off] of [['p', 3, 0], ['t', 2, 12]]) {
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 20, off);
    }
    this.textures = new WeakMap();
  }

  texture(source) {
    const gl = this.gl;
    let tex = this.textures.get(source);
    if (tex) { gl.bindTexture(gl.TEXTURE_2D, tex); return; }
    // Macht van twee, zodat WebGL1 mipmaps kan maken (scherp bij verkleinen).
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 1024;
    c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.set(source, tex);
  }

  /** g: {canvas, mmPerPx, cx, cy, width, lensH, color, drop} — alles in mm behalve cx/cy (pixels in de foto). */
  draw(ctx, pose, g) {
    const { w, h } = pose, gl = this.gl;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.temples(ctx, pose, g);
    const data = [];
    for (let i = 0; i <= COLS; i++) for (const v of [0, 1]) {
      const u = i / COLS;
      const [x, y, z] = pose.project(...framePoint((u * g.canvas.width - g.cx) * g.mmPerPx, (g.cy - v * g.canvas.height) * g.mmPerPx, g.drop));
      data.push((x / w) * 2 - 1, 1 - (y / h) * 2, z / 1000, u, v);
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this.texture(g.canvas);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, data.length / 5);
    ctx.save();
    ctx.shadowColor = 'rgba(30,15,10,.35)';
    ctx.shadowBlur = 5 * pose.pxPerMm;
    ctx.shadowOffsetY = 2.5 * pose.pxPerMm;
    ctx.drawImage(this.canvas, 0, 0);
    ctx.restore();
  }

  /** Alleen de poot aan de kant die naar de camera draait is zichtbaar. */
  temples(ctx, pose, g) {
    for (const side of [-1, 1]) {
      const facing = side * pose.R[6];
      if (facing < 0.08) continue;
      const x = side * (g.width / 2 - 2), y = g.lensH * 0.32;
      const hinge = framePoint(x, y, g.drop);
      const pts = [[2.5, 0], [2, -90], [-1.5, -90], [-2.5, 0]].map(([dy, dz]) => pose.project(x + side * (dz ? 3 : 0), hinge[1] + dy, hinge[2] + dz));
      const c = g.color.join(',');
      const a = pts[0], b = pts[1];
      const grad = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      const o = Math.min(1, (facing - 0.08) * 10);
      grad.addColorStop(0, `rgba(${c},${o})`); grad.addColorStop(0.75, `rgba(${c},${o})`); grad.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath(); pts.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill();
    }
  }
}
