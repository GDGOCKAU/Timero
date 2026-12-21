// Short chimes generated with the Web Audio API, so no audio file has to load.
// Browsers only allow audio after a user gesture, so the context is unlocked on
// the first click or key press (starting a session always involves one).
let context = null

function audioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) return null
  context ??= new AudioContext()
  return context
}

export function unlockAlertSound() {
  const unlock = () => {
    const audio = audioContext()
    if (audio?.state === 'suspended') void audio.resume().catch(() => {})
  }
  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock)
  return () => {
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
}

// Focus finished: a falling three-note chime. Break finished: a rising one.
const melodies = {
  focus: [1318.51, 1046.5, 783.99],
  break: [783.99, 1046.5, 1318.51],
}

export function playAlertSound(kind = 'focus') {
  const audio = audioContext()
  if (!audio) return
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
  const notes = melodies[kind] ?? melodies.focus
  const start = audio.currentTime + 0.05
  for (let round = 0; round < 2; round += 1) {
    notes.forEach((frequency, index) => {
      const at = start + round * 1.1 + index * 0.22
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      tone.type = 'sine'
      tone.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.28, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.6)
      tone.connect(gain).connect(audio.destination)
      tone.start(at)
      tone.stop(at + 0.65)
    })
  }
}
