// Tightens the raw live-demo recording so the whole video fits in 3:00.
// Keeps START..END of release/video/recordings/demo-raw.mp4 and plays every long pause at 4x (muted),
// so nothing is cut out: the viewer still sees each step, just without the waiting.
// Usage: node store/hackathon/video/edit-demo.mjs   → release/video/recordings/demo.mp4
import { execFileSync, spawnSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../../..')
const input = path.join(root, 'release/video/recordings/demo-raw.mp4')
const output = path.join(root, 'release/video/recordings/demo.mp4')

// 65.5 s: the Awaaz panel is open (before it, Chrome's address autofill list shows personal names).
// 217.4 s: the filled form's data is shown (after it, the screen recorder's own controls appear).
const START = Number(process.env.START ?? 65.5)
const END = Number(process.env.END ?? 217.4)
const SPEED = 4
const MIN_PAUSE = 1.2 // seconds of silence before a pause is sped up
const KEEP = 0.25 // seconds kept at normal speed at each edge of a pause

const log = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(START), '-to', String(END), '-i', input,
  '-af', `silencedetect=n=-35dB:d=${MIN_PAUSE}`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr
// Output timestamps start at 0 after -ss on the input, so shift back to source time.
const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => START + Number(m[1]))
const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => START + Number(m[1]))
const pauses = starts.map((s, i) => [s + KEEP, (ends[i] ?? END) - KEEP]).filter(([a, b]) => b - a > 0.3)

// Alternate normal and fast segments.
const segments = []
let t = START
for (const [a, b] of pauses) {
  if (a > t) segments.push({ from: t, to: a, fast: false })
  segments.push({ from: Math.max(a, t), to: Math.min(b, END), fast: true })
  t = Math.min(b, END)
}
if (t < END) segments.push({ from: t, to: END, fast: false })

const filters = segments.map((s, i) => {
  const v = `[0:v]trim=${s.from.toFixed(3)}:${s.to.toFixed(3)},setpts=(PTS-STARTPTS)${s.fast ? `/${SPEED}` : ''}[v${i}]`
  const a = s.fast
    ? `[0:a]atrim=${s.from.toFixed(3)}:${s.to.toFixed(3)},asetpts=PTS-STARTPTS,atempo=2,atempo=2,volume=0[a${i}]`
    : `[0:a]atrim=${s.from.toFixed(3)}:${s.to.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`
  return `${v};${a}`
})
const joined = segments.map((_, i) => `[v${i}][a${i}]`).join('')
// Hold the last frame (the filled form's data) for 2 s.
const graph = `${filters.join(';')};${joined}concat=n=${segments.length}:v=1:a=1[cv][ca];[cv]tpad=stop_mode=clone:stop_duration=2[vout];[ca]apad=pad_dur=2[aout]`

execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-filter_complex', graph, '-map', '[vout]', '-map', '[aout]',
  '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', output], { stdio: 'inherit' })

const fast = segments.filter((s) => s.fast).reduce((n, s) => n + s.to - s.from, 0)
console.log(`kept ${(END - START).toFixed(1)}s of recording, ${pauses.length} pauses (${fast.toFixed(1)}s) played at ${SPEED}x`)
console.log(`wrote ${path.relative(root, output)}`)
