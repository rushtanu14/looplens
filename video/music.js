// The film's music and sounds, made from scratch in code, so there is nothing to license.
// Every step of the stairs has its note, one higher than the one before. Where the sixth step is missing, its note is missing too.
// It is heard once, at the very end.
import { SONG } from './song.js'

const RATE = 48_000
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }
/** "F#4" to hertz. */
const hz = (note) => 440 * 2 ** ((N[note.slice(0, -1)] + 12 * (Number(note.at(-1)) + 1) - 69) / 12)

/** Writes the whole sound. `starts` holds the second each scene begins, `sounds` all that is heard in the picture. */
export async function score(length, starts, sounds) {
  const audio = new OfflineAudioContext(2, Math.ceil(length * RATE), RATE)
  let seed = 11
  // mulberry32, in the public domain
  const chance = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }

  // ---- The desk ----
  const gain = (value, to) => { const node = new GainNode(audio, { gain: value }); if (to) node.connect(to); return node }
  const out = new DynamicsCompressorNode(audio, { threshold: -14, ratio: 2.5, attack: 0.012, release: 0.25, knee: 12 })
  const whole = gain(1)
  out.connect(whole)
  whole.connect(audio.destination)
  whole.gain.setValueAtTime(1, Math.max(0, length - 1.6))
  whole.gain.linearRampToValueAtTime(0, length)
  const music = gain(0.9, out)
  const effects = gain(1, out)
  const noise = audio.createBuffer(1, RATE * 4, RATE)
  noise.getChannelData(0).forEach((_, i, all) => { all[i] = chance() * 2 - 1 })
  const hall = audio.createBuffer(2, RATE * 2.6, RATE)
  for (const side of [0, 1]) {
    const data = hall.getChannelData(side)
    let dull = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / RATE
      // Later echoes are duller, as in a real room.
      dull += (chance() * 2 - 1 - dull) * Math.max(0.06, 0.6 * Math.exp(-t * 1.9))
      data[i] = dull * Math.exp(-t * 2.5) * Math.min(1, t / 0.008)
    }
  }
  const room = new ConvolverNode(audio, { buffer: hall })
  room.connect(gain(0.42, out))
  const place = (dry, wet, pan = 0, into = music) => {
    const node = new StereoPannerNode(audio, { pan })
    node.connect(gain(dry, into))
    node.connect(gain(wet, room))
    return node
  }
  const hum = (type, frequency, from, to, into, detune = 0) => {
    const osc = new OscillatorNode(audio, { type, frequency, detune })
    osc.connect(into)
    osc.start(Math.max(0, from))
    osc.stop(Math.min(length, to))
    return osc
  }
  const hiss = (from, seconds, into) => {
    const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true })
    source.connect(into)
    source.start(Math.max(0, from), chance() * 3, seconds)
  }

  // ---- The instruments ----
  const bars = [place(0.9, 0.42, -0.22), place(0.9, 0.42, 0.22), place(0.9, 0.42, 0)]
  /** A wooden bar struck with a soft mallet: the tone, a high partial that dies at once, and the knock. */
  const wood = (at, note, loud = 1, side = 2, long = 1) => {
    const f = hz(note)
    if (at >= length) return
    for (const [times, level, fade] of [[1, 1, 0.46 * long], [3.93, 0.26, 0.075], [9.2, 0.07, 0.03], [2, 0.07, 0.25]]) {
      if (f * times > 12000) continue
      const env = gain(0, bars[side])
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(0.2 * loud * level, at + 0.0025)
      env.gain.setTargetAtTime(0, at + 0.0025, fade * 0.6 * (260 / f) ** 0.25)
      hum('sine', f * times, at, at + fade * 5 + 0.1, env)
    }
    const band = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 1400, Q: 1.1 })
    band.connect(bars[side])
    const env = gain(0, band)
    env.gain.setValueAtTime(0.1 * loud, at)
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.035)
    hiss(at, 0.045, env)
  }
  const keys = place(0.8, 0.5, 0.06)
  /** A felt piano: a few partials that each fade at their own pace, and the soft knock of the hammer. */
  const piano = (at, note, seconds, force) => {
    const f = hz(note)
    const from = Math.max(0, at + (chance() - 0.5) * 0.012)
    const hold = 2.4 * (220 / f) ** 0.4
    for (let n = 1; n <= 6; n++) {
      const pitch = f * n * Math.sqrt(1 + 0.0004 * n * n)
      if (pitch > 8000) break
      const loud = 0.15 * force * [1, 0.48, 0.24, 0.12, 0.06, 0.035][n - 1] * force ** (n * 0.18)
      const tau = hold / (1 + 0.6 * (n - 1))
      const end = Math.min(length, from + Math.min(seconds + 1.4, tau * 5))
      if (end <= from + 0.06) continue
      const env = gain(0, keys)
      env.gain.setValueAtTime(0, from)
      env.gain.linearRampToValueAtTime(loud, from + 0.008)
      env.gain.setTargetAtTime(0, from + 0.008, tau * 0.55)
      env.gain.setTargetAtTime(0, Math.min(end - 0.05, from + seconds), 0.28)
      hum('sine', pitch, from, end, env, n < 3 ? -0.9 : 0)
      if (n < 3) hum('sine', pitch, from, end, env, 1.1)
    }
  }
  const warmth = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 700, Q: 0.3 })
  warmth.connect(place(0.75, 0.6))
  const pad = (from, seconds, notes, loud) => {
    const end = Math.min(length, from + seconds + 1.3)
    for (const note of notes) {
      const env = gain(0, warmth)
      env.gain.setValueAtTime(0, from)
      env.gain.linearRampToValueAtTime(0.03 * loud, Math.min(end, from + 0.9))
      env.gain.setValueAtTime(0.03 * loud, Math.max(from + 0.91, Math.min(end - 0.01, from + seconds - 0.2)))
      env.gain.linearRampToValueAtTime(0, end)
      for (const detune of [-7, 0, 6]) hum('sawtooth', hz(note), from, end, env, detune)
    }
  }
  const low = place(1, 0.02)
  const bass = (at, note, seconds, loud) => {
    const env = gain(0, low)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(0.21 * loud, at + 0.02)
    env.gain.setTargetAtTime(0.12 * loud, at + 0.02, 0.3)
    env.gain.setTargetAtTime(0, at + seconds - 0.06, 0.07)
    hum('sine', hz(note), at, at + seconds + 0.5, env)
    hum('triangle', hz(note) * 2, at, at + seconds + 0.5, gain(0.2, env))
  }
  const drums = place(1, 0.06)
  const kick = (at, loud) => {
    const env = gain(0, drums)
    env.gain.setValueAtTime(0.36 * loud, at)
    env.gain.setTargetAtTime(0, at + 0.03, 0.075)
    const osc = hum('sine', 110, at, at + 0.5, env)
    osc.frequency.setValueAtTime(110, at)
    osc.frequency.exponentialRampToValueAtTime(46, at + 0.08)
  }
  const brush = (at, loud, frequency, fade, pan = 0) => {
    const band = new BiquadFilterNode(audio, { type: 'bandpass', frequency, Q: 0.9 })
    band.connect(place(1, 0.14, pan))
    const env = gain(0, band)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(loud, at + 0.005)
    env.gain.setTargetAtTime(0, at + 0.005, fade)
    hiss(at, fade * 7, env)
  }

  // ---- What is heard in the picture ----
  const wet = place(0.9, 0.3, 0, effects)
  const knock = (at, f0, f1, fall, loud, fade) => {
    const env = gain(0, wet)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(loud, at + 0.002)
    env.gain.setTargetAtTime(0, at + 0.004, fade)
    const osc = hum('sine', f0, at, at + fade * 8, env)
    osc.frequency.setValueAtTime(f0, at)
    osc.frequency.exponentialRampToValueAtTime(f1, at + fall)
  }
  const puff = (at, seconds, loud, from, to, q = 0.8) => {
    const band = new BiquadFilterNode(audio, { type: 'bandpass', frequency: from, Q: q })
    band.frequency.setValueAtTime(from, Math.max(0, at))
    band.frequency.exponentialRampToValueAtTime(to, at + seconds)
    band.connect(wet)
    const env = gain(0, band)
    env.gain.setValueAtTime(0, Math.max(0, at))
    env.gain.linearRampToValueAtTime(loud, at + seconds * 0.4)
    env.gain.linearRampToValueAtTime(0, at + seconds)
    hiss(at, seconds, env)
  }
  const play = {
    /** A key of a laptop. */
    key: (at) => { knock(at, 420 + chance() * 90, 240, 0.01, 0.05, 0.008); puff(at - 0.004, 0.028, 0.07, 2400, 3400, 0.7) },
    click: (at) => { knock(at, 1500, 900, 0.008, 0.045, 0.006); knock(at + 0.085, 1150, 800, 0.008, 0.03, 0.005) },
    /** A ball rolls for so many seconds. */
    roll: (at, seconds = 0.8, loud = 1) => { puff(at, seconds, 0.1 * loud, 170, 260, 0.9); puff(at, seconds, 0.018 * loud, 900, 1300, 1.4) },
    /** A cube that is not there touches one that is. */
    touch: (at) => { knock(at, 980, 760, 0.01, 0.035, 0.014) },
    /** One of many balls falls through the floor. */
    fallen: (at, loud = 1) => { knock(at, 340 + chance() * 300, 150, 0.06, 0.06 * loud, 0.028) },
    /** It lands far below. */
    drop: (at, loud = 1) => { knock(at, 190, 84, 0.05, 0.28 * loud, 0.05); puff(at - 0.01, 0.07, 0.06 * loud, 700, 400) },
    /** A soft step on something solid. */
    step: (at, loud = 1) => { knock(at, 230, 120, 0.03, 0.12 * loud, 0.03); puff(at - 0.004, 0.03, 0.03 * loud, 900, 600) },
    note: (at, note, loud = 1, long = 1) => wood(at, note, loud, 2, long),
    /** Not a buzzer: two soft low notes that lean on each other. */
    wrong: (at) => { wood(at, 'D#3', 0.75, 0, 0.7); wood(at + 0.09, 'D3', 0.7, 1, 0.7) },
    air: (at, seconds = 0.6, loud = 1, from = 400, to = 1800) => puff(at, seconds, 0.05 * loud, from, to, 0.6),
  }
  for (const [at, name, ...rest] of sounds) if (at >= 0 && at < length) play[name](at, ...rest)

  SONG({ starts, wood, piano, pad, bass, kick, brush, warmth })

  const made = await audio.startRendering()
  // As loud as other films on the web, and never over the edge.
  const [left, right] = [made.getChannelData(0), made.getChannelData(1)]
  let top = 0
  for (const side of [left, right]) for (const v of side) top = Math.max(top, Math.abs(v))
  const scale = 0.89 / top
  const wav = new DataView(new ArrayBuffer(44 + left.length * 4))
  const text = (at, s) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); wav.setUint32(4, 36 + left.length * 4, true); text(8, 'WAVEfmt ')
  wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 2, true); wav.setUint32(24, RATE, true)
  wav.setUint32(28, RATE * 4, true); wav.setUint16(32, 4, true); wav.setUint16(34, 16, true); text(36, 'data'); wav.setUint32(40, left.length * 4, true)
  for (let i = 0; i < left.length; i++) {
    wav.setInt16(44 + i * 4, left[i] * scale * 32767, true)
    wav.setInt16(46 + i * 4, right[i] * scale * 32767, true)
  }
  await fetch('/sound', { method: 'PUT', body: wav.buffer })
}
