// Short, locally synthesized bird calls, wind and confirmation tones.
export class Sound {
  private ctx?: AudioContext
  private ambient?: number
  enabled = false

  private note(hz: number, duration: number, gain: number, offset: number, to = hz) {
    if (!this.ctx || !this.enabled) return
    const ctx = this.ctx,
      t = ctx.currentTime + offset,
      voice = ctx.createOscillator(),
      vol = ctx.createGain()
    voice.frequency.setValueAtTime(hz, t)
    voice.frequency.exponentialRampToValueAtTime(to, t + duration)
    vol.gain.setValueAtTime(0, t)
    vol.gain.linearRampToValueAtTime(gain, t + duration * 0.13)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    voice.connect(vol).connect(ctx.destination)
    voice.start(t)
    voice.stop(t + duration + 0.01)
  }
  arrival() {
    this.note(880, 0.86, 0.039, 0)
    this.note(1318.5, 1.02, 0.029, 0.14)
  }
  chime() {
    for (const [i, n] of [523, 659, 784, 1046].entries()) this.note(n, 1.32, 0.067, i * 0.11)
  }
  toggle() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        vol = ctx.createGain()
      const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      filter.type = 'lowpass'
      filter.frequency.value = 690
      vol.gain.value = 0.048
      source.buffer = buf
      source.loop = true
      source.connect(filter).connect(vol).connect(ctx.destination)
      source.start()
    }
    this.enabled = !this.enabled
    if (this.enabled) {
      void this.ctx.resume()
      this.chime()
      this.ambient = window.setInterval(() => {
        const n = 1400 + Math.random() * 700
        this.note(n, 0.27, 0.02, 0, n * 1.65)
        this.note(n * 1.25, 0.21, 0.016, 0.21, n * 0.88)
        this.note(n, 0.26, 0.013, 0.39, n * 1.52)
      }, 5800)
    } else {
      void this.ctx.suspend()
      clearInterval(this.ambient)
    }
  }
  pause(hidden: boolean) {
    if (!this.enabled) return
    if (hidden) void this.ctx?.suspend()
    else void this.ctx?.resume()
  }
}
