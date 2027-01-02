// The camera. A small path tracer for cubes, balls and a floor: light, shadow, depth of field and motion blur are worked out and
// not painted.

const SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size, shift;
uniform vec3 eye, at;
uniform float zoom, lens, focus, seed, fogNear, fogFar;
uniform vec3 back, ground;   // the color far away, and of the floor
uniform float day;           // how bright the room is, 1 by day
uniform vec4 bulb;           // a small round lamp: where it is, and how large
uniform vec3 bulbLight;
uniform vec3 from[7], to[7]; // where each ball is when the shutter opens and closes
uniform vec3 tint[7];
// The blocks: where the middle is when the shutter opens and closes, half the size with the round edge, color, own light.
const int BLOCKS = 26;
uniform int blocks;
uniform vec3 mid0[BLOCKS], mid1[BLOCKS], half_[BLOCKS], base_[BLOCKS];
uniform float glow_[BLOCKS];
uniform int drawn_[BLOCKS]; // 1 when only its edges are there, as a broken line
uniform int rays, begun;
out vec4 color;

const float PI = 3.14159265;
const float R = .5;
const vec3 PAPER = vec3(.847, .905, .896); // rgb(237, 244, 243), the page of the app, in linear light
const vec3 NAVY = vec3(.00273, .0152, .0307);

uvec4 state;
void mixBits() {
  state = state * 1664525u + 1013904223u;
  state.x += state.y * state.w; state.y += state.z * state.x; state.z += state.x * state.y; state.w += state.y * state.z;
  state ^= state >> 16u;
  state.x += state.y * state.w; state.y += state.z * state.x; state.z += state.x * state.y; state.w += state.y * state.z;
}
vec2 two() { mixBits(); return vec2(state.xy) / 4294967296.; }
float one() { mixBits(); return float(state.x) / 4294967296.; }
/** The choices for what the eye sees first are spread evenly over all rays of a point, which leaves much less grain than chance. */
vec4 shift0, shift1, shift2;
float turn_;
vec2 even(int pair) {
  const float G = 1.0850702245491450828; // the real root of x^9 = x + 1
  float a = float(pair * 2 + 1);
  vec2 start = pair == 0 ? shift0.xy : pair == 1 ? shift0.zw : pair == 2 ? shift1.xy : shift1.zw;
  return fract(start + turn_ * vec2(pow(G, -a), pow(G, -a - 1.)));
}

// ---- A field of balls, one for each student ----
uniform int field;       // how many there are
uniform uint marks[18];  // one bit for each: whether it stands out
uniform float red, fall; // how much color they have got, and for how many seconds they have been falling
const float CELL = 1.3;
const ivec2 GRID = ivec2(28, 20);

bool marked(int k) { return ((marks[k >> 5] >> uint(k & 31)) & 1u) == 1u; }
/** How deep ball k has fallen by now. */
float drop(int k) {
  if (fall <= 0. || !marked(k)) return 0.;
  float t = max(0., fall - fract(sin(float(k) * 12.9898) * 43758.5453) * 1.5);
  return -5.5 * t * t;
}

/** Walks through the squares of the field that a ray crosses. Every ball stays inside its own square. */
float crowd(vec3 o, vec3 d, float far, out vec3 n, out vec3 base) {
  float a = -o.y / d.y, b = (2. * R - o.y) / d.y;
  float t = max(min(a, b), 0.), end = min(max(a, b), far);
  vec2 corner = vec2(GRID) * .5, p = (o.xz + d.xz * t) / CELL + corner, v = d.xz / CELL;
  ivec2 c = ivec2(floor(p)), way = ivec2(sign(v));
  vec2 next = (vec2(c) + step(0., v) - p) / v + t, each = abs(1. / v);
  for (int i = 0; i < 40; i++) {
    int k = c.y * GRID.x + c.x;
    if (c.x >= 0 && c.y >= 0 && c.x < GRID.x && k < field) {
      bool mark = marked(k);
      vec3 q = o - vec3((float(c.x) + .5 - corner.x) * CELL, R + drop(k), (float(c.y) + .5 - corner.y) * CELL);
      float s = dot(q, d), h = s * s - dot(q, q) + R * R;
      if (h > 0.) {
        float near = -s - sqrt(h);
        if (near > .001 && near < far) { n = (q + d * near) / R; base = mix(vec3(.84, .86, .855), vec3(.8, .13, .055), mark ? red : 0.); return near; }
      }
    }
    if (next.x < next.y) { if (next.x > end) break; c.x += way.x; next.x += each.x; }
    else { if (next.y > end) break; c.y += way.y; next.y += each.y; }
  }
  return -1.;
}

// ---- The pieces ----
const float EDGE = .07;

float block(vec3 o, vec3 d, vec3 h, out vec3 n) {
  n = vec3(0);
  vec3 m = 1. / d, k = abs(m) * h, a = -m * o - k, b = -m * o + k;
  float near = max(max(a.x, a.y), a.z), far = min(min(b.x, b.y), b.z);
  if (near > far || far < 0.) return -1.;
  float e = min(EDGE, min(h.x, min(h.y, h.z)) * .8), t = max(near, 0.);
  for (int i = 0; i < 14; i++) {
    vec3 p = o + d * t, q = abs(p) - h + e;
    float s = length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - e;
    if (s < .0006) { n = sign(p) * normalize(max(q, vec3(1e-5))); return t; }
    t += s;
    if (t > far) return -1.;
  }
  return -1.;
}

/** Whether a point on the side of a block lies on the broken line along its edges. */
bool dashed(vec3 p, vec3 h) {
  vec3 q = abs(p), e = step(h - .045, q);
  if (e.x + e.y + e.z < 1.5) return false;
  vec3 along = p / h * (floor(h * 3.435 + .25) + .25);
  return e.x + e.y + e.z > 2.5 || abs(fract((e.x < .5 ? along.x : e.y < .5 ? along.y : along.z) + .5) - .5) < .27;
}
float frame(vec3 o, vec3 d, vec3 h) {
  vec3 m = 1. / d, k = abs(m) * h, a = -m * o - k, b = -m * o + k;
  float near = max(max(a.x, a.y), a.z), far = min(min(b.x, b.y), b.z);
  return near < far && near > .001 && dashed(o + d * near, h) ? near : -1.;
}

struct Hit { float t; vec3 n; vec3 base; float coat; vec3 glow; bool floor_; };

/** When the shutter was open for this ray, 0 to 1. */
float moment;

vec3 middle(int i) { return mix(mid0[i], mid1[i], moment); }

bool meets(vec3 o, vec3 d, float far) {
  if (d.y < 0. && -o.y / d.y < far) return true;
  for (int i = 0; i < 7; i++) {
    vec3 c = o - mix(from[i], to[i], moment);
    float b = dot(c, d), h = b * b - dot(c, c) + R * R;
    if (h > 0. && -b - sqrt(h) > .001 && -b - sqrt(h) < far) return true;
  }
  vec3 n, base;
  if (field > 0 && crowd(o, d, far, n, base) > 0.) return true;
  for (int i = 0; i < blocks; i++) {
    if (drawn_[i] == 1) continue; // a line throws no shadow
    float t = block(o - middle(i), d, half_[i], n);
    if (t > .001 && t < far) return true;
  }
  return false;
}

Hit scene(vec3 o, vec3 d) {
  Hit hit = Hit(1e9, vec3(0), vec3(0), 0., vec3(0), false);
  if (d.y < 0.) {
    float t = -o.y / d.y;
    if (t > .001) {
      hit = Hit(t, vec3(0, 1, 0), ground, .12, vec3(0), true);
      // Where a ball of the field has fallen, a hole is left.
      if (field > 0) {
        vec2 g = (o.xz + d.xz * t) / CELL + vec2(GRID) * .5;
        ivec2 c = ivec2(floor(g));
        int k = c.y * GRID.x + c.x;
        if (c.x >= 0 && c.y >= 0 && c.x < GRID.x && k < field && marked(k)) {
          float r = length(fract(g) - .5) * CELL, gone = smoothstep(0., .5, -drop(k));
          if (r < R * gone) { hit.base = mix(NAVY * .6, ground, smoothstep(.2, 1., r / R) * .05); hit.coat = 0.; }
        }
      }
    }
  }
  for (int i = 0; i < 7; i++) {
    vec3 c = o - mix(from[i], to[i], moment);
    float b = dot(c, d), h = b * b - dot(c, c) + R * R;
    if (h < 0.) continue;
    float t = -b - sqrt(h);
    if (t < .001 || t > hit.t) continue;
    hit = Hit(t, (c + d * t) / R, tint[i], .5, vec3(0), false);
  }
  if (field > 0) {
    vec3 n, base;
    float t = crowd(o, d, hit.t, n, base);
    if (t > 0.) hit = Hit(t, n, base, .5, vec3(0), false);
  }
  for (int i = 0; i < blocks; i++) {
    vec3 p = o - middle(i), n;
    if (drawn_[i] == 1) {
      float t = glow_[i] > .004 ? frame(p, d, half_[i]) : -1.;
      if (t > .001 && t < hit.t) hit = Hit(t, -d, vec3(0), 0., base_[i] * glow_[i], false);
      continue;
    }
    float t = block(p, d, half_[i], n);
    if (t < .001 || t > hit.t) continue;
    hit = Hit(t, n, base_[i], .35, base_[i] * glow_[i], false);
  }
  return hit;
}

// ---- The light ----
// One large soft box up on the left, and a bright room around it.
const vec3 BOX = vec3(-5.6, 8.2, 4.4), BOX_U = vec3(1.5, 0., 1.9), BOX_V = vec3(-.9, .9, .7);
const vec3 BRIGHT = vec3(1., .975, .93) * 23.;
uniform float reach;

vec3 room(vec3 d) { return day * mix(PAPER * .66, vec3(.9, .955, 1.) * .66, smoothstep(-.05, .8, d.y)); }

/** The room as it shows in something shiny: darker at the horizon, so edges stand out, with the soft box and a strip of light. */
vec3 shine(vec3 d) {
  vec3 l = normalize(BOX), a = normalize(BOX_U), b = normalize(BOX_V);
  float soft = smoothstep(.3, .27, abs(dot(d - l, a))) * smoothstep(.22, .19, abs(dot(d - l, b))) * step(0., dot(d, l));
  float strip = smoothstep(.07, .05, abs(d.x + .1)) * smoothstep(.05, .2, d.y) * smoothstep(.75, .6, d.y) * step(0., d.z);
  return room(d) * mix(.5, 1.3, smoothstep(0., .9, d.y)) + day * (vec3(7.) * soft + vec3(2.2) * strip);
}

vec3 cosine(vec3 n, vec2 u) {
  float a = 6.2831853 * u.x, r = sqrt(u.y);
  vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t);
  return normalize(t * cos(a) * r + b * sin(a) * r + n * sqrt(max(0., 1. - u.y)));
}

/** Light from the soft box that arrives at a point. */
vec3 key(vec3 o, vec3 n, vec2 u) {
  u = u * 2. - 1.;
  vec3 face_ = cross(BOX_U, BOX_V), l = (BOX + BOX_U * u.x + BOX_V * u.y) * reach - o;
  float away = length(l);
  l /= away;
  float c = dot(l, n);
  if (day < .004 || c <= 0. || meets(o, l, away)) return vec3(0);
  return day * BRIGHT * c * abs(dot(l, normalize(face_))) * length(face_) * reach * reach * 4. / (away * away * PI);
}

/**
 * How light the empty floor would be here. The floor is divided by this, so by day it has exactly the color of the page, and only
 * shadows and reflections are left to see.
 */
vec3 open(vec3 p) {
  vec3 face_ = cross(BOX_U, BOX_V), l = BOX * reach - p;
  float away = length(l);
  l /= away;
  return BRIGHT * l.y * abs(dot(l, normalize(face_))) * length(face_) * reach * reach * 4. / (away * away * PI) + .66 * mix(PAPER, vec3(.9, .955, 1.), .745);
}

/** Light from the small lamp. */
vec3 glowFrom(vec3 o, vec3 n, vec2 u) {
  if (bulb.w <= 0.) return vec3(0);
  // A point on the side of the lamp that can be seen from here.
  vec3 to_ = normalize(o - bulb.xyz), a = normalize(abs(to_.y) < .9 ? cross(to_, vec3(0, 1, 0)) : cross(to_, vec3(1, 0, 0))), b = cross(to_, a);
  float r = sqrt(u.y), turn = 6.2831853 * u.x;
  vec3 l = bulb.xyz + bulb.w * (a * cos(turn) * r + b * sin(turn) * r + to_ * sqrt(1. - r * r) * .0) - o;
  float away = length(l);
  l /= away;
  float c = dot(l, n);
  if (c <= 0. || meets(o, l, away - .002)) return vec3(0);
  return bulbLight * c * bulb.w * bulb.w / (away * away);
}

vec3 light(vec3 o, vec3 d) {
  vec3 sum = vec3(0), through = vec3(1);
  float first = 0.;
  for (int bounce = 0; bounce < 4; bounce++) {
    Hit h = scene(o, d);
    if (bounce == 0 && h.floor_) first = h.t;
    if (h.t > 1e8) { sum += through * (bounce == 0 ? back : room(d)); break; }
    vec3 p = o + d * h.t + h.n * .001;
    if (h.floor_) h.base = mix(h.base, h.base / open(p), day);
    sum += through * h.glow;
    if (bounce == 0) {
      // The clear coat is worked out for every ray and not by chance, or the dark parts would glitter.
      float mirror = h.coat * (.045 + .955 * pow(1. - max(dot(-d, h.n), 0.), 5.));
      vec3 r = normalize(reflect(d, h.n) + .05 * (vec3(two(), one()) * 2. - 1.));
      if (dot(r, h.n) > 0.) {
        Hit m = scene(p, r);
        vec3 seen = h.floor_ ? mix(shine(r), back, day) : shine(r);
        if (m.t < 1e8) { vec3 q = p + r * m.t + m.n * .001; seen = m.glow + m.base * (room(m.n) * .7 + key(q, m.n, two()) + glowFrom(q, m.n, two())); }
        // The lamp itself shows in what is shiny.
        vec3 v = bulb.xyz - p;
        float s = dot(v, r);
        if (bulb.w > 0. && s > 0. && s < m.t) seen += bulbLight * .05 * smoothstep(bulb.w * 1.6, bulb.w * .8, length(v - r * s));
        sum += mirror * min(seen, vec3(6.));
      }
      through *= 1. - mirror;
    }
    through *= h.base;
    sum += through * key(p, h.n, bounce == 0 ? even(2) : two());
    sum += through * glowFrom(p, h.n, bounce == 0 ? fract(even(2) + .37) : two());
    o = p;
    d = cosine(h.n, bounce == 0 ? even(3) : two());
    if (bounce > 1) {
      float keep = max(through.r, max(through.g, through.b));
      if (one() > keep) break;
      through /= keep;
    }
  }
  // Far away the floor becomes the page.
  return mix(sum, back, smoothstep(fogNear, fogFar, first));
}

void main() {
  state = uvec4(uvec2(gl_FragCoord.xy), uint(seed), uint(gl_FragCoord.x * 7. + gl_FragCoord.y * 1311.));
  mixBits(); mixBits();
  // The same for every pass over this picture.
  uvec4 own = state;
  state = uvec4(uvec2(gl_FragCoord.xy), uint(begun >> 20), 77u);
  mixBits(); mixBits();
  shift0 = vec4(two(), two()); shift1 = vec4(two(), two());
  state = own;
  vec3 f = normalize(at - eye), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f);
  vec3 sum = vec3(0);
  for (int i = 0; i < rays; i++) {
    turn_ = float((begun & 1048575) + i);
    moment = (float(i) + one()) / float(rays);
    vec2 j = even(0), w = (gl_FragCoord.xy - .5 + j - .5 * size) / size.y - shift;
    vec3 d = normalize(f * zoom + r * w.x + u * w.y);
    vec2 q = even(1);
    float a = 6.2831853 * q.x, s = sqrt(q.y) * lens;
    vec3 o = eye + (r * cos(a) + u * sin(a)) * s, target = eye + d * (focus / dot(d, f));
    sum += min(light(o, normalize(target - o)), vec3(3.));
  }
  color = vec4(sum / float(rays), 1.);
}`

const DEVELOP = `#version 300 es
precision highp float;
uniform sampler2D film;
uniform float seed;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Straight up to the brightness of the page, so that it meets the real page without a seam. Above that it bends, like film.
vec3 bend(vec3 c) { vec3 k = vec3(.91); return mix(c, k + (1. - k) * (1. - exp(-(c - k) / (1. - k))), step(k, c)); }
void main() {
  // The last number counts how many passes were added up.
  vec4 all = texelFetch(film, ivec2(gl_FragCoord.xy), 0);
  vec3 c = bend(all.rgb / all.a);
  c = mix(12.92 * c, 1.055 * pow(max(c, .0031308), vec3(1. / 2.4)) - .055, step(.0031308, c));
  color = vec4(c + (hash(gl_FragCoord.xy + seed) - .5) / 255., 1.);
}`

const WHOLE = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`

export const PAPER = [0.847, 0.905, 0.896]
export const NAVY = [0.00273, 0.0152, 0.0307]
export const LIME = [0.571, 0.947, 0.08]
export const CORAL = [0.72, 0.115, 0.05]
export const WHITE = [0.84, 0.86, 0.855]
export const R = 0.5

/** Opens the camera on a canvas. Give it a shot, and how many rays each point of the picture gets. */
export function machine(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false })
  for (const name of ['EXT_color_buffer_float', 'EXT_float_blend'])
    if (!gl.getExtension(name)) throw new Error(`This graphics chip cannot add up light (${name}).`)
  const program = (source) => {
    const p = gl.createProgram()
    for (const [kind, text] of [[gl.VERTEX_SHADER, WHOLE], [gl.FRAGMENT_SHADER, source]]) {
      const s = gl.createShader(kind)
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    return { use: () => gl.useProgram(p), at: (name) => gl.getUniformLocation(p, name) }
  }
  const [trace, develop] = [program(SHADER), program(DEVELOP)]
  const { width, height } = canvas

  const film = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, film)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null)
  const frame = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, film, 0)

  return function take(shot, rays = 64, seed = 1) {
    trace.use()
    const one = (name, v) => gl.uniform1f(trace.at(name), v)
    gl.uniform2f(trace.at('size'), width, height)
    gl.uniform3f(trace.at('eye'), ...shot.eye)
    gl.uniform3f(trace.at('at'), ...shot.at)
    gl.uniform2f(trace.at('shift'), ...(shot.shift ?? [0, 0]))
    one('zoom', shot.zoom)
    one('lens', shot.lens ?? 0.05)
    one('focus', shot.focus)
    one('reach', shot.reach ?? 1)
    one('red', shot.red ?? 0)
    one('fall', shot.fall ?? 0)
    one('day', shot.day ?? 1)
    gl.uniform3f(trace.at('back'), ...(shot.back ?? PAPER))
    gl.uniform3f(trace.at('ground'), ...(shot.ground ?? PAPER))
    gl.uniform4f(trace.at('bulb'), ...(shot.bulb ?? [0, 0, 0, 0]))
    gl.uniform3f(trace.at('bulbLight'), ...(shot.bulbLight ?? [0, 0, 0]))
    gl.uniform1i(trace.at('field'), shot.field ?? 0)
    gl.uniform1uiv(trace.at('marks'), shot.marks ?? new Uint32Array(18))
    one('fogNear', shot.fog?.[0] ?? 7)
    one('fogFar', shot.fog?.[1] ?? 24)
    const all = shot.blocks
    gl.uniform1i(trace.at('blocks'), all.length)
    for (const [name, pick] of [['mid0', (b) => b.mid], ['mid1', (b) => b.to ?? b.mid], ['half_', (b) => b.half], ['base_', (b) => b.base ?? NAVY]])
      gl.uniform3fv(trace.at(name), all.flatMap(pick))
    gl.uniform1fv(trace.at('glow_'), all.map((b) => b.glow ?? 0))
    gl.uniform1iv(trace.at('drawn_'), all.map((b) => (b.drawn ? 1 : 0)))
    gl.uniform3fv(trace.at('from'), shot.balls.flatMap((b) => b.from))
    gl.uniform3fv(trace.at('to'), shot.balls.flatMap((b) => b.to))
    gl.uniform3fv(trace.at('tint'), shot.balls.flatMap((b) => b.tint))
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.SCISSOR_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    // A little light at a time, and in strips: the system stops whatever keeps the graphics chip busy for too long.
    const each = 8
    gl.uniform1i(trace.at('rays'), each)
    for (let pass = 0; pass < Math.ceil(rays / each); pass++) {
      one('seed', seed * 977 + pass * 131 + 1)
      gl.uniform1i(trace.at('begun'), ((seed % 2000) << 20) + pass * each)
      for (let i = 0; i < 4; i++) {
        gl.scissor(0, (i * height) / 4, width, height / 4)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.finish()
    }
    gl.disable(gl.BLEND)
    gl.disable(gl.SCISSOR_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    develop.use()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, film)
    gl.uniform1i(develop.at('film'), 0)
    gl.uniform1f(develop.at('seed'), seed)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.finish()
    if (gl.isContextLost()) throw new Error('The graphics chip gave up. Film fewer scenes at once.')
  }
}
