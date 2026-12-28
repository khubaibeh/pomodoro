export const playChime = (context: AudioContext) => {
  const start = context.currentTime + 0.05;
  for (const [index, frequency] of [659.25, 880, 1318.5].entries()) {
    const tone = context.createOscillator();
    const envelope = context.createGain();
    const at = start + index * 0.14;
    tone.type = "sine";
    tone.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(0.18, at + 0.02);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
    tone.connect(envelope).connect(context.destination);
    tone.start(at);
    tone.stop(at + 1.5);
  }
};
