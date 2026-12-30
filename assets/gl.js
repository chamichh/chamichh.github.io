// The desk: one instanced paper sheet, drawn 900 times, lit by one lamp that casts soft shadows. Plain WebGL2, no library.
// The canvas is transparent: the page's own section colours are the desk, and the shader adds only shadows and the things lying on it.
const SHARED = `
precision highp float;
vec3 rot(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }`;

const SHEET = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 iA; layout(location=3) in vec4 iQ; layout(location=4) in vec4 iD; layout(location=5) in vec4 iC; layout(location=6) in vec4 iU;
// Bends the sheet around its short axis: a cylinder of angle iA.w along its length.
void sheet(out vec3 wp, out vec3 wn, out vec3 lp){
  vec3 p = aP * iD.xyz; vec3 n = aN; lp = p; float k = iA.w;
  if (abs(k) > 0.002) { float r = iD.y / k; float t = k * aP.y; float z = p.z; p.y = (r - z) * sin(t); p.z = r - (r - z) * cos(t); float c = cos(t), s = sin(t); n = vec3(n.x, n.y*c - n.z*s, n.y*s + n.z*c); }
  wp = rot(iQ, p) + iA.xyz; wn = rot(iQ, n);
}`;

const VS = `#version 300 es
${SHARED}${SHEET}
uniform mat4 uVP, uL; invariant gl_Position;
out vec3 vW, vN, vLP; out vec4 vS; flat out vec4 vC, vU, vQ; flat out vec3 vD; flat out float vTex, vBend; out vec2 vUV; flat out float vTop;
void main(){ sheet(vW, vN, vLP); vS = uL * vec4(vW, 1.0); vC = iC; vQ = iQ; vBend = iA.w; vU = iU; vD = iD.xyz; vTex = iD.w; vUV = aP.xy + 0.5; vTop = aN.z > 0.5 ? 1.0 : 0.0; gl_Position = uVP * vec4(vW, 1.0); }`;

const LIGHT = `
uniform sampler2D uDepth; uniform highp sampler2DShadow uShadow; uniform float uTaps, uSoft;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 vogel(float i, float n, float a){ float r = sqrt((i + 0.5) / n), t = i * 2.39996323 + a; return r * vec2(cos(t), sin(t)); }
// Soft shadow whose edge widens with the height of the sheet above what it falls on.
float shade(vec4 s, float bias){
  vec3 c = s.xyz * 0.5 + 0.5; if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float a = ign(gl_FragCoord.xy) * 6.2831853, z = c.z - bias, sum = 0.0, cnt = 0.0;
  for (float i = 0.0; i < 10.0; i++) { float d = texture(uDepth, c.xy + vogel(i, 10.0, a) * uSoft).r; if (d < z) { sum += d; cnt++; } }
  if (cnt < 0.5) return 1.0;
  float pen = clamp((c.z - sum / cnt) * uSoft * 9.0, 0.0007, uSoft), lit = 0.0;
  for (float i = 0.0; i < uTaps; i++) lit += texture(uShadow, vec3(c.xy + vogel(i, uTaps, a) * pen, z));
  return lit / uTaps;
}`;

const FS = `#version 300 es
${SHARED}
in vec3 vW, vN, vLP; in vec4 vS; flat in vec4 vC, vU, vQ; flat in vec3 vD; flat in float vTex, vBend; in vec2 vUV; flat in float vTop;
uniform sampler2D uAtlas, uFilm, uPhoto, uExtra; uniform vec3 uSun, uGround, uLamp, uSky, uEye; out vec4 o;
${LIGHT}
float h1(float n){ return fract(sin(n * 91.345) * 47453.21); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float a = h1(i.x + i.y*57.0), b = h1(i.x+1.0 + i.y*57.0), c = h1(i.x + i.y*57.0+57.0), d = h1(i.x+58.0 + i.y*57.0); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vW);
  // Rounded edges: near the edge of a block its normal turns toward the side it meets, so monitors, boards and desks catch a thin line of light instead of ending in a hard cut. Paper is too thin to show it.
  { vec3 hs = vD * 0.5; float rr = min(0.045, 0.4 * min(hs.x, min(hs.y, hs.z))); if (rr > 0.004 && abs(vBend) < 0.002) { vec3 q = max(abs(vLP) - (hs - rr), 0.0); if (dot(q, q) > 1e-10) N = normalize(rot(vQ, sign(vLP) * q)); } }
  vec3 base = vC.rgb; float wood = vC.a;
  // Film and print lie only on the sheet's face.
  vec2 uv = vec2(vUV.x, 1.0 - vUV.y);
  vec3 print = texture(uAtlas, vU.xy + uv * vU.zw, -0.6).rgb, film = texture(uFilm, uv).rgb;
  float isFilm = step(vU.z, 0.0), isPhoto = step(2.0, vU.x), glow = max(isFilm, step(2.0, vU.y));
  // A third sheet (x offset 4): papers added later, so the full first atlas keeps its layout.
  float isExtra = step(4.0, vU.x);
  print = mix(print, texture(uPhoto, fract(vU.xy) + uv * vU.zw, -0.6).rgb, isPhoto * (1.0 - isExtra));
  print = mix(print, texture(uExtra, fract(vU.xy) + uv * vU.zw, -0.6).rgb, isExtra); // Round 16: a sharper mip level (-0.6) keeps small print legible when a sheet is far away
  base = mix(base, mix(print, film, isFilm), vTex * vTop);
  base = pow(base, vec3(2.2));
  if (wood > 0.01) {
    // Pine: long grain along the board, growth rings on its cut end.
    float id = fract(vD.y * 3.1 + vC.r * 173.0 + vC.g * 331.0) * 60.0;
    vec3 q = vLP / max(vD.z, 0.001); bool end = abs(vLP.y) > vD.y * 0.4985;
    float ring = end ? length(vec2(q.x + id * 0.1 - 3.0, q.z + 2.2)) * 5.0 : (q.x + 0.5 * q.z) * 2.2 + ns(vec2(q.x * 0.9 + id, vLP.y * 0.9)) * 3.4;
    float g = 0.5 + 0.5 * sin(ring * 3.2 + ns(vec2(ring, vLP.y * 2.0)) * 1.5);
    float fine = ns(vec2(vLP.x * 160.0 + vLP.z * 160.0 + id, vLP.y * 5.0));
    vec3 pine = mix(vec3(0.80,0.55,0.28), vec3(0.56,0.31,0.12), pow(g, 2.6) * 0.75); pine *= 0.86 + 0.22 * fine; if (end) pine *= vec3(0.86, 0.80, 0.74);
    pine *= 0.88 + 0.24 * fract(id * 1.7);
    base = mix(base, pine, wood);
  }
  float nl = dot(N, uSun), sh = nl > 0.0 ? shade(vS, 0.0012 + 0.003 * (1.0 - nl)) : 0.0;
  // Light bounced off the coloured desk tints every side that looks down at it; thin paper lets some lamp through.
  vec3 amb = mix(uGround * 0.55 + 0.06, uSky, N.z * 0.5 + 0.5);
  float thin = smoothstep(0.03, 0.01, vD.z) * (1.0 - wood);
  vec3 lit = amb + uLamp * (max(nl, 0.0) * sh + thin * 0.22 * max(-nl, 0.0));
  // The film gives its own light, so it stays true to the camera in every pose.
  vec3 c = base * mix(lit, vec3(1.0), glow * vTex * vTop * 0.92);
  c += (1.0 - glow) * uLamp * 0.05 * pow(max(dot(N, normalize(uSun + V)), 0.0), 40.0) * sh;
  o = vec4(pow(min(c, 1.0), vec3(1.0/2.2)), 1.0);
}`;

const GVS = `#version 300 es
${SHARED}
uniform mat4 uVP, uL; uniform vec2 uC; out vec4 vS;
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vec4 w = vec4(q * 60.0 + uC, 0.0, 1.0); vS = uL * w; gl_Position = uVP * w; }`;
const GFS = `#version 300 es
${SHARED}
in vec4 vS; uniform vec4 uTint; out vec4 o; ${LIGHT}
void main(){ float a = (1.0 - shade(vS, 0.0008)) * uTint.a; o = vec4(uTint.rgb * a, a); }`;
const DVS = `#version 300 es
${SHARED}${SHEET}
uniform mat4 uL; void main(){ vec3 a, b, c; sheet(a, b, c); gl_Position = uL * vec4(a, 1.0); }`;
const DFS = `#version 300 es
precision highp float; void main(){}`;

// A box whose long faces are cut into strips, so it can bend.
function box(seg) {
  const v = [], quad = (a, b, c, d, n) => [a, b, c, a, c, d].forEach((p) => v.push(...p, ...n));
  for (let i = 0; i < seg; i++) {
    const y = i / seg - 0.5, Y = (i + 1) / seg - 0.5;
    quad([-.5, y, .5], [.5, y, .5], [.5, Y, .5], [-.5, Y, .5], [0, 0, 1]);
    quad([.5, y, -.5], [-.5, y, -.5], [-.5, Y, -.5], [.5, Y, -.5], [0, 0, -1]);
    quad([.5, y, .5], [.5, y, -.5], [.5, Y, -.5], [.5, Y, .5], [1, 0, 0]);
    quad([-.5, y, -.5], [-.5, y, .5], [-.5, Y, .5], [-.5, Y, -.5], [-1, 0, 0]);
  }
  quad([-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5], [0, 1, 0]);
  quad([-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [0, -1, 0]);
  return new Float32Array(v);
}

export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const view = (eye, r, u, b) => new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, -dot(r, eye), -dot(u, eye), -dot(b, eye), 1]);

export const FOV = 28 * Math.PI / 180;
// Orbit camera over the desk: pitch 0 looks straight down; sx, sy slide the picture inside the frame like a shift lens.
export function camera(c, aspect) {
  const sp = Math.sin(c.pitch), cp = Math.cos(c.pitch), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
  const back = [sy * sp, -cy * sp, cp]; let r = [cy, sy, 0], u = cross(back, r);
  if (c.roll) { const a = Math.cos(c.roll), b = Math.sin(c.roll), r0 = r, u0 = u; r = r0.map((x, i) => x * a + u0[i] * b); u = u0.map((x, i) => x * a - r0[i] * b); }
  const eye = [0, 1, 2].map((i) => c.look[i] + back[i] * c.dist), f = 1 / Math.tan(FOV / 2), n = 0.3, F = 160; // Round 23: a phone's scenes stand further back (the widest, the three services, at about 96)
  const P = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -c.sx, -c.sy, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]);
  return { eye, vp: mul(P, view(eye, r, u, back)) };
}

export const STRIDE = 20;
export function createDesk(canvas, count, { taps, shadow }) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  };
  const main = prog(VS, FS), ground = prog(GVS, GFS), depth = prog(DVS, DFS), pre = prog(VS, DFS);
  const vao = gl.createVertexArray(), none = gl.createVertexArray(); gl.bindVertexArray(vao);
  const geo = box(8), verts = geo.length / 6; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, geo, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const buf = gl.createBuffer(), data = new Float32Array(count * STRIDE); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); }

  const tex = (min, mag) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const atlas = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([250, 250, 248, 255])); gl.generateMipmap(gl.TEXTURE_2D);
  const photo = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([230, 232, 238, 255])); gl.generateMipmap(gl.TEXTURE_2D);
  const extra = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([250, 250, 248, 255])); gl.generateMipmap(gl.TEXTURE_2D);
  const film = tex(gl.LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 44, 40, 255]));
  const dt = tex(gl.NEAREST, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, shadow, shadow);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  const cmp = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.samplerParameteri(cmp, k, v);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const setAtlas = (cv, second) => { gl.activeTexture([gl.TEXTURE0, gl.TEXTURE4, gl.TEXTURE5][second || 0]); gl.bindTexture(gl.TEXTURE_2D, [atlas, photo, extra][second || 0]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  const setFilm = (el) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, film); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el); } catch { /* frame not ready */ } };
  const resize = (w, h) => { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };

  function draw(cam, look) {
    // The lamp stands up and to the left of whatever the camera looks at; its map covers only that part of the desk.
    const s = norm(look.sun), e = look.extent, r = norm(cross([0, 1, 0], s)), u = cross(s, r), c = look.center;
    const V = view([0, 1, 2].map((i) => c[i] + s[i] * 30), r, u, s), O = new Float32Array([1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -1 / 22, 0, 0, 0, -30 / 22, 1]), L = mul(O, V);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.disable(gl.BLEND); gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, shadow, shadow); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.uL, false, L); gl.drawArraysInstanced(gl.TRIANGLES, 0, verts, count);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, film); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, photo); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, extra);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, dt); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, dt); gl.bindSampler(3, cmp);
    const common = (g) => { gl.useProgram(g.p); gl.uniformMatrix4fv(g.u.uVP, false, cam.vp); gl.uniformMatrix4fv(g.u.uL, false, L); gl.uniform1i(g.u.uDepth, 2); gl.uniform1i(g.u.uShadow, 3); gl.uniform1f(g.u.uTaps, taps); gl.uniform1f(g.u.uSoft, Math.min(0.03, 0.42 / e)); };
    // Depth first, colour second: only the sheets that can be seen are lit, however tall the stack.
    gl.useProgram(pre.p); gl.uniformMatrix4fv(pre.u.uVP, false, cam.vp); gl.colorMask(false, false, false, false); gl.drawArraysInstanced(gl.TRIANGLES, 0, verts, count); gl.colorMask(true, true, true, true);
    common(main); gl.uniform1i(main.u.uAtlas, 0); gl.uniform1i(main.u.uFilm, 1); gl.uniform1i(main.u.uPhoto, 4); gl.uniform1i(main.u.uExtra, 5); gl.uniform3fv(main.u.uSun, s); gl.uniform3fv(main.u.uGround, look.ground); gl.uniform3fv(main.u.uLamp, look.lamp); gl.uniform3fv(main.u.uSky, look.sky); gl.uniform3fv(main.u.uEye, cam.eye);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, verts, count);
    // Shadows on the desk itself: only darkness, laid over the section's colour.
    gl.bindVertexArray(none); common(ground); gl.uniform4fv(ground.u.uTint, look.shadow); gl.uniform2f(ground.u.uC, c[0], c[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindSampler(3, null);
  }
  return { gl, data, draw, resize, setAtlas, setFilm, clear() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } };
}
