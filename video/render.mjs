// Films StepCoach one picture at a time, so the film is the same however busy this computer is. See README.md.
//   node video/render.mjs               films everything and makes the film, its sound and its subtitles
//   node video/render.mjs coach end     films only these scenes again and keeps the last version of the others
//   node video/render.mjs join          only makes the sound again and joins the scenes
//   node video/render.mjs look coach    makes a sheet of stills from one scene, to check it at a glance
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { chromium } from '@playwright/test'

const FPS = 30
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg'
const here = import.meta.dirname
const repo = join(here, '..')
const clips = join(here, 'clips')
await mkdir(clips, { recursive: true })
const looking = process.argv[2] === 'look'
const joining = process.argv[2] === 'join'
const only = process.argv.slice(looking || joining ? 3 : 2)
/** How many rays of light each point of a picture gets. More rays, less grain, more time. */
const RAYS = Number(process.env.RAYS ?? (looking ? 24 : 128))
if (!existsSync(join(repo, 'dist/index.html'))) throw new Error('Run "npm run build" first. The film shows the built app.')

// ---- A small server for the film's page, the built app and the typefaces ----
const roots = { '/app/': join(repo, 'dist'), '/fonts/': join(repo, 'node_modules/@fontsource'), '/': here }
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }
const sound = []
const server = createServer(async (q, a) => {
  if (q.method === 'PUT') { for await (const piece of q) sound.push(piece); return a.writeHead(204).end() }
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  const root = Object.keys(roots).find((r) => path.startsWith(r))
  const file = join(roots[root], normalize('/' + (path.slice(root.length) || 'index.html')))
  try { const body = await readFile(file); a.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body) } catch { a.writeHead(404).end() }
})
await once(server.listen(0, '127.0.0.1'), 'listening')
const url = `http://127.0.0.1:${server.address().port}/film.html`
const browser = await chromium.launch({ channel: 'chrome', args: ['--hide-scrollbars', '--force-color-profile=srgb'] })

const ffmpeg = (args, input) => {
  const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'] })
  p.done = once(p, 'exit').then(([code]) => { if (code) throw new Error(`ffmpeg ended with ${code}`) })
  return p
}
const BT709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1']

/** Opens the film's page, for one scene or for the sound. A fault in it ends the work at once. */
async function open(name, context = browser) {
  const page = await context.newPage()
  const broken = new Promise((_, stop) => page.on('pageerror', (e) => stop(new Error(`${name}: ${e.message}`))))
  await page.addInitScript(`window.RAYS = ${RAYS}`)
  await page.goto(`${url}#${name}`)
  await Promise.race([page.waitForFunction('window.ready', undefined, { polling: 50, timeout: 40_000 }), broken])
  return page
}

/** Width and height, from the header of a JPEG. */
const size = (jpeg) => { let i = 2; while (jpeg[i + 1] !== 0xc0 && jpeg[i + 1] !== 0xc2) i += 2 + jpeg.readUInt16BE(i + 2); return `${jpeg.readUInt16BE(i + 7)} × ${jpeg.readUInt16BE(i + 5)}` }

const list = await open('')
const all = await list.evaluate('scenes')
await list.close()
const chosen = joining ? [] : all.filter((s) => !only.length || only.includes(s.name))
if (only.length && chosen.length !== only.length) throw new Error(`There are: ${all.map((s) => s.name).join(', ')}`)

async function film({ name, length }) {
  const began = performance.now()
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'light', locale: 'en-US' })
  const page = await open(name, context)
  const devtools = await context.newCDPSession(page)
  // Chrome gives some pages a window with a toolbar, and the picture then loses 87 rows. Setting the size once more gives them back.
  await devtools.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
  const shoot = async () => {
    const picture = Buffer.from((await devtools.send('Page.captureScreenshot', { format: 'jpeg', quality: looking ? 85 : 97, optimizeForSpeed: true })).data, 'base64')
    if (size(picture) !== '1920 × 1080') throw new Error(`${name}: a picture is ${size(picture)}, not 1920 × 1080`)
    return picture
  }
  const encoder = looking ? null : ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=1920:1080:flags=lanczos:in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '9', ...BT709, join(clips, `${name}.mp4`)], true)
  const count = Math.round(length * FPS)
  const every = Number(process.env.EVERY ?? 1.5)
  const stills = []
  let was = { x: -1, y: -1, down: false, typed: '' }
  for (let n = 0; n < count; n++) {
    const t = n / FPS
    const seen = !looking || Math.floor(t / every + 1e-6) !== Math.floor((n - 1) / FPS / every + 1e-6) || n === count - 1
    const now = await page.evaluate(`draw(${t}, ${seen})`)
    if (now) {
      // The real mouse and the real keyboard follow the arrow of the film.
      const acts = now.down !== was.down || now.typed !== was.typed
      if (now.x !== was.x || now.y !== was.y) await page.mouse.move(now.x, now.y)
      if (now.down && !was.down) await page.mouse.down()
      if (!now.down && was.down) await page.mouse.up()
      for (const key of now.typed.slice(was.typed.length)) await (key === '~' ? page.waitForTimeout(1200) : key === '\t' ? page.keyboard.press('Tab') : key === '\b' ? page.keyboard.press('Backspace') : page.keyboard.type(key))
      was = now
      if (acts) await page.evaluate(`draw(${t}, ${seen})`) // the camera looks at what the press opened
    }
    if (!seen) continue
    const picture = await shoot()
    if (looking) stills.push({ t, picture })
    else if (!encoder.stdin.write(picture)) await once(encoder.stdin, 'drain')
  }
  await writeFile(join(clips, `${name}.json`), await page.evaluate('JSON.stringify({ lines, sounds })'))
  await context.close()
  if (encoder) { encoder.stdin.end(); await encoder.done }
  console.log(`${name}: ${length.toFixed(1)} s, filmed in ${((performance.now() - began) / 1000).toFixed(0)} s`)
  if (looking) await sheet(name, stills)
}

/** Stills side by side. */
async function sheet(name, stills) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 400 } })
  await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:#333;font:600 15px sans-serif;color:#fff}img{width:100%;display:block}figure{margin:0;position:relative}b{position:absolute;left:6px;top:4px;background:#000a;padding:1px 6px}</style>${stills.map(({ t, picture }) => `<figure><img src="data:image/jpeg;base64,${picture.toString('base64')}"><b>${t.toFixed(1)}</b></figure>`).join('')}`)
  const file = join(clips, `sheet-${name}.jpg`)
  await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 82 })
  await page.close()
  console.log(file)
}

// Two scenes at a time: while one waits for the graphics chip, the other is saved.
const waiting = [...chosen]
await Promise.all([1, 2].map(async () => { while (waiting.length) await film(waiting.shift()) }))

if (!looking && all.every((s) => existsSync(join(clips, `${s.name}.mp4`)))) {
  const starts = {}
  const said = []
  const sounds = []
  let from = 0
  for (const { name, length } of all) {
    starts[name] = from
    const words = JSON.parse(await readFile(join(clips, `${name}.json`), 'utf8'))
    said.push(...words.lines.map(([a, b, text]) => [from + a, from + b, text]))
    sounds.push(...words.sounds.map(([at, ...rest]) => [from + at, ...rest]))
    from += length
  }
  for (const [a, b, text] of said) {
    const needs = 1.2 + 0.3 * text.split(' ').length
    if (b - a < needs - 0.05) console.log(`Too short to read at ease, ${(b - a).toFixed(1)} s and not ${needs.toFixed(1)} s: ${text}`)
  }
  const page = await open('score')
  await page.evaluate(([length, starts, sounds]) => window.score(length, starts, sounds), [from, starts, sounds])
  const wav = join(clips, 'sound.wav')
  await writeFile(wav, Buffer.concat(sound))
  await writeFile(join(clips, 'list.txt'), all.map((s) => `file '${s.name}.mp4'`).join('\n'))
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', join(clips, 'list.txt'), '-i', wav, '-map', '0:v', '-map', '1:a', '-af', 'volume=3dB,alimiter=limit=0.89:level=false',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF ?? '19', '-pix_fmt', 'yuv420p', '-g', '120', ...BT709,
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', join(repo, 'public/stepcoach.mp4')]).done
  // The subtitles say at every moment what stands in the picture: the caption, and its source under it.
  const turns = [...new Set(said.flatMap(([a, b]) => [a, b].map((t) => Math.round(t * 1000))))].sort((a, b) => a - b)
  const cues = []
  turns.slice(0, -1).forEach((a, i) => {
    const text = said.filter((s) => Math.round(s[0] * 1000) <= a && a < Math.round(s[1] * 1000)).map((s) => s[2]).sort((x, y) => y.length - x.length).join('\n')
    const last = cues.at(-1)
    // Words that come or go within a second of the others count as one with them.
    if (text && last?.[1] === a && a - last[0] < 1000 && (text.startsWith(last[2]) || last[2].startsWith(text))) cues.pop(), a = last[0]
    if (text) cues.push([a, turns[i + 1], text])
  })
  // Between two captions their source stands alone for a moment. Nobody can read that.
  const readable = cues.filter(([a, b]) => b - a > 500)
  const stamp = (t) => new Date(t).toISOString().slice(11, 23).replace('.', ',')
  await writeFile(join(repo, 'docs/media/stepcoach.srt'), readable.map(([a, b, text], i) => `${i + 1}\n${stamp(a)} --> ${stamp(b)}\n${text}\n`).join('\n'))
  console.log(`public/stepcoach.mp4: ${from.toFixed(1)} s`)
}
await browser.close()
server.close()
