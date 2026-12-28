/**
 * LayerLoop: the sounds, made with the Web Audio API instead of audio files.
 *
 * Each sound is a few oscillators with a short envelope: a plastic click for each turn (a double
 * click for a half turn), a soft chime for a hint, and a rising chord for a solve. Nothing plays
 * until the first click or key, as browsers require.
 */

type Tone = {
  frequency: number;
  type: OscillatorType;
  delay?: number;
  length: number;
  gain: number;
};

/** The game's sounds, made with the Web Audio API. */
export class Sound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;
  private volume = 0.6;

  /** Sets the volume from 0 to 1. */
  setVolume(volume: number): void {
    this.volume = volume;
    if (this.master) this.master.gain.value = volume * 0.5;
  }

  /** A short plastic click for a turn, a little lower and longer for a half turn. */
  turn(quarters: number): void {
    const half = quarters === 2;
    const frequency = half ? 420 : 520;
    this.play([
      { frequency, type: "triangle", length: half ? 0.1 : 0.07, gain: 0.22 },
      { frequency: frequency * 3.1, type: "sine", length: 0.04, gain: 0.05 },
      ...(half
        ? [
            {
              frequency: frequency * 0.9,
              type: "triangle" as OscillatorType,
              delay: 0.06,
              length: 0.07,
              gain: 0.16,
            },
          ]
        : []),
    ]);
  }

  /** A soft chime with a hint. */
  hint(): void {
    this.play([
      { frequency: 880, type: "sine", length: 0.25, gain: 0.18 },
      { frequency: 1320, type: "sine", length: 0.3, gain: 0.1, delay: 0.07 },
    ]);
  }

  /** A rising chord for a solve, brighter for a perfect one. */
  solve(perfect: boolean): void {
    const notes = perfect
      ? [523.25, 659.25, 783.99, 1046.5]
      : [523.25, 659.25, 783.99];
    this.play(
      notes.map((frequency, index) => ({
        frequency,
        type: "triangle" as OscillatorType,
        delay: index * 0.09,
        length: 0.7,
        gain: 0.28,
      })),
    );
  }

  private play(tones: Tone[]): void {
    if (!this.enabled || this.volume === 0) return;
    const context = this.ready();
    if (!context || !this.master) return;
    const now = context.currentTime;
    for (const tone of tones) {
      const start = now + (tone.delay ?? 0);
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = tone.type;
      oscillator.frequency.value = tone.frequency;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(tone.gain, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + tone.length);
      oscillator.connect(envelope).connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + tone.length + 0.05);
    }
  }

  /** Creates the audio context on first use, which is always after a click or key. */
  private ready(): AudioContext | null {
    if (!this.context) {
      if (typeof AudioContext === "undefined") return null;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume * 0.5;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }
}
