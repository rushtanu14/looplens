// The loop as a staircase: a flat tile, then steps of one, two, three and four cubes. Ten cubes in all, which is what the code
// prints. The step that everybody expects next would have five.
import { add, mix } from './kit.js'
import { LIME, machine, PAPER, R, WHITE } from './machine.js'

/** The side of a cube, and the place of step k. */
export const S = 1.36
export const placeX = (k) => (k < 0 ? -1.22 : k * S)
/** How high the top of step k is. */
export const top = (k) => (k > 0 ? k * S : k ? 0 : 0.14)
const HALF = S / 2 - 0.025
const LINE = [0.85, 0.93, 1]

/** Step k. `up` is how much of it has risen out of the floor, `give` how far it is pressed down. */
export function step(k, { up = 1, give = 0, base = LIME, glow = 0.1 } = {}) {
  if (up <= 0) return []
  if (!k) return [{ mid: [0, 0.07 * up - give, 0], half: [HALF, 0.07 * up, HALF], base, glow }]
  return Array.from({ length: k }, (_, j) => ({ mid: [placeX(k), (j + 0.5) * S - (1 - up) * k * S - give, 0], half: [HALF, HALF, HALF], base, glow }))
}
/** A cube that is only assumed: a broken line along every edge. */
export const outline = (mid, glow = 1, base = LINE) => ({ mid, half: [HALF, HALF, HALF], base, glow, drawn: true })
/** So many assumed cubes where step k would be. */
export const ghost = (k, glow = 1, { base = LINE, tall = k } = {}) =>
  glow < 0.01 ? [] : tall ? Array.from({ length: tall }, (_, j) => outline([placeX(k), (j + 0.5) * S, 0], glow, base)) : [{ ...outline([placeX(k), 0.07, 0], glow, base), half: [HALF, 0.07, HALF] }]

/** Where the ball is when it stands on step k. */
export const on = (k) => [placeX(k), top(k) + R, 0]
/** From one step to the next in an arc, `p` from 0 to 1. */
export function hop(a, b, p, high = 0.62) {
  const [x0, y0] = on(a)
  const [x1, y1] = on(b)
  return [mix(x0, x1, p), mix(y0, y1, p) + 4 * high * p * (1 - p), 0]
}

/** Half of every 1/30 second the shutter is open. */
const SHUTTER = 1 / 60
/** A ball whose place is a function of time, with the blur of its motion. */
export const ball = (at, t, tint = WHITE) => ({ from: at(t - SHUTTER / 2), to: at(t + SHUTTER / 2), tint })
const NOWHERE = { from: [0, -60, 0], to: [0, -60, 0], tint: WHITE }

const DARK = { day: 0.02, back: [0.0021, 0.0062, 0.0118], ground: [0.007, 0.02, 0.034] }
/** From night, 0, to day, 1. */
export const mood = (p) => ({
  day: mix(DARK.day, 1, p),
  back: DARK.back.map((v, i) => mix(v, PAPER[i], p)),
  ground: DARK.ground.map((v, i) => mix(v, PAPER[i], p)),
})

/** Where a point of the 3D world is on the stage. */
export function spot({ eye, at, zoom, shift = [0, 0] }, p) {
  const minus = (a, b) => a.map((v, i) => v - b[i])
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
  const unit = (a) => a.map((v) => v / Math.hypot(...a))
  const f = unit(minus(at, eye))
  const r = unit([-f[2], 0, f[0]])
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
  const v = minus(p, eye)
  const away = dot(v, f)
  return { x: 960 + ((zoom * dot(v, r)) / away + shift[0]) * 1080, y: 540 - ((zoom * dot(v, u)) / away + shift[1]) * 1080 }
}

/** A canvas behind everything else, and the camera in front of it. */
export function studio(stage) {
  const canvas = add(stage, '<canvas class="fill" width="1920" height="1080"></canvas>')
  const take = machine(canvas)
  const sync = new Uint8Array(4)
  let last = ''
  return (t, { balls = [], ...shot }) => {
    if (!window.seen) return
    // While nothing moves, the picture from before is still right.
    const same = JSON.stringify([balls, shot])
    if (same === last) return
    last = same
    const away = Math.hypot(...shot.eye.map((v, i) => v - shot.at[i]))
    take({ blocks: [], focus: away, ...shot, balls: [...balls, ...Array(7).fill(NOWHERE)].slice(0, 7) }, window.RAYS, 1 + (Math.round(t * 30) % 997))
    canvas.getContext('webgl2').readPixels(0, 0, 1, 1, 6408, 5121, sync)
  }
}
