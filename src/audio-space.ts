// Shared stereo position for every synthesized sound. The pointer's place
// on screen becomes a gentle left/right pan, so a drag on the left sounds
// left. Browsers without StereoPanner fall back to the normal centre.
let pan = 0
let activePanner: StereoPannerNode | undefined
const outputs = new WeakMap<AudioContext, { gain: GainNode; panner?: StereoPannerNode }>()

export function setAudioPan(value: number) {
  pan = Math.max(-1, Math.min(1, value))
  if (activePanner) activePanner.pan.value = pan
}

export function connectAudio(ctx: AudioContext, node: AudioNode) {
  let output = outputs.get(ctx)
  if (!output) {
    const gain = ctx.createGain()
    let panner: StereoPannerNode | undefined
    if (typeof ctx.createStereoPanner === 'function') {
      panner = ctx.createStereoPanner()
      panner.pan.value = pan
      gain.connect(panner).connect(ctx.destination)
    } else {
      gain.connect(ctx.destination)
    }
    output = { gain, panner }
    outputs.set(ctx, output)
  }
  if (output.panner) output.panner.pan.value = pan
  activePanner = output.panner
  node.connect(output.gain)
}
