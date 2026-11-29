// Joins the animated parts with your four screen recordings into one YouTube-ready video.
//
// 1. node store/hackathon/video/render.mjs          (once: renders the animated parts)
// 2. Put your live recording in release/video/recordings/demo.mov (.mov, .mp4 or .m4v all work)
// 3. node store/hackathon/video/stitch.mjs            → release/video/awaaz-demo.mp4
//
// A missing recording is replaced by a grey "goes here" card, so you can preview the flow before recording.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../../..')
const video = path.join(root, 'release/video')
const parts = path.join(video, 'parts')
const recordings = path.join(video, 'recordings')
const work = path.join(video, 'work')
mkdirSync(recordings, { recursive: true })
mkdirSync(work, { recursive: true })

const LIMIT_SECONDS = 180
const FPS = 30

function findRecording(name) {
  for (const ext of ['.mov', '.mp4', '.m4v', '.MOV', '.MP4']) {
    const file = path.join(recordings, name + ext)
    if (existsSync(file)) return file
  }
  return null
}

function duration(file) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim())
}

function hasAudio(file) {
  return execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', file]).toString().trim() !== ''
}

/** Brings a recording to 1920x1080, 30 fps, stereo 48 kHz, with a short fade in and out. */
function normalize(input, output) {
  const d = duration(input)
  const fadeOut = Math.max(0, d - 0.35).toFixed(2)
  const vf = [
    'scale=1920:1080:force_original_aspect_ratio=decrease',
    'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xfaf6ee',
    `fps=${FPS}`, 'format=yuv420p',
    'fade=t=in:st=0:d=0.35', `fade=t=out:st=${fadeOut}:d=0.35`,
  ].join(',')
  const audioIn = hasAudio(input) ? [] : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000']
  const audioMap = hasAudio(input) ? ['-map', '0:v:0', '-map', '0:a:0'] : ['-map', '0:v:0', '-map', '1:a:0', '-shortest']
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', input, ...audioIn, ...audioMap,
    '-vf', vf, '-af', `aresample=48000,aformat=channel_layouts=stereo,afade=t=in:st=0:d=0.2,afade=t=out:st=${fadeOut}:d=0.35`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', output,
  ], { stdio: 'inherit' })
}

// Default cut: animated intro, then your one live recording (extension + Wispr Flow), then the outro.
// Set CUT=four to use four separate recordings (1-saathi, 2-form, 3-grievance, 4-anywhere) instead.
const SINGLE = [
  { part: '01-intro' },
  { part: '02-problem' },
  { part: '03-how' },
  { part: '05-section-live' },
  { recording: 'demo', placeholder: 'placeholder-demo' },
  { part: '12-outro' },
]
const FOUR = [
  { part: '01-intro' },
  { part: '02-problem' },
  { part: '03-how' },
  { part: '04-section-saathi' },
  { recording: '1-saathi', placeholder: 'placeholder-demo' },
  { part: '06-section-form' },
  { recording: '2-form', placeholder: 'placeholder-demo' },
  { part: '08-section-grievance' },
  { recording: '3-grievance', placeholder: 'placeholder-demo' },
  { part: '10-section-anywhere' },
  { recording: '4-anywhere', placeholder: 'placeholder-demo' },
  { part: '12-outro' },
]
const SEQUENCE = process.env.CUT === 'four' ? FOUR : SINGLE

const files = []
const missing = []
for (const item of SEQUENCE) {
  if (item.part) {
    const file = path.join(parts, `${item.part}.mp4`)
    if (!existsSync(file)) throw new Error(`Missing ${file}. Run render.mjs first.`)
    files.push(file)
    continue
  }
  const source = findRecording(item.recording)
  if (!source) {
    missing.push(item.recording)
    files.push(path.join(parts, `${item.placeholder}.mp4`))
    continue
  }
  const normalized = path.join(work, `${item.recording}.mp4`)
  console.log(`preparing ${path.basename(source)} (${duration(source).toFixed(1)}s)`)
  normalize(source, normalized)
  files.push(normalized)
}

const list = path.join(work, 'list.txt')
writeFileSync(list, files.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n') + '\n')
const output = path.join(video, missing.length ? 'awaaz-demo-preview.mp4' : 'awaaz-demo.mp4')
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', output,
], { stdio: 'inherit' })

const total = duration(output)
console.log(`\nwrote ${path.relative(root, output)}: ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')}`)
if (missing.length) console.log(`Recordings still missing (grey cards used): ${missing.join(', ')}`)
if (total > LIMIT_SECONDS) {
  console.log(`TOO LONG by ${(total - LIMIT_SECONDS).toFixed(1)}s. The limit is 3:00: trim your recordings and run this again.`)
  process.exitCode = 1
} else {
  console.log(`Time left under 3:00: ${(LIMIT_SECONDS - total).toFixed(0)}s`)
}
