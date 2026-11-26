import { TimingData } from "../sm/TimingData"

export interface BuzzerNote {
  beat: number
  frequency: number
  /** Length of the note in beats */
  duration: number
}

const SAMPLE_RATE = 44100
const NOTE_GAIN = 0.22
const ATTACK = 0.004
const RELEASE = 0.012

/**
 * Parses a `#BUZZER:` value of the form `beat=frequency:duration,...`
 * where duration is measured in beats.
 */
export function parseBuzzer(data: string): BuzzerNote[] {
  return Array.from(data.matchAll(/(-?[\d.]+)=([\d.]+):([\d.]+)/g)).map(
    match => ({
      beat: parseFloat(match[1]),
      frequency: parseFloat(match[2]),
      duration: parseFloat(match[3]),
    })
  )
}

/**
 * Renders a BUZZER track into an AudioBuffer timed against the chart's
 * beat→seconds mapping. Notes are square waves (buzzer-style).
 */
export async function renderBuzzerAudio(
  notes: BuzzerNote[],
  timingData: TimingData
): Promise<AudioBuffer> {
  if (notes.length == 0) {
    return new AudioBuffer({
      length: 1,
      numberOfChannels: 1,
      sampleRate: SAMPLE_RATE,
    })
  }

  let endSecond = 0
  for (const note of notes) {
    const noteEnd = timingData.getSecondsFromBeat(note.beat + note.duration)
    if (noteEnd > endSecond) endSecond = noteEnd
  }
  // Pad so the last release completes and the song has a tiny tail
  endSecond = Math.max(endSecond + 0.05, 0.05)

  const length = Math.ceil(endSecond * SAMPLE_RATE)
  const offlineCtx = new OfflineAudioContext(1, length, SAMPLE_RATE)

  for (const note of notes) {
    const start = timingData.getSecondsFromBeat(note.beat)
    const end = timingData.getSecondsFromBeat(note.beat + note.duration)
    if (!isFinite(start) || !isFinite(end) || end <= 0) continue
    if (note.frequency <= 0) continue

    const clippedStart = Math.max(0, start)
    const clippedEnd = Math.max(clippedStart, end)
    const noteLen = clippedEnd - clippedStart
    if (noteLen <= 0) continue

    const osc = offlineCtx.createOscillator()
    osc.type = "square"
    osc.frequency.value = note.frequency

    const gain = offlineCtx.createGain()
    const attack = Math.min(ATTACK, noteLen / 3)
    const release = Math.min(RELEASE, noteLen / 3)
    gain.gain.setValueAtTime(0, clippedStart)
    gain.gain.linearRampToValueAtTime(NOTE_GAIN, clippedStart + attack)
    gain.gain.setValueAtTime(
      NOTE_GAIN,
      Math.max(clippedStart + attack, clippedEnd - release)
    )
    gain.gain.linearRampToValueAtTime(0, clippedEnd)

    osc.connect(gain)
    gain.connect(offlineCtx.destination)
    osc.start(clippedStart)
    osc.stop(clippedEnd)
  }

  return offlineCtx.startRendering()
}
