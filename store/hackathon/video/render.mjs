// Renders the animated parts of the demo video (scenes.html) to MP4 clips, frame by frame, with headless Chrome.
// Usage: node store/hackathon/video/render.mjs   → release/video/parts/*.mp4
import { execFileSync, spawn } from 'node:child_process'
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

const EN = process.env.VOICE_EN || 'Tara'
const HI = process.env.VOICE_HI || 'Lekha'
const RATE = process.env.VOICE_RATE || '168'

/** Every animated clip, with its voice-over. A clip is stretched to fit its narration. */
export const PARTS = [
  { file: '01-intro', scene: 'intro', lead: 0.3, say: [
    [HI, 'बोलिए, फ़ॉर्म भर जाएगा।'],
    [EN, 'This is Awaaz. Voice-first civic services, for people who cannot fill a form.'],
  ] },
  { file: '02-problem', scene: 'problem', lead: 0.4, say: [
    [EN, 'In India, the form is often the barrier, not the service.'],
    [EN, 'Nearly one in five Indians above the age of seven cannot read or write.'],
    [EN, 'About one and a half lakh public grievances are filed online every month.'],
    [EN, 'And more than five hundred million rural Indians are now online. One in five internet users already uses voice.'],
  ] },
  { file: '03-how', scene: 'how', lead: 0.4, say: [
    [EN, 'Here is how it works. You speak, in Hindi or in English.'],
    [EN, 'Awaaz understands your answer, on your own device first, and fills the form.'],
    [EN, 'It reads everything back to you. Then you check it, and you press Submit yourself.'],
  ] },
  { file: '05-section-live', scene: 'section', lead: 0.3, data: { n: '▶', t: 'Live demo', s: 'Chrome extension + Wispr Flow · असली आवाज़ में' }, say: [
    [EN, 'Now let us see it working, live, with a real voice.'],
  ] },
  { file: '12-outro', scene: 'outro', lead: 0.3, say: [
    [EN, 'Awaaz is open source. It starts with one command, docker compose up, and needs no keys.'],
    [EN, 'It works on the web, as a Chrome extension, and on Android.'],
    [EN, 'Try it today at awaaz dot help.'],
    [HI, 'आपकी आवाज़, आपका हक़।'],
  ] },
  // Older per-feature title cards, kept for a four-recording cut.
  { file: '04-section-saathi', scene: 'section', data: { n: '1', t: 'Saathi: which service?', s: 'साथी बताता है कौन सी सरकारी सेवा, कौन से कागज़' } },
  { file: '06-section-form', scene: 'section', data: { n: '2', t: 'Fill any form by voice', s: 'हर सवाल बोलकर पूछा जाता है, जवाब बोलकर भरा जाता है' } },
  { file: '08-section-grievance', scene: 'section', data: { n: '3', t: 'Complaint + tracking ID', s: 'बोलकर शिकायत, फ़ोटो और लोकेशन के साथ' } },
  { file: '10-section-anywhere', scene: 'section', data: { n: '4', t: 'Works on any website', s: 'Chrome extension · Android app' } },
  { file: 'placeholder-demo', scene: 'placeholder', data: { t: 'Your live demo recording' } },
]

const GAP_SECONDS = 0.35
const TAIL_SECONDS = 0.9
const voiceDir = path.join(root, 'release/video/voice')
mkdirSync(voiceDir, { recursive: true })

function probeDuration(file) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim())
}

/** Speaks each line with macOS `say`, joins them with short pauses and a lead-in. Returns the wav and its length. */
function narrate(part) {
  if (!part.say?.length) return null
  const pieces = part.say.map(([voice, text], i) => {
    const file = path.join(voiceDir, `${part.file}-${i}.aiff`)
    // `say` occasionally stalls on its first use of a voice: give each line a time limit and one retry.
    for (let attempt = 1; ; attempt += 1) {
      try {
        execFileSync('say', ['-v', voice, '-r', RATE, '-o', file, text], { timeout: 30_000 })
        break
      } catch (error) {
        if (attempt >= 2) throw error
      }
    }
    return file
  })
  const wav = path.join(voiceDir, `${part.file}.wav`)
  const inputs = pieces.flatMap((f) => ['-i', f])
  const chain = pieces.map((_, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,apad=pad_dur=${GAP_SECONDS}[a${i}]`).join(';')
  const join = `${pieces.map((_, i) => `[a${i}]`).join('')}concat=n=${pieces.length}:v=0:a=1,adelay=${Math.round((part.lead ?? 0.3) * 1000)}:all=1[out]`
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${chain};${join}`, '-map', '[out]', wav])
  return { wav, seconds: probeDuration(wav) }
}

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

function encoder(file, audio, seconds) {
  const audioIn = audio ? ['-i', audio] : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000']
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    ...audioIn,
    '-af', `apad,atrim=0:${seconds.toFixed(3)}`, '-t', seconds.toFixed(3),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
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
    const voice = narrate(part)
    const dur = Math.max(durations[part.scene], voice ? voice.seconds + TAIL_SECONDS : 0)
    const frames = Math.round(dur * FPS)
    const file = path.join(out, `${part.file}.mp4`)
    const { ff, done } = encoder(file, voice?.wav, frames / FPS)
    for (let f = 0; f < frames; f += 1) {
      const t = f / FPS
      await page.send('Runtime.evaluate', { expression: `window.show(${JSON.stringify(part.scene)}, ${t}, ${JSON.stringify(part.data ?? {})}, ${dur})` })
      const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })
      if (!ff.stdin.write(Buffer.from(shot.data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
    }
    ff.stdin.end()
    await done
    console.log(`rendered ${path.relative(root, file)} (${dur.toFixed(1)}s${voice ? ', with voice' : ''})`)
  }
  page.close()
} finally {
  chrome.kill()
  await sleep(300)
  rmSync(profile, { recursive: true, force: true })
}
