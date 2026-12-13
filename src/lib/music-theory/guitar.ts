import { chroma, type Chord } from './index';

const tuning = [40, 45, 50, 55, 59, 64];
export const guitarStringNames = ['E', 'A', 'D', 'G', 'B', 'E'];

const openShapes: Record<string, (number | null)[]> = {
  '0-major': [null, 3, 2, 0, 1, 0],
  '2-major': [null, null, 0, 2, 3, 2],
  '2-minor': [null, null, 0, 2, 3, 1],
  '4-major': [0, 2, 2, 1, 0, 0],
  '4-minor': [0, 2, 2, 0, 0, 0],
  '7-major': [3, 2, 0, 0, 0, 3],
  '9-major': [null, 0, 2, 2, 2, 0],
  '9-minor': [null, 0, 2, 2, 1, 0],
};

type Tone = { note: string; interval: string; bass: boolean };
type GuitarNote = Tone & { fret: number; midi: number };
export type GuitarShape = { strings: (GuitarNote | null)[]; midi: number[]; firstFret: number };

function fingerCount(shape: (GuitarNote | null)[]) {
  const frets = new Set(shape.flatMap(note => note && note.fret > 0 ? [note.fret] : []));
  let count = 0;
  for (const fret of frets) {
    let barre = false;
    for (const note of shape) {
      if (!note || note.fret < fret) barre = false;
      else if (note.fret === fret && !barre) {
        count++;
        barre = true;
      }
    }
  }
  return count;
}

export function guitarShape(chord: Chord, bass = chord.bass): GuitarShape | undefined {
  const bassPitch = bass === undefined ? undefined : chroma(bass);
  const root = chroma(chord.root);
  const requiredBass = bassPitch ?? root;
  const tones = new Map(chord.notes.map((note, index) => [
    chroma(note),
    { note, interval: index === 0 ? 'R' : chord.formula[index] ?? '?', bass: chroma(note) === bassPitch },
  ]));
  if (bass !== undefined && bassPitch !== undefined) {
    const tone = tones.get(bassPitch);
    tones.set(bassPitch, { note: bass, interval: tone?.interval ?? 'Bass', bass: true });
  }

  if (tones.size === 0 || tones.size > tuning.length) return undefined;

  let best: GuitarShape | undefined;
  let bestScore = Infinity;
  const current: (GuitarNote | null)[] = [];
  const positions = tuning.map(open => Array.from({ length: 16 }, (_, fret) => {
    const midi = open + fret;
    const tone = tones.get(midi % 12);
    return tone ? { ...tone, fret, midi } : null;
  }));

  function evaluate() {
    const sounding = current.filter((note): note is GuitarNote => note !== null);
    if (new Set(sounding.map(note => note.midi % 12)).size !== tones.size) return;
    const midi = sounding.map(note => note.midi);
    const lowest = Math.min(...midi) % 12;
    if (lowest !== requiredBass) return;
    const fretted = sounding.map(note => note.fret).filter(fret => fret > 0);
    const firstFret = fretted.length ? Math.min(...fretted) : 1;
    const stretch = fretted.length ? Math.max(...fretted) - firstFret : 0;
    const fingers = fingerCount(current);
    if (fingers > 4) return;

    const firstString = current.findIndex(note => note !== null);
    let lastString = current.length - 1;
    while (current[lastString] === null) lastString--;
    const interiorMutes = lastString - firstString + 1 - sounding.length;
    // Prefer lower, tighter shapes, then fewer fingers, interior mutes, and doubles.
    const score = (((firstFret * 4 + stretch) * 5 + fingers) * 7 + interiorMutes) * 7 + sounding.length;
    if (score >= bestScore) return;
    bestScore = score;
    best = { strings: [...current], midi, firstFret };
  }

  function search(string: number, options: (GuitarNote | null)[][], first: number) {
    if (string === tuning.length) {
      if (first === 1 || current.some(note => note?.fret === first)) evaluate();
      return;
    }
    for (const note of options[string]) {
      current[string] = note;
      search(string + 1, options, first);
    }
  }

  const openShape = requiredBass === root ? openShapes[`${root}-${chord.quality}`] : undefined;
  if (openShape) {
    current.push(...openShape.map((fret, string) => fret === null ? null : positions[string][fret]));
    if (current.every((note, string) => note || openShape[string] === null)) evaluate();
    if (best) return best;
  }

  for (let first = 1; first <= 15 && (!best || first <= best.firstFret); first++) {
    const options = positions.map(string => [
      ...string.filter(note => note && (note.fret === 0 || (note.fret >= first && note.fret < first + 4))),
      null,
    ]);
    search(0, options, first);
  }
  return best;
}
