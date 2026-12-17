// Imported in Chromium through the Vite dev server by memorial.mjs.
import { WebGLRenderer } from 'three'
import { IslandPerformance, danceSeconds } from '../src/memorial/dance.ts'
import { playBeat, step } from '../src/memorial/score.ts'

export async function prepare(fullHD = false) {
  const stage = new IslandPerformance()
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.setSize(fullHD ? 1920 : 1280, fullHD ? 1080 : 720, false)
  const rate = 48000
  const ctx = new OfflineAudioContext(1, rate * danceSeconds, rate)
  const bus = ctx.createGain()
  bus.gain.setValueAtTime(1.4, 0)
  bus.gain.setValueAtTime(1.4, danceSeconds - 1.25)
  bus.gain.exponentialRampToValueAtTime(0.001, danceSeconds)
  bus.connect(ctx.destination)
  for (let beat = 0; step * beat < danceSeconds - 0.77; beat++) {
    playBeat(ctx, bus, beat, step * beat)
  }
  const score = await ctx.startRendering()
  // Render at the requested time so the export is independent of the device's frame rate.
  window.danceFrame = (time) => {
    stage.render(renderer, 16 / 9, time)
    return renderer.domElement.toDataURL('image/jpeg', 0.98).split(',')[1]
  }
  return { duration: danceSeconds, audio: new Uint8Array(score.getChannelData(0).buffer).toBase64() }
}
