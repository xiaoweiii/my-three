// 8 小节循环。用衰减的正弦波、泛音和噪声合成底鼓、贝斯、琶音和踩镲。
function groove(ctx: AudioContext) {
  const beat = 0.48
  const rate = ctx.sampleRate
  const clip = ctx.createBuffer(1, Math.round(beat * 32 * rate), rate)
  const data = clip.getChannelData(0)
  const tau = Math.PI * 2
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      b = t / beat
    const root = [55, 43.654, 65.406, 49][Math.floor(b / 4) % 4]
    const k = t % beat,
      h = t % (beat / 2)
    const pitch = root * 4 * 2 ** ([0, 7, 12, 15, 19, 15, 12, 7][Math.floor(2 * b) % 8] / 12)
    const phase = tau * pitch * h
    const lead = (Math.sin(phase) + 0.42 * Math.sin(phase * 2.006)) * 0.19
    const kick = 0.42 * Math.sin(tau * (48 * k + 2.8 * (1 - Math.exp(-37 * k)))) * Math.exp(-11 * k)
    const bass = 0.23 * Math.sin(tau * root * k) * Math.sin((Math.PI * k) / beat)
    const hat = (Math.random() - 0.5) * 0.15 * Math.exp(-54 * h)
    data[i] = kick + bass + hat + lead * Math.sin((Math.PI * h) / (beat / 2)) * Math.exp(-6 * h)
  }
  return clip
}

export function createAudio() {
  let context: AudioContext | undefined,
    analyser: AnalyserNode | undefined,
    source: AudioBufferSourceNode | undefined
  let builtin: AudioBuffer | undefined
  let selected: 'builtin' | 'local' = 'builtin',
    enabled = false,
    rate = 1,
    disposed = false
  const bins = new Uint8Array(1024)
  function sync() {
    if (!context || disposed) return
    if (source) source.playbackRate.value = rate
    if (rate && enabled) void context.resume()
    else void context.suspend()
  }
  return {
    active: (kind: string) => enabled && kind === selected,
    async play(kind: 'builtin' | 'local', file?: File) {
      const ctx = (context ??= new AudioContext())
      const fft = (analyser ??= ctx.createAnalyser())
      fft.fftSize = bins.length * 2
      fft.smoothingTimeConstant = 0.75
      // 首次播放时在用户手势内解锁音频。换曲时先完成解码，避免失败后误播已暂停的旧曲。
      if (!source && ctx.state !== 'running') await ctx.resume()
      if (disposed) return
      let local: AudioBuffer | undefined
      if (file) {
        try {
          local = await ctx.decodeAudioData(await file.arrayBuffer())
        } catch (error) {
          sync()
          throw error
        }
        if (disposed) return
      }
      if (source && !file && kind === selected) {
        enabled = !enabled
      } else {
        const clip = kind === 'local' ? local : (builtin ??= groove(ctx))
        if (!clip) return
        source?.stop()
        source?.disconnect()
        source = ctx.createBufferSource()
        source.buffer = clip
        source.loop = true
        source.connect(fft)
        fft.connect(ctx.destination)
        source.start()
        selected = kind
        enabled = true
      }
      sync()
    },
    spectrum() {
      if (!enabled || !analyser) return
      analyser.getByteFrequencyData(bins)
      return bins
    },
    setRate(value: number) {
      rate = value
      sync()
    },
    dispose() {
      disposed = true
      source?.stop()
      analyser?.disconnect()
      void context?.close()
    },
  }
}
