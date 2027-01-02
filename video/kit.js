// The few tools every scene uses. A scene is a function of time, so any frame can be drawn on its own.
export const out = (p) => 1 - (1 - p) ** 4
export const inOut = (p) => (p < 0.5 ? 8 * p ** 4 : 1 - (2 - 2 * p) ** 4 / 2)
export const soft = (p) => p * p * (3 - 2 * p)
export const linear = (p) => p
/** 0 before `from`, 1 after `from + length`, eased in between. */
export const ramp = (t, from, length, ease = out) => ease(Math.min(1, Math.max(0, (t - from) / length)))
export const mix = (a, b, p) => a + (b - a) * p
/** Between two sets of numbers, for example two cameras. */
export const blend = (a, b, p) => Object.fromEntries(Object.keys(b).map((k) => [k, Array.isArray(b[k]) ? b[k].map((v, i) => mix(a[k][i], v, p)) : mix(a[k], b[k], p)]))

/** Moves through a list of [second, values, ease], easing between each pair. Values are numbers or lists of numbers. */
export function path(t, stops) {
  const next = stops.findIndex(([at]) => at > t)
  if (next === 0) return stops[0][1]
  if (next === -1) return stops.at(-1)[1]
  const [[from, a], [to, b, ease = inOut]] = [stops[next - 1], stops[next]]
  const p = ease((t - from) / (to - from))
  const blend = (x, y) => (Array.isArray(x) ? x.map((v, i) => mix(v, y[i], p)) : mix(x, y, p))
  return Object.fromEntries(Object.keys(a).map((k) => [k, blend(a[k], b[k])]))
}

export function add(parent, text) {
  const holder = document.createElement('template')
  holder.innerHTML = text
  return parent.appendChild(holder.content.firstElementChild)
}

export function look(el, { x = 0, y = 0, o = 1 }) {
  el.style.transform = `translate(${x}px, ${y}px)`
  el.style.opacity = o
  el.style.visibility = o > 0.001 ? '' : 'hidden'
}

/** The film's own words, for the subtitles. */
window.lines = []
/** Moments that make a sound: [second, name, how loud or how high]. */
window.sounds = []
export const sound = (...all) => window.sounds.push(...all)

/**
 * Words that arrive one after another, stay to be read, and leave together. `place` is a class in film.css. A part between
 * two stars stands out.
 */
export function captions(stage, lines) {
  const shown = lines.map(([from, to, text, place]) => {
    window.lines.push([from, to, text.replaceAll('*', '').replaceAll('|', ' ')])
    let strong = false
    const words = text.split('|').map((row) => row.split(' ').map((w) => {
      if (w.startsWith('*')) strong = true
      // What ends the sentence does not belong to the part that stands out.
      const [, word, end] = w.match(/^(.*\*)([.,:]+)$/) ?? [, w, '']
      const el = `<span${strong ? ' class="strong"' : ''}>${word.replaceAll('*', '').replaceAll('<', '&lt;')}</span>${end && `<span>${end}</span>`}`
      if (word.endsWith('*')) strong = false
      return el
    }).join(' ')).join('<br>')
    const el = add(stage, `<p class="caption ${place}">${words}</p>`)
    return { from, to, el, words: [...el.querySelectorAll('span')] }
  })
  return (t) => {
    for (const { from, to, el, words } of shown) {
      const here = t >= from && t < to
      el.style.visibility = here ? 'visible' : 'hidden'
      if (!here) continue
      el.style.opacity = 1 - ramp(t, to - 0.25, 0.25, linear)
      words.forEach((word, i) => look(word, { y: 18 * (1 - ramp(t, from + i * 0.035, 0.55)), o: ramp(t, from + i * 0.035, 0.4) }))
    }
  }
}

/** A box that follows something, for example a mark under a word of the page: give it a place and a size. */
export const put = (el, { x, y, w, h }, o = 1) => { look(el, { x, y, o }); el.style.width = w + 'px'; el.style.height = h + 'px' }

/** The real app. Its page has the color of the stage, so it stands in the film without a frame. */
export async function openApp(stage, address, { width = 1000, height = 720 } = {}) {
  const el = add(stage, `<div class="app" style="width:${width}px;height:${height}px"><iframe src="${address}" width="${width}" height="${height}"></iframe></div>`)
  const frame = el.querySelector('iframe')
  await new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }))
  const doc = frame.contentDocument
  for (let i = 0; i < 200 && !doc.querySelector('main'); i++) await new Promise((r) => setTimeout(r, 20))
  await doc.fonts.ready
  // The film has its own clock. The only motion of the app is a button that gives way for 0.13 seconds.
  doc.head.append(Object.assign(doc.createElement('style'), { textContent: '*{transition:none!important;caret-color:transparent!important}html{overflow:hidden}html,body{background:transparent!important}' }))
  const find = (selector, words) => [...doc.querySelectorAll(selector)].find((e) => !words || words.test(e.textContent)) ?? null
  /** Shows only the part of the page between two heights. */
  const cut = (y0, y1) => { el.style.clipPath = `inset(${y0}px 0 ${Math.max(0, height - y1)}px 0)` }
  /** Shows the page from a field downwards. The ring around the field stands higher than the words beside it. */
  const cutUnder = (r, y1) => {
    const [l, t, e, under] = [r.left - 8, r.top - 7, r.right + 8, r.top - 1]
    el.style.clipPath = `polygon(0 ${under}px, ${l}px ${under}px, ${l}px ${t}px, ${e}px ${t}px, ${e}px ${under}px, 100% ${under}px, 100% ${y1}px, 0 ${y1}px)`
  }
  /** Shows only one part of the page, with round corners. `open` lets in the rest. */
  const crop = (selector, open = 0) => {
    const r = find(selector).getBoundingClientRect()
    const wide = 360 // the code does not fill its box
    el.style.clipPath = `inset(${[r.top, width - r.left - wide, height - r.bottom, r.left].map((v) => v * (1 - open) + 'px').join(' ')} round 12px)`
  }
  /** Puts a point of the app at a point of the stage, this many times as large. */
  const view = ({ x, y, s, at = [960, 540], o = 1 }) => {
    el.style.transform = `translate(${at[0] - x * s}px, ${at[1] - y * s}px) scale(${s})`
    el.style.opacity = o
    el.style.visibility = o > 0.001 ? '' : 'hidden'
  }
  /** Where something in the app is on the stage. */
  const where = (e, dx = 0.5, dy = 0.5) => {
    if (!e) return null
    const a = frame.getBoundingClientRect()
    const b = e.getBoundingClientRect()
    const s = a.width / width
    return { x: a.left + (b.left + b.width * dx) * s, y: a.top + (b.top + b.height * dy) * s, w: b.width * s, h: b.height * s }
  }
  /** Where some of the words in an element are on the stage. */
  const words = (e, text) => {
    const walk = doc.createTreeWalker(e, 4)
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const i = n.data.indexOf(text)
      if (i < 0) continue
      const range = doc.createRange()
      range.setStart(n, i)
      range.setEnd(n, i + text.length)
      const a = frame.getBoundingClientRect(), b = range.getBoundingClientRect(), s = a.width / width
      return { x: a.left + b.left * s, y: a.top + b.top * s, w: b.width * s, h: b.height * s }
    }
    return null
  }
  return { find, view, cut, cutUnder, crop, where, words }
}

/**
 * A mouse that travels between targets, presses them and types. Each move: { at, over, to: () => place, click, type }.
 * The recorder makes the real mouse and the real keyboard follow.
 */
export function mouse(stage, start, moves, key = 0.12) {
  const el = add(stage, `<svg class="arrow" viewBox="0 0 24 24" width="46" height="46"><path d="M4 2 L4 20 L8.8 15.6 L11.9 22.4 L15 21 L11.9 14.4 L18.4 14.2 Z" fill="#092131" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`)
  const found = new Map()
  for (const { at, over = 0.6, click, type } of moves) {
    if (click) window.sounds.push([at + over + 0.08, 'click'])
    ;[...(type ?? '')].forEach((_, i) => window.sounds.push([at + over + 0.34 + i * key, 'key']))
  }
  return (t, o = 1) => {
    let at = start
    let down = false
    let typed = ''
    for (const move of moves) {
      const { over = 0.6 } = move
      if (t < move.at) break
      // The target can still be moving with the camera, so keep looking until the press.
      const target = (t < move.at + over + 0.05 ? move.to() : null) ?? found.get(move) ?? at
      found.set(move, target)
      const p = ramp(t, move.at, over, inOut)
      at = { x: mix(at.x, target.x, p), y: mix(at.y, target.y, p) - Math.sin(p * Math.PI) * 14 }
      const pressed = move.at + over + 0.08
      if (move.click && t >= pressed && t < pressed + 0.12) down = true
      if (move.type) typed += move.type.slice(0, Math.max(0, Math.floor((t - pressed - 0.26) / key + 1)))
    }
    el.style.transform = `translate(${at.x - 8}px, ${at.y - 4}px) scale(${down ? 0.86 : 1})`
    el.style.opacity = o
    return { ...at, down, typed }
  }
}
