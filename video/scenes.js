// The six scenes. Each is a function of time. The stairs are the loop: step i has i cubes, ten cubes in all. Solid cubes are
// right or done, broken lines are only assumed.
import { add, blend, captions, inOut, linear, look, mix, mouse, openApp, out, path, put, ramp, soft, sound } from './kit.js'
import { CORAL, LIME, NAVY, WHITE } from './machine.js'
import { ball, ghost, hop, mood, on, outline, placeX, S, spot, step, studio, top } from './stairs.js'

/** One beat. Every landing and every cut is on a beat, and every scene has whole bars of four. */
const B = 0.6
const NOTES = ['C4', 'D4', 'E4', 'G4', 'A4']
const SUMS = [0, 1, 3, 6, 10]
const FIVE = [0, 1, 2, 3, 4]
/** The color of a broken line by day. */
const PENCIL = [0.12, 0.19, 0.23]
/** A step gives way a little when the ball lands on it. */
const press = (s) => (s < 0 ? 0 : 0.07 * Math.exp(-s * 9) * Math.sin(Math.min(1, s * 14) * 1.57))
/** A number that changes jumps once. */
const jump = (t, all) => 1 + 0.12 * Math.max(0, ...all.map((at) => (t < at ? 0 : 1 - ramp(t, at, 0.35))))

// ---- 1. Up the stairs, and one step too far ----
const LAST = { eye: [1.85, 7.15, 9.6], at: [6.65, 6.1, 0], zoom: 1.5, shift: [0, 0], lens: 0.085, reach: 10, fog: [14, 40] }
const fall = {
  name: 'fall', length: 12 * B,
  async build(stage) {
    const take = studio(stage)
    stage.classList.add('night')
    const name = add(stage, '<div class="name"><b>StepCoach</b><span>Loop practice for beginners in programming</span></div>')
    const say = captions(stage, [[4.0, 7.05, 'You expect|one more stair.', 'left night'], [5.0, 7.05, 'It isn’t there.', 'left night third']])
    sound(...FIVE.flatMap((k) => [[B * (k + 1), 'note', NOTES[k], 1.3], [B * (k + 1), 'step', 0.7]]), [3.62, 'air', 0.9, 1, 900, 220], [4.72, 'drop', 0.6])
    const leave = B * 5 // here it leaves the last step, and would land one beat later
    const where = (t) => {
      const beat = t / B - 1
      const k = Math.floor(beat)
      if (beat < 0) return hop(-1, 0, 1 + beat, 1.5)
      if (k < 4) return hop(k, k + 1, beat - k)
      if (t < leave + B) return hop(4, 5, (t - leave) / B)
      // No step: it keeps its speed and falls on.
      const [x, y] = on(5)
      const s = t - leave - B
      return [x + 0.35 * s, y + ((y - hop(4, 5, 0.98)[1]) / (0.02 * B)) * s - 11 * s * s, 0]
    }
    return (t) => {
      const [x, y] = where(t)
      // The camera climbs along, just as sure of itself, and goes one step too far as well.
      const view = path(t, [[0, { x: 0.15, y: 1.25 }, linear], [B, { x: 0.5, y: 1.5 }, linear], [B * 5, { x: 4.5, y: 5.6 }, linear], [B * 6.6, { x: 6.1, y: 6.7 }, out], [7.2, { x: 6.25, y: 6.45 }, inOut]])
      const seen = ramp(t, leave + B - 0.03, 0.12, linear)
      look(name, { x: 120, y: 110, o: 1 - ramp(t, 3.2, 0.4) })
      say(t)
      take(t, {
        ...mood(0), ...LAST, eye: [view.x - 4.4, view.y + 0.7, 9.6], at: [view.x + 0.4, view.y - 0.35, 0],
        balls: [ball(where, t)],
        blocks: FIVE.flatMap((k) => step(k, { give: press(t - B * (k + 1)), glow: 0.004 })).concat(ghost(5, seen * mix(1.25, 0.62, ramp(t, leave + B, 2.4)))),
        bulb: [x - 0.9, y + 2.3, 2.3, 0.55], bulbLight: [1, 0.97, 0.9].map((v) => v * 62 * mix(0.6, 1, ramp(t, 0, 0.5, soft))),
      })
    }
  },
}

// ---- 2. What the code does, and two ways to get it wrong ----
/** The camera for everything that has the page on the left and the stairs on the right. */
const DESK = { eye: [-4.4, 3.5, 17.6], at: [2.9, 2.95, 0], zoom: 1.62, shift: [0.485, 0.045], lens: 0.05, reach: 10, fog: [20, 40] }
/** The window of the real page: as wide as a phone held sideways. */
const PAGE = { width: 440, height: 700 }
/** Where its code stands while the film explains it. */
const CODE = { x: 18, y: 216, s: 2.3, at: [90, 330] }

/** A big number with a few words above it. */
const counter = (stage, words = 'total') => {
  const el = add(stage, `<div class="counter"><small>${words}</small><b></b></div>`)
  const b = el.querySelector('b')
  return (value, { o = 1, wrong = false, s = 1, x = 1104, y = 118, words: now = words } = {}) => {
    el.firstElementChild.textContent = now
    b.textContent = value
    el.classList.toggle('wrong', wrong)
    look(el, { x, y, o })
    b.style.transform = `scale(${s})`
  }
}
/** The value of i under every step. */
const feet = (stage, values = [0, 1, 2, 3, 4, 5]) => {
  const all = ['i =', ...values].map((k) => add(stage, `<i class="foot">${k}</i>`))
  return (shot, shown) => all.forEach((el, n) => {
    const { x, y } = spot(shot, [placeX(n - 1), 0, S / 2 + 0.8])
    look(el, { x: x - 40, y: y - 20, o: n ? (shown[n - 1] ?? 0) : Math.max(...shown) })
  })
}
/** A frame around some words of the code, for as long as they are meant. */
const marker = (stage, app, words, from, to, kind = '') => {
  const el = add(stage, `<div class="mark ${kind}"></div>`)
  return (t) => {
    const o = ramp(t, from, 0.25) * (1 - ramp(t, to - 0.25, 0.25))
    if (!o) return look(el, { o })
    const { x, y, w, h } = app.words(app.find('pre'), words)
    put(el, { x: x - 9, y: y - 4, w: w + 15, h: h + 8 }, o)
  }
}

const count = {
  name: 'count', length: 60 * B,
  async build(stage) {
    const take = studio(stage)
    const app = await openApp(stage, '/app/?stepcoach', PAGE)
    const [said, printed, number] = ['a beginner', 'the loop', 'total'].map((words) => counter(stage, words))
    const under = feet(stage)
    // The sentence, and the part of the code that says the same.
    const PAIRS = [['Start at 0', 'i = 0'], ['Add', 'total += i'], ['every number', 'i += 1'], ['below 5', 'i < 5']].map(([plain, code], n) => ({ plain, code, at: 4.6 + n * 0.95 }))
    const marks = PAIRS.map(({ code, at }) => marker(stage, app, code, at, at + 0.95)).concat(
      marker(stage, app, 'total += i', 13.4, 15.25), marker(stage, app, 'i += 1', 15.25, 16), marker(stage, app, 'total += i', 16, 18.9), marker(stage, app, 'i < 5', 18.9, 22.2))
    // The first steps are slow, the last ones quick.
    const RISE = [25, 27, 29, 30, 31].map((beat) => beat * B)
    const [MANY, HIGH, WHICH] = [38, 44, 51].map((beat) => beat * B)
    const sentence = captions(stage, [[1.5, 8.4, 'Start at 0. Add every|number below 5.', 'ink']])
    const plain = [[0, 1, 2], [3], [4, 5], [6, 7]].map((all) => all.map((n) => stage.querySelectorAll('.caption.ink span')[n]))
    const say = captions(stage, [
      [8.6, 12.3, 'A beginner says 15. The loop gives 10.', 'low'],
      [12.5, 18.5, 'Each step adds the counter *i* to the total, then raises *i* by 1.', 'low'],
      [18.7, 22.4, 'At 5 it stops. The total is 10.', 'low'],
      [MANY, 26.1, 'One step too many gives 15.', 'low'],
      [HIGH, 30.3, 'Every step one too high gives 15 too.', 'low'],
      [WHICH, 35.6, 'Five too many. But which five? The answer can’t tell you.', 'low'],
    ])
    // The ball from the night lands in front of the first step, waits, and takes each step on the beat.
    const where = (s) => {
      const k = RISE.filter((at) => s >= at - 0.35).length
      return k ? hop(k - 2, k - 1, ramp(s, RISE[k - 1] - 0.35, 0.35, linear), 0.7) : [placeX(-1), 0.5 + 9 * (1 - ramp(s, 1.8, 0.6, (p) => p * p)), 0]
    }
    /** Where the five cubes too many are: 0 is one step further, 1 is on top of the five steps. At the end they go back and forth. */
    const moved = (t, j) => ramp(t, HIGH + j * 0.15, 0.8, inOut) - ramp(t, WHICH + 0.6 + (4 - j) * 0.1, 0.8, inOut) + ramp(t, WHICH + 2.7 + j * 0.1, 0.8, inOut)
    sound([2.4, 'step', 0.6], [8.7, 'wrong', 0.5], [10.2, 'touch'], ...PAIRS.map(({ at }) => [at, 'touch']), ...RISE.flatMap((at, k) => [[at, 'note', NOTES[k], 0.9], [at, 'step', 0.7]]),
      [MANY + 0.5, 'wrong'], ...FIVE.flatMap((j) => [[MANY + j * 0.09, 'touch'], [HIGH + 0.65 + j * 0.15, 'touch'], [WHICH + 1.25 + j * 0.1, 'touch'], [WHICH + 3.35 + j * 0.1, 'touch']]),
      [HIGH, 'air', 1.2, 0.7, 500, 1500], [WHICH + 0.6, 'air', 1.1, 0.5, 1500, 500], [WHICH + 2.7, 'air', 1.1, 0.5, 500, 1500])
    return (t) => {
      const day = ramp(t, 0, 1.5, soft)
      const shot = { ...blend(LAST, DESK, ramp(t, 0.1, 1.9, inOut)), ...mood(day), fog: [mix(14, 20, day), 40] }
      app.view({ ...CODE, at: [mix(-980, CODE.at[0], ramp(t, 3.4, 0.9)), CODE.at[1]] })
      app.crop('pre')
      marks.forEach((mark) => mark(t))
      PAIRS.forEach(({ at }, n) => plain[n].forEach((word) => word.classList.toggle('meant', t >= at && t < at + 0.95)))
      // One step too many: five cubes that are not there. Then the same five lie on top of the five steps.
      const extra = FIVE.flatMap((j) => {
        const grown = ramp(t, MANY + j * 0.09, 0.35)
        if (!grown) return []
        const p = moved(t, j)
        const arc = Math.sin(Math.PI * p)
        return [outline([mix(placeX(5), placeX(j), p), mix((j + 0.5) * S + (1 - grown) * 1.2, top(j) + S / 2 + 0.01, p) + 1.5 * arc, 0.9 * arc], 1.15, CORAL)]
      })
      const done = RISE.filter((at) => t >= at).length
      const wrong = t >= MANY + 0.5
      const leave = 1 - ramp(t, 12.2, 0.3)
      said(15, { o: ramp(t, 8.7, 0.3) * leave, wrong: true, s: jump(t, [8.7]) })
      printed(10, { o: ramp(t, 10.2, 0.3) * leave, x: 1510, s: jump(t, [10.2]) })
      number(wrong ? 15 : done ? SUMS[done - 1] : '', { o: ramp(t, 14.2, 0.4), wrong, s: jump(t, [...RISE, MANY + 0.5, HIGH + 1.1, WHICH + 1.6, WHICH + 3.7]) })
      // The 1 under the stairs appears while "i += 1" is marked, and only then it is added.
      under(shot, RISE.map((at, k) => ramp(t, k === 1 ? 15.4 : at, 0.3)).concat(ramp(t, MANY, 0.3) * (1 - moved(t, 2))))
      sentence(t)
      say(t)
      take(t, {
        ...shot,
        balls: t < 1.7 ? [] : [ball(where, t)],
        // The stairs from the night sink into the floor, and rise again one by one.
        blocks: FIVE.flatMap((k) => step(k, t < 5 ? { up: 1 - ramp(t, 1.3 + (4 - k) * 0.05, 0.6, soft), glow: 0.1 * day } : { up: ramp(t, RISE[k] - 0.3, 0.3), give: press(t - RISE[k]) }))
          .concat(t < 0.4 ? ghost(5, 0.62 * (1 - ramp(t, 0, 0.4, linear))) : [], extra),
      })
    }
  },
}

// ---- 3. The page asks for every step ----
const coach = {
  name: 'coach', length: 92 * B,
  async build(stage) {
    const take = studio(stage)
    const app = await openApp(stage, '/app/?stepcoach', PAGE)
    const [number, next] = ['total', 'next i'].map((words) => counter(stage, words))
    const under = feet(stage)
    const off = add(stage, '<i class="foot off">2</i>')
    const note = add(stage, '<p class="note">Left: the real page. Right side and frames: only in this film.</p>')
    const LOOPS = [{ i: [5, 4, 3, 2, 1], tall: [1, 1, 1, 1, 1] }, { i: [0, 2, 4, 6, 8], tall: [0, 2, 4, 6, 8] }].map((loop) => ({ ...loop, under: feet(stage, loop.i) }))
    const field = (name) => () => app.where(app.find(`input[name=${name}]`), 0.35)
    const check = () => app.where(app.find('button[type=submit]'))
    const away = () => ({ x: 1760, y: 940 })
    /** When each step is solved, and the two wrong tries before the first and the third. */
    const SOLVED = [45, 50, 65, 69, 73].map((beat) => beat * B)
    const [WRONG, HALF, LIST] = [19, 54, 81].map((beat) => beat * B)
    const marks = [
      marker(stage, app, 'i += 1', 19.2, 20.7, 'slip'), marker(stage, app, 'total += i', 20.7, 22.7, 'slip'),
      marker(stage, app, 'total += i', 23.2, 24.6), marker(stage, app, 'i += 1', 24.6, 26.6), marker(stage, app, 'i < 5', 45.0, 48.4),
    ]
    const say = captions(stage, [
      [0.9, 5.4, 'Debuggers show|the next numbers.|StepCoach asks|you to predict them.', 'right'],
      [5.7, 11.4, 'Each step, you type the new total and the next *i*.|Try 1 and 1.', 'low'],
      [13.7, 17.7, 'The hint gives the rule. The answer stays hidden.', 'low'],
      [17.9, 22.8, 'If you raise *i* first, every step is one too high.', 'low'],
      [22.9, 27.1, '*i* is 0, so add 0 first. Then raise *i*.', 'low'],
      [27.2, 30.0, 'Right. The next step opens.', 'low'],
      [33.4, 38.0, 'It knows: the total is right, the next *i* is off.', 'low'],
      [44.1, 48.6, 'At the end it tells you: 5 is not below 5.', 'low'],
      [49.2, 54.0, 'Three exercises so far. Free, no account, works on a phone.', 'low'],
    ])
    const round = (at, total, next) => [
      { at: at - 1.55, over: 0.36, to: field('total'), click: true, type: `${total}\t${next}` },
      { at: at - 0.4, over: 0.32, to: check, click: true },
    ]
    const point = mouse(stage, away(), [
      { at: 7.3, over: 0.8, to: field('total'), click: true, type: '1' },
      { at: 9.0, over: 0.5, to: field('next'), click: true, type: '1' },
      { at: WRONG - 0.68, over: 0.6, to: check, click: true },
      { at: WRONG + 0.5, over: 0.9, to: away },
      { at: 25.0, over: 0.7, to: field('total'), click: true, type: '\b0' },
      { at: SOLVED[0] - 0.58, over: 0.5, to: check, click: true },
      ...round(SOLVED[1], 1, 2),
      { at: HALF - 1.9, over: 0.4, to: field('total'), click: true, type: '3' },
      { at: HALF - 1.05, over: 0.35, to: field('next'), click: true, type: '2' },
      { at: HALF - 0.36, over: 0.28, to: check, click: true },
      { at: HALF + 0.5, over: 0.8, to: away },
      { at: 37.2, over: 0.6, to: field('next'), click: true, type: '\b3' },
      { at: SOLVED[2] - 0.45, over: 0.37, to: check, click: true },
      ...round(SOLVED[3], 6, 4),
      ...round(SOLVED[4], 10, 5),
    ], 0.1)
    /** The page answers when the button comes up again. */
    const UP = 0.13
    /** What stands in the two fields, as big numbers. They only turn red when the page has checked them. */
    const SAID = [[8.44, 1, ''], [9.84, 1, 1], [26.14, 0, 1], [SOLVED[1] + UP, 1, 2], [31.24, 3, ''], [32.04, 3, 2], [38.24, 3, 3], [SOLVED[3] + UP, 6, 4], [SOLVED[4] + UP, 10, 5]]
    // The first letter of a name chooses it in the list. A list forgets that letter after a second of real time.
    const KEYS = [[LIST + 1.0, 'c'], [LIST + 2.0, '~'], [LIST + 3.1, 's']]
    sound([6.6, 'step', 0.6], [WRONG + UP, 'wrong'], [HALF + UP, 'wrong'], ...SOLVED.flatMap((at, k) => [[at + 0.05, 'note', NOTES[k], 1], [at + 0.02, 'step', 0.5]]), [LIST + 1.0, 'key'], [LIST + 3.1, 'key'])
    const WHOLE = { x: 220, y: 344, s: 1.56, at: [450, 532] }
    const CLOSE = { ...CODE, at: [90, 84] }
    const CARD = { x: 18, y: 343, s: 3.1, at: [70, 84] }
    const MENU = { x: 18, y: 152, s: 2.05, at: [90, 80] }
    return (t) => {
      app.view(path(t, [[0, CODE], [1.5, WHOLE], [5.1, WHOLE], [6.5, CARD], [17.6, CARD], [18.8, CLOSE], [LIST, CLOSE], [LIST + 0.9, MENU]]))
      // The code was there all along. Now the page around it appears, and later only what is used stays.
      const open = ramp(t, 0.1, 1.1, inOut)
      const list = app.find('select')
      if (t >= LIST + 0.9 && list.ownerDocument.activeElement !== list) list.focus()
      const last = (app.find('.coach')?.getBoundingClientRect().bottom ?? 560) + 3
      if (open < 1) app.crop('pre', open)
      else if (t >= LIST + 0.9) app.cutUnder(list.getBoundingClientRect(), last)
      else {
        const code = app.find('pre').getBoundingClientRect()
        const top = mix(mix(0, code.top - 3, ramp(t, 4.9, 0.9)), code.bottom + 2, ramp(t, 5.3, 0.5, inOut) * (1 - ramp(t, 18.2, 0.6, inOut)))
        app.cut(mix(top, list.getBoundingClientRect().top - 1, ramp(t, LIST, 0.9, inOut)), mix(700, last, ramp(t, 4.9, 1.2)))
      }
      marks.forEach((mark) => mark(t))
      // The world moves aside while the card is close.
      const aside = ramp(t, 4.9, 1.3, inOut) * (1 - ramp(t, 17.6, 1.2, inOut))
      const near = { ...DESK, shift: [DESK.shift[0] + 0.29 * aside, DESK.shift[1]] }
      const shot = { ...blend(near, { ...DESK, at: [2.9, 5.1, 0], zoom: 1.08 }, ramp(t, LIST + 3.0, 0.9, inOut)), ...mood(1) }
      const gone = ramp(t, LIST, 0.5, soft)
      const [, total, value] = SAID.filter(([at]) => t >= at).at(-1) ?? [0, '', '']
      const [low, short] = [t >= WRONG + UP && t < 26.14, t >= HALF + UP && t < 38.24]
      const done = SOLVED.map((at) => at + UP)
      number(t < 0.6 ? 15 : total, { wrong: t < 0.6 || low, o: t < 0.6 ? 1 - ramp(t, 0.1, 0.5) : ramp(t, 6.7, 0.4) * (1 - gone), x: mix(1104, 1400, aside), s: jump(t, [8.44, WRONG + UP, 26.14, 31.24, ...done]) })
      next(value, { wrong: short, o: ramp(t, 6.7, 0.4) * (1 - ramp(t, 18.3, 0.3) * (1 - ramp(t, 22.8, 0.3))) * (1 - gone), x: mix(1400, 1660, aside), s: jump(t, [9.84, 32.04, HALF + UP, 38.24, ...done]) })
      look(note, { o: ramp(t, 0.9, 0.5) })
      // The total of the third step is right, so its two cubes are there before the ball may go up.
      const RAISED = SOLVED.map((at, k) => (k === 2 ? HALF + 0.3 : at + UP))
      under(shot, RAISED.map((at, k) => (t < 1 ? 1 - ramp(t, 0.1, 0.5) : ramp(t, k ? at : 6.7, 0.3) * (1 - gone))).concat(ramp(t, 44.2, 0.3) * (1 - gone)))
      const wrong = ramp(t, HALF + UP, 0.3) * (1 - ramp(t, 38.0, 0.3))
      const place = spot(shot, [placeX(3), 0, S / 2 + 0.8])
      look(off, { x: place.x - 40, y: place.y - 20, o: wrong })
      const here = [ramp(t, LIST + 1.1, 0.35) * (1 - ramp(t, LIST + 3.0, 0.2)), ramp(t, LIST + 3.3, 0.5)]
      LOOPS.forEach(({ under }, n) => under(shot, Array(5).fill(here[n])))
      say(t)
      // The ball waits in front of the first step. It only goes up when a step is solved.
      const where = (s) => {
        if (s < 2) return [placeX(4), on(4)[1] - 4 * S * ramp(s, 0.1, 0.6, soft) - 1.2 * ramp(s, 0.5, 0.3), 0]
        if (s < 5.9) return [placeX(-1), 60, 0]
        if (s < 6.7) return [placeX(-1), 0.5 + 9 * (1 - ramp(s, 6.0, 0.6, (p) => p * p)), 0]
        if (s > LIST) return [on(4)[0], on(4)[1] - 7.5 * ramp(s, LIST + 0.05, 0.5, soft), 0]
        const k = SOLVED.filter((at) => s >= at + 0.1).length
        return k ? hop(k - 2, k - 1, ramp(s, SOLVED[k - 1] + 0.1, 0.45, linear), 0.7) : on(-1)
      }
      // A 1 where a 0 should be is one cube too many. Raised too early, i does that to every step.
      const shy = (k) => ramp(t, k ? 18.8 + k * 0.15 : WRONG + UP, 0.3) * (1 - ramp(t, k ? 22.6 : 25.9, 0.3))
      take(t, {
        ...shot,
        balls: t < LIST + 0.6 ? [ball(where, t)] : [],
        blocks: FIVE.flatMap((k) => step(k, t < 2 ? { up: 1 - ramp(t, 0.1 + (4 - k) * 0.05, 0.6, soft) } : t > LIST ? { up: 1 - ramp(t, LIST + 0.05 + (4 - k) * 0.03, 0.45, soft) } : { up: ramp(t, RAISED[k], 0.35), give: press(t - SOLVED[k] - 0.55) })).concat(
          FIVE.flatMap((k) => (shy(k) > 0.01 ? [outline([placeX(k), (k ? top(k) : 0) + S / 2 + 0.5 * (1 - shy(k)), 0], 1.15, CORAL), ...(k ? ghost(k, 0.6, { base: PENCIL }) : [])] : [])),
          t < 1 ? FIVE.map((j) => outline([placeX(j), top(j) + S / 2 + 0.01 + 10 * ramp(t, 0.06 + j * 0.03, 0.8, (p) => p * p), 0], 1.15, CORAL)) : [],
          // With i still at 2, the next step would be two high again.
          ghost(3, wrong > 0.2 ? 1.15 : 0, { base: CORAL, tall: 2 }),
          ghost(5, 0.9 * ramp(t, 44.0, 0.3) * (1 - gone), { base: PENCIL }),
          ...LOOPS.map(({ tall }, n) => tall.flatMap((high, k) => ghost(k, 0.9 * here[n], { base: PENCIL, tall: high })))),
      })
      const arrow = point(t, ramp(t, 6.8, 0.4) * (1 - ramp(t, SOLVED[4] + 0.4, 0.3)))
      return { ...arrow, typed: arrow.typed + KEYS.filter(([at]) => t >= at).map(([, key]) => key).join('') }
    }
  },
}

// ---- 4. Is this a real problem? One ball for each student of a study ----
/** Which 127 of the 556. */
const few = new Uint32Array(18)
{
  let seed = 28
  // mulberry32, in the public domain
  const chance = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
  const all = Array.from({ length: 556 }, (_, i) => i)
  for (let i = 555; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] }
  for (const k of all.slice(0, 127)) few[k >> 5] |= 1 << (k & 31)
}
const field = {
  name: 'field', length: 36 * B,
  async build(stage) {
    const take = studio(stage)
    const picture = stage.querySelector('canvas')
    const number = counter(stage)
    const under = feet(stage)
    const say = captions(stage, [
      [0.3, 5.5, 'A study in seven countries gave|556 students twelve questions on loops.', 'high'],
      [5.7, 9.3, '127 of them got four or fewer right.', 'high'],
      [9.4, 14.8, 'In one question, many read *<* as *≤*.|That is one step too many.', 'high'],
      [15.1, 21.3, 'In another study, a debugger helped some students.|Others still missed their mistake.', 'high'],
    ])
    const source = captions(stage, [[4.0, 14.8, 'Lister and others, 2004', 'source'], [15.4, 21.3, 'Hassan and Zilles, 2022.|10 interviews analyzed.', 'source']])
    /** Here the step too many appears. */
    const MANY = 19 * B
    sound([5.7, 'wrong'], ...Array.from({ length: 30 }, (_, i) => [7.0 + 1.5 * ((i * 0.618) % 1), 'fallen', 0.5 + 0.5 * ((i * 0.37) % 1)]),
      ...FIVE.map((j) => [MANY + j * 0.09, 'touch']), [MANY + 0.5, 'wrong', 0.7])
    const LOW = { eye: [-19, 5.2, 17], at: [-3, 0, 0], zoom: 1.5, shift: [0.1, -0.12], lens: 0.14 }
    const HIGH = { eye: [0, 40, 3], at: [0, 0, 0.2], zoom: 1.1, shift: [0.29, -0.11], lens: 0.05 }
    // The ten of the second study are the first ten of the field, in a row at its far side.
    const TEN = { eye: [-15, 5.4, 4], at: [-11.7, 0.5, -12.35], zoom: 1.42, shift: [0, -0.06], lens: 0.08 }
    return (t) => {
      const rise = ramp(t, 1.0, 4.2, inOut)
      const ten = t >= 14.95
      const near = ten ? TEN : blend(LOW, HIGH, rise)
      const shown = t >= 5.7
      const stairs = t >= 9.4 && !ten
      picture.style.opacity = ten ? ramp(t, 14.95, 0.5) * (1 - ramp(t, 21.2, 0.4, linear)) : stairs ? ramp(t, 9.4, 0.4) * (1 - ramp(t, 14.5, 0.45, linear)) : 1 - ramp(t, 9.05, 0.35, linear)
      number(shown ? 127 : 556, { o: ramp(t, 3.8, 0.5) * (1 - ramp(t, 9.05, 0.3)), wrong: shown, s: jump(t, [5.7]), x: 110, y: 420, words: shown ? '23% of 556 students' : 'students' })
      say(t)
      source(t)
      // The same slip as in the first scene: the loop has five steps, and somebody takes a sixth.
      const shot = { ...DESK, ...mood(1), shift: [0.4, 0.045], zoom: DESK.zoom * (1 + 0.03 * ramp(t, 9.4, 5.6, linear)) }
      const here = stairs ? ramp(t, 9.5, 0.4) * (1 - ramp(t, 14.4, 0.4)) : 0
      under(shot, FIVE.map(() => here).concat(here * ramp(t, MANY, 0.3)))
      if (stairs) return take(t, {
        ...shot, balls: [ball(() => on(4), t)],
        blocks: FIVE.flatMap((k) => step(k)).concat(FIVE.flatMap((j) => {
          const grown = ramp(t, MANY + j * 0.09, 0.35)
          return grown ? [outline([placeX(5), (j + 0.5) * S + (1 - grown) * 1.2, 0], 1.15, CORAL)] : []
        })),
      })
      take(t, {
        ...near, ...mood(1), reach: 20, fog: [60, 120], shift: [near.shift[0] + (ten ? 0 : 0.07 * Math.sin(Math.PI * rise)), near.shift[1] - (ten ? 0 : 0.26 * Math.sin(Math.PI * rise))], zoom: near.zoom * (1 + 0.05 * (ten ? ramp(t, 15, 6.6, linear) : ramp(t, 5.2, 9.6, linear))),
        field: ten ? 10 : 556, marks: ten ? undefined : few, red: ten ? 0 : ramp(t, 5.6, 0.5), fall: ten ? 0 : Math.max(0, t - 6.9),
      })
    }
  },
}

// ---- 5. Who pays, and what is still a guess ----
const plan = {
  name: 'plan', length: 56 * B,
  async build(stage) {
    const take = studio(stage)
    const figure = (words, value, guess) => add(stage, `<div class="counter${guess ? ' guess' : ''}"><small>${words}</small><b>${value}</b></div>`)
    const prices = [figure('a student pays', '$0'), figure('a tutor pays, each month', '$10?', true)]
    const zeros = [figure('users', 0), figure('sales', 0), figure('learning gains', '?', true)]
    const PARTS = [
      { at: 17.4, tall: 0.24, when: 'Today', what: 'It works.' },
      { at: 19.8, tall: 2.25, when: 'Month 1', what: 'Five tutors' },
      { at: 24.0, tall: 3.75, when: 'Month 2', what: 'Does it help?' },
      { at: 28.2, tall: 5.25, when: 'Month 3', what: 'Do they pay?' },
    ].map((part, k) => ({ ...part, x: -6.45 + k * 4.3, el: add(stage, `<div class="plate"><b>${part.when}</b><span>${part.what}</span></div>`) }))
    const WIDE = 2.06
    const say = captions(stage, [
      [0.1, 4.1, 'Free for students. Running the page costs almost nothing.', 'low'],
      [4.2, 7.3, 'Tutors could assign it between lessons.', 'low'],
      [7.4, 12.6, 'A guess to test: tutors pay $10 a month|for reusable exercise sets.', 'low'],
      [12.7, 17.2, 'So far: no users, no sales.|Learning gains: not measured yet.', 'low'],
      [17.3, 19.7, 'Today: the page works.', 'low'],
      [19.8, 23.9, 'Month 1: five tutors watch their students try it.', 'low'],
      [24.0, 28.0, 'Month 2: does it help more than a debugger?', 'low'],
      [28.1, 33.5, 'Month 3: do two tutors pay and use it again?|If not, rethink it.', 'low'],
    ])
    sound([0.2, 'roll', 1.5], [4.3, 'roll', 1.2], [12.6, 'roll', 1.4], ...PARTS.slice(1).map(({ at }, k) => [at, 'note', NOTES[k], 0.35, 0.5]))
    // Six students, and their tutor. When the film says that nobody is there yet, they leave.
    const HOME = [-5.5, -4.35, -3.2, -4.95, -3.8, -2.65]
    const gone = (p) => p * p
    const roll = (x0, x1, p, z) => [mix(x0, x1, p), 0.5, z]
    const people = (s) => HOME.map((x, i) => roll(mix(x - 14, x, ramp(s, 0.1 + i * 0.06, 1.5)), x - 16, ramp(s, 12.5 + i * 0.05, 1.6, gone), i < 3 ? 0.9 : 2.0))
      .concat([roll(mix(20, 2.3, ramp(s, 4.3, 1.4)), 20, ramp(s, 12.6, 1.6, gone), 1.4)])
    return (t) => {
      const back = ramp(t, 14.4, 3.2, inOut)
      const shot = { eye: [0, 4.2, 24], at: [0, mix(1.9, 2.75, back), 0], zoom: mix(2.75, 2.16, back), shift: [0, mix(0.03, 0.02, back)], lens: 0.05, reach: 10, ...mood(1), fog: [27, 50] }
      const COMES = [0.6, 7.6]
      prices.forEach((el, i) => look(el, { x: [176, 1060][i], y: 150 + 24 * (1 - ramp(t, COMES[i], 0.6)), o: ramp(t, COMES[i], 0.4) * (1 - ramp(t, 12.4, 0.3)) }))
      zeros.forEach((el, i) => look(el, { x: 176 + i * 560, y: 250 + 24 * (1 - ramp(t, 13.2 + i * 0.6, 0.6)), o: ramp(t, 13.2 + i * 0.6, 0.4) * (1 - ramp(t, 17.0, 0.3)) }))
      PARTS.forEach(({ el, at, x, tall }, k) => { const p = spot(shot, [x - WIDE + 0.2, k ? tall - 0.16 : 1.95, k ? 1 : 0.5]); look(el, { x: p.x, y: p.y, o: ramp(t, at + 0.2, 0.5) }) })
      say(t)
      const [from, till] = [people(t - 1 / 60), people(t + 1 / 60)]
      take(t, {
        ...shot,
        balls: t < 14.3 ? from.map((p, i) => ({ from: p, to: till[i], tint: i < 6 ? WHITE : NAVY })) : [],
        blocks: PARTS.flatMap(({ at, x, tall }, k) => {
          const up = ramp(t, at, 0.6)
          if (up < 0.01) return []
          return [k ? { mid: [x, tall / 2, 0], half: [WIDE, tall / 2, 1], base: PENCIL, glow: 0.95 * up, drawn: true } : { mid: [x - 0.16, (tall / 2) * up, 0], half: [WIDE - 0.16, (tall / 2) * up, 1], base: LIME, glow: 0.1 }]
        }),
      })
    }
  },
}

// ---- 6. The stairs again, in the light ----
const end = {
  name: 'end', length: 28 * B,
  async build(stage) {
    const take = studio(stage)
    const title = add(stage, '<div class="title"><h1>StepCoach</h1><p>rushtanu14.github.io/looplens/?stepcoach</p></div>')
    const say = captions(stage, [
      [0.2, 6.2, 'New for this contest: a question at every step,|and a hint for every wrong answer.', 'low'],
      [6.3, 11.2, 'Built on LoopLens, from September,|which asked only for the final total.', 'low'],
      [11.4, 16.5, 'Find the step that tripped you up.', 'low'],
    ])
    const makers = captions(stage, [[6.5, 16.5, 'Made by one student with OpenAI Codex.|Film made with Claude.', 'aside']])
    sound(...FIVE.flatMap((k) => [[B * (k + 1), 'note', NOTES[k], 1, 1.4], [B * (k + 1), 'step', 0.6]]))
    const where = (s) => { const beat = Math.min(5, s / B) - 1; if (beat < 0) return hop(-1, 0, 1 + beat); const k = Math.min(3, Math.floor(beat)); return hop(k, k + 1, Math.min(1, beat - k)) }
    return (t) => {
      look(title, { x: 110, y: 270 + 30 * (1 - ramp(t, 0.2, 0.8)), o: ramp(t, 0.2, 0.5) })
      say(t)
      makers(t)
      take(t, { ...DESK, ...mood(1), balls: [ball(where, t)], blocks: FIVE.flatMap((k) => step(k, { give: press(t - B * (k + 1)) })) })
    }
  },
}
export const scenes = [fall, count, coach, field, plan, end]
