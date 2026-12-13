import { afterEach, expect, it, vi } from 'vitest';
import { dispose, playChord, playProgression, selectInstrument } from '../lib/audio/engine';
import { chordFromSpec, getScale } from '../lib/music-theory';
import { guitarShape } from '../lib/music-theory/guitar';

const { trigger } = vi.hoisted(() => ({ trigger: vi.fn() }));
vi.mock('tone', () => ({
  start: vi.fn(),
  Frequency: (midi: number) => ({ toFrequency: () => midi }),
  Sampler: class {
    constructor({ onload }: { onload: () => void }) { onload(); }
    connect() { return this; }
    triggerAttackRelease = trigger;
    releaseAll() {}
    dispose() {}
  },
  Volume: class {
    toDestination() { return this; }
    dispose() {}
  },
}));

afterEach(() => {
  dispose();
  selectInstrument('piano');
  vi.useRealTimers();
});

it('plays the displayed string pitches and slash bass in auditions and progression strums', async () => {
  vi.useFakeTimers();
  const chord = chordFromSpec(getScale('C', 'major'), {
    degree: 5, alter: 0, quality: 'major', bass: { degree: 7, alter: 0 },
  });
  const shape = guitarShape(chord);
  expect(shape).toBeDefined();
  const midi = shape!.midi;
  selectInstrument('guitar');
  await playChord(chord);
  expect(trigger).toHaveBeenCalledWith(midi, '2n');

  trigger.mockClear();
  const onStep = vi.fn();
  await playProgression([chord], 60, 'current', onStep);
  await vi.advanceTimersByTimeAsync(2000);
  expect(onStep.mock.calls).toEqual([[0], [-1]]);
  expect(trigger.mock.calls).toEqual(midi.map(note => [note, '8n']));
});
