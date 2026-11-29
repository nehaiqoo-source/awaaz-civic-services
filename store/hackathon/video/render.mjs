// Renders the animated parts of the demo video (scenes.html) to MP4 clips, frame by frame, with headless Chrome.
// Usage: node store/hackathon/video/render.mjs   → release/video/parts/*.mp4
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dirname
const root = path.resolve(here, '../../..')
const out = path.join(root, 'release/video/parts')
mkdirSync(out, { recursive: true })
const FPS = 30
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9333

/** Every animated clip. "section" cards come before each of your screen recordings. */
export const PARTS = [
  { file: '01-intro', scene: 'intro' },
  { file: '02-problem', scene: 'problem' },
  { file: '03-how', scene: 'how' },
  { file: '04-section-saathi', scene: 'section', data: { n: '1', t: 'Saathi: which service?', s: 'साथी बताता है कौन सी सरकारी सेवा, कौन से कागज़' } },
  { file: '06-section-form', scene: 'section', data: { n: '2', t: 'Fill any form by voice', s: 'हर सवाल बोलकर पूछा जाता है, जवाब बोलकर भरा जाता है' } },
  { file: '08-section-grievance', scene: 'section', data: { n: '3', t: 'Complaint + tracking ID', s: 'बोलकर शिकायत, फ़ोटो और लोकेशन के साथ' } },
  { file: '10-section-anywhere', scene: 'section', data: { n: '4', t: 'Works on any website', s: 'Chrome extension · Android app' } },
  { file: '12-outro', scene: 'outro' },
  // Preview stand-ins for your recordings (only used when a recording is missing).
  { file: 'placeholder-saathi', scene: 'placeholder', data: { t: 'Saathi chat' } },
  { file: 'placeholder-form', scene: 'placeholder', data: { t: 'Demo form filled by voice' } },
  { file: 'placeholder-grievance', scene: 'placeholder', data: { t: 'Complaint by voice' } },
  { file: 'placeholder-anywhere', scene: 'placeholder', data: { t: 'Extension on X / Android app' } },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function connect() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {
      /* not up yet */
    }
    await sleep(200)
  }
  throw new Error('Chrome did not start')
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl)
  let id = 0
  const waiting = new Map()
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id)
      waiting.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    }
  }
  const ready = new Promise((resolve) => (ws.onopen = resolve))
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      id += 1
      waiting.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  return { ready, send, close: () => ws.close() }
}

function encoder(file) {
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
    '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '160k', file,
  ], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((resolve, reject) => ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`)))))
  return { ff, done }
}

const profile = mkdtempSync(path.join(tmpdir(), 'awaaz-render-'))
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1920,1080', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
  '--no-first-run', '--no-default-browser-check', '--mute-audio',
  pathToFileURL(path.join(here, 'scenes.html')).href,
], { stdio: 'ignore' })

try {
  const page = cdp(await connect())
  await page.ready
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
  await page.send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => Promise.all([...document.images].map(i => i.decode())))', awaitPromise: true })
  const durations = (await page.send('Runtime.evaluate', { expression: 'window.SCENE_DURATIONS', returnByValue: true })).result.value

  const only = process.argv.slice(2)
  for (const part of PARTS) {
    if (only.length && !only.includes(part.file)) continue
    const dur = durations[part.scene]
    const frames = Math.round(dur * FPS)
    const file = path.join(out, `${part.file}.mp4`)
    const { ff, done } = encoder(file)
    for (let f = 0; f < frames; f += 1) {
      const t = f / FPS
      await page.send('Runtime.evaluate', { expression: `window.show(${JSON.stringify(part.scene)}, ${t}, ${JSON.stringify(part.data ?? {})})` })
      const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })
      if (!ff.stdin.write(Buffer.from(shot.data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
    }
    ff.stdin.end()
    await done
    console.log(`rendered ${path.relative(root, file)} (${dur}s)`)
  }
  page.close()
} finally {
  chrome.kill()
  await sleep(300)
  rmSync(profile, { recursive: true, force: true })
}
