// A short original score. The same beat index drives live audio and the
// movement of the dancers. Do not queue the entire performance on entry.
export const step = 0.3
export function playBeat(ctx: BaseAudioContext, bus: AudioNode, index: number, when = ctx.currentTime) {
  function tone(
    from: number,
    to: number,
    length: number,
    volume: number,
    attack: number,
    delay = 0,
    vibrato = false,
  ) {
    const start = when + delay
    const source = ctx.createOscillator(),
      gain = ctx.createGain()
    source.frequency.setValueAtTime(from, start)
    source.frequency.exponentialRampToValueAtTime(to, start + Math.min(0.12, length * 0.42))
    if (vibrato) {
      const wave = ctx.createOscillator(),
        depth = ctx.createGain()
      wave.frequency.value = 4.85
      depth.gain.setValueAtTime(0, start)
      depth.gain.linearRampToValueAtTime(19, start + length * 0.65)
      wave.connect(depth).connect(source.detune)
      wave.start(start)
      wave.stop(start + length)
    }
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + attack)
    gain.gain.linearRampToValueAtTime(
      volume * 0.6,
      start + Math.max(attack, length * (vibrato ? 0.61 : 0.17)),
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    source.connect(gain).connect(bus)
    source.start(start)
    source.stop(start + length + 0.01)
  }
  const pulse = index % 6,
    bar = Math.floor(index / 6)
  const notes = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.26, 784]
  if (pulse === 0) {
    tone(125, 65, 0.59, 0.16, 0.007)
    tone(228, 119, 0.22, 0.045, 0.004)
    const low = notes[[0, 2, 3, 0, 1, 2, 3, 1, 2, 3, 0][bar] ?? 0] / 2
    tone(low, low, 2.19, 0.057, 0.068)
    tone(low * 1.503, low * 1.5, 1.83, 0.027, 0.057)
    if (bar % 3 === 0 || bar === 10)
      for (const ratio of [1, 1.497, 2.26, 2.98]) tone(437 * ratio, 430 * ratio, 2.76, 0.032 / ratio, 0.015)
  }
  if (pulse === 3 || pulse === 5) {
    tone(291, 201, 0.22, 0.081, 0.004)
    tone(641, 592, 0.157, 0.021, 0.002)
    if (pulse === 5 && bar % 2) tone(300, 228, 0.13, 0.05, 0.002, 0.129)
  }
  if (index > 62) return
  if (pulse === 0 || pulse === 2 || pulse === 4) {
    const phrase = [
      0, 2, 3, 4, 3, 2, 3, 5, 6, 5, 4, 3, 0, 2, 4, 5, 6, 7, 6, 5, 3, 4, 2, 1, 2, 4, 5, 6, 4, 3, 0, 0,
    ]
    const pitch = notes[phrase[index / 2] ?? 0]
    const len = index === 60 ? 1.91 : pulse === 0 ? 1.21 : 0.79
    const accent = pulse === 0 || bar % 2 === 0
    for (const [j, level] of [0.066, 0.019, 0.009].entries()) {
      const f = pitch * (j + 1)
      tone(f * (accent ? 0.948 : 0.991), f, len, level, accent ? 0.094 : 0.061, 0.014, true)
    }
    tone(pitch * 1.002, pitch, 1.12, 0.012, 0.135, 0.16)
  }
}
