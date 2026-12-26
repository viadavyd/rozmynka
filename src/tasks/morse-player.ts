import type { Code } from './morse-code';

export interface Player {
  /** Дозволяє звук. Викликати під час дотику: інакше браузер телефона його блокує. */
  unlock(): void;
  play(code: Code): void;
  stop(): void;
}

export interface Tone {
  readonly start: number;
  readonly duration: number;
}

/** Тривалість крапки в секундах, приблизно 12 слів на хвилину. */
const UNIT = 0.1;
const FREQUENCY = 600;
const VOLUME = 0.5;
/** Плавний початок і кінець тону, щоб не клацало. */
const RAMP = 0.005;
const LEAD_IN = 0.25;

/** Тире триває три крапки, пауза в літері одну, між літерами три. */
export function timeline(code: Code): Tone[] {
  const tones: Tone[] = [];
  let time = 0;
  for (const symbol of code) {
    if (symbol === ' ') {
      time += 2 * UNIT;
      continue;
    }
    const duration = (symbol === '-' ? 3 : 1) * UNIT;
    tones.push({ start: time, duration });
    time += duration + UNIT;
  }
  return tones;
}

export function createPlayer(): Player {
  let context: AudioContext | undefined;
  let oscillator: OscillatorNode | undefined;

  const wake = (): AudioContext => {
    if (!context) {
      // На iPhone без цього перемикач беззвучного режиму глушить і нас.
      const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
      if (audioSession) audioSession.type = 'playback';
      context = new AudioContext();
    }
    if (context.state !== 'running') void context.resume().catch(() => undefined);
    return context;
  };

  const stop = (): void => {
    oscillator?.disconnect();
    oscillator?.stop();
    oscillator = undefined;
  };

  return {
    unlock: () => void wake(),
    stop,
    play(code) {
      stop();
      const audio = wake();
      const gain = audio.createGain();
      gain.gain.value = 0;
      gain.connect(audio.destination);

      oscillator = audio.createOscillator();
      oscillator.frequency.value = FREQUENCY;
      oscillator.connect(gain);

      const begin = audio.currentTime + LEAD_IN;
      let end = begin;
      for (const { start, duration } of timeline(code)) {
        const on = begin + start;
        end = on + duration;
        gain.gain.setValueAtTime(0, on);
        gain.gain.linearRampToValueAtTime(VOLUME, on + RAMP);
        gain.gain.setValueAtTime(VOLUME, end - RAMP);
        gain.gain.linearRampToValueAtTime(0, end);
      }
      oscillator.start();
      oscillator.stop(end + RAMP);
    },
  };
}
