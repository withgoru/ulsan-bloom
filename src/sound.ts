// One bus for the wind, calls and all events. Do not create an AudioContext
// until the visitor actually moves the volume slider above zero.
export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private ambient?: number
  private level = 0
  private paused = false
  private rain?: GainNode
  private score?: GainNode
  private beat = -1

  private note(hz: number, duration: number, gain: number, offset: number, to = hz) {
    if (!this.ctx || !this.master || !this.level) return
    const ctx = this.ctx,
      t = ctx.currentTime + offset,
      voice = ctx.createOscillator(),
      vol = ctx.createGain()
    voice.frequency.setValueAtTime(hz, t)
    voice.frequency.exponentialRampToValueAtTime(to, t + duration)
    vol.gain.setValueAtTime(0, t)
    vol.gain.linearRampToValueAtTime(gain, t + duration * 0.13)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    voice.connect(vol).connect(this.score ?? this.master)
    voice.start(t)
    voice.stop(t + duration + 0.01)
  }
  arrival() {
    this.note(880, 0.86, 0.039, 0)
    this.note(1318.5, 1.02, 0.029, 0.14)
  }
  windBell() {
    // The strike and the inharmonic partials decay independently through
    // the same volume control as the river, including its silent default.
    for (const [delay, power] of [
      [0, 1],
      [0.41, 0.66],
      [1.14, 0.48],
    ]) {
      const pitch = 1268 + delay * 19
      this.note(pitch, 0.16, 0.055 * power, delay)
      this.note(pitch, 3, 0.041 * power, delay)
      this.note(pitch * 1.004, 2.9, 0.026 * power, delay)
      this.note(pitch * 2.46, 1.07, 0.011 * power, delay)
    }
  }
  coin() {
    this.note(1046.5, 0.31, 0.049, 0, 1174.66)
    this.note(1567.98, 0.52, 0.043, 0.112)
  }
  chime() {
    for (const [i, n] of [523, 659, 784, 1046].entries()) this.note(n, 1.32, 0.067, i * 0.11)
  }
  // Follow the film clock so a paused visit cannot queue up a series of calls.
  river(age: number, kind: 'stars' | 'stone') {
    if (!this.ctx || !this.master || !this.level) return
    if (!this.score) {
      this.score = this.ctx.createGain()
      this.score.connect(this.master)
    }
    const beat = Math.floor(age / 1.5)
    if (beat === this.beat) return
    this.beat = beat
    if (kind === 'stone') {
      const n = [146.83, 164.81, 220, 293.66, 329.63, 440, 329.63, 293.66, 246.94, 220, 164.81, 146.83][
        Math.min(11, beat)
      ]
      if (beat < 12) this.note(n, 3.7, 0.052, 0)
      if (beat % 3 === 0) this.note(n * 0.5, 4.1, 0.052, 0, n * 0.497)
      if (this.rain)
        this.rain.gain.setTargetAtTime(age > 11 && age < 21 ? 0.15 : 0.014, this.ctx.currentTime, 0.54)
      return
    }
    const bass = [73.42, 98, 110, 82.41][Math.floor(beat / 3) % 4]
    if (beat % 3 === 0) {
      this.note(bass, 5, 0.063, 0)
      this.note(bass * 1.5, 4.2, 0.024, 0.18)
      this.note(bass * 2.003, 4.5, 0.017, 0.36)
    }
    if (beat === 1 || beat === 6 || beat === 9) {
      this.note(164.8, 3.9, 0.047, 0, 311)
      this.note(329.6, 3.1, 0.018, 0.1, 622)
      this.note(311, 2.4, 0.026, 1.23, 146.8)
    }
    this.note([587.33, 880, 739.99, 1174.66, 987.77, 659.26][beat % 6], 2.7, 0.022, 0.04)
  }
  accompany(beat: number, play: (ctx: BaseAudioContext, bus: AudioNode, index: number) => void) {
    if (!this.ctx || !this.master || !this.level || this.beat === beat) return
    this.beat = beat
    if (!this.score) {
      this.score = this.ctx.createGain()
      this.score.connect(this.master)
    }
    play(this.ctx, this.score, beat)
  }
  endRiver() {
    this.beat = -1
    if (this.rain && this.ctx) this.rain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.081)
    if (!this.score || !this.ctx) return
    const score = this.score
    score.gain.setTargetAtTime(0, this.ctx.currentTime, 0.042)
    window.setTimeout(() => score.disconnect(), 290)
    this.score = undefined
  }
  private create() {
    const ctx = new AudioContext()
    this.ctx = ctx
    const master = ctx.createGain()
    this.master = master
    master.gain.value = 0
    master.connect(ctx.destination)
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
    source.connect(filter).connect(vol).connect(master)
    const high = ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 1530
    this.rain = ctx.createGain()
    this.rain.gain.value = 0
    source.connect(high).connect(this.rain).connect(master)
    source.start()
  }
  setVolume(percent: number) {
    if (percent > 0 && !this.ctx) this.create()
    if (!this.ctx || !this.master) return
    this.level = percent / 100
    const gain = this.master.gain
    gain.cancelScheduledValues(this.ctx.currentTime)
    if (this.paused) {
      // Suspended audio has a stopped clock. Set its new level before resuming.
      gain.value = this.level ** 1.6
    } else {
      gain.setValueAtTime(gain.value, this.ctx.currentTime)
      gain.linearRampToValueAtTime(this.level ** 1.6, this.ctx.currentTime + 0.025)
    }
    if (!this.level) {
      clearInterval(this.ambient)
      this.ambient = undefined
      this.endRiver()
      return
    }
    if (this.paused) void this.ctx.suspend()
    else if (this.ctx.state !== 'running') void this.ctx.resume()
    this.ambient ??= window.setInterval(() => {
      if (this.score || this.ctx?.state !== 'running') return
      const n = 1400 + Math.random() * 700
      this.note(n, 0.27, 0.02, 0, n * 1.65)
      this.note(n * 1.25, 0.21, 0.016, 0.21, n * 0.88)
      this.note(n, 0.26, 0.013, 0.39, n * 1.52)
    }, 5800)
  }
  pause(hidden: boolean) {
    this.paused = hidden
    if (hidden) void this.ctx?.suspend()
    else if (this.level) void this.ctx?.resume()
  }
}
