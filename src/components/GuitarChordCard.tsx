import { Play } from 'lucide-react';
import { pretty } from '../lib/music-theory';
import { guitarStringNames, type GuitarShape } from '../lib/music-theory/guitar';

type Props = {
  symbol: string;
  detail: string;
  shape: GuitarShape | undefined;
  play?: boolean;
};

const toneClass: Record<string, string> = { R: 'root', '3': 'third', '5': 'fifth' };

export function describeGuitarShape(shape: GuitarShape | undefined) {
  if (!shape) return 'No guitar shape available';
  return shape.strings.map((note, index) => {
    const string = index === 0 ? 'low E' : index === 5 ? 'high E' : guitarStringNames[index];
    if (!note) return `${string} muted`;
    return `${string} ${note.fret === 0 ? 'open' : `fret ${note.fret}`}, ${pretty(note.note)}`;
  }).join('; ');
}

export function GuitarChordCard({ symbol, detail, shape, play = true }: Props) {
  return <>
    <span className="guitar-chord-heading"><strong>{pretty(symbol)}</strong><small>{detail}</small></span>
    {shape ? <span className="guitar-shape" aria-hidden="true">
      <span className="guitar-first-fret">{shape.firstFret}</span>
      {shape.strings.map((note, index) => {
        const interval = note?.interval ?? '';
        const color = toneClass[interval.slice(-1)] ?? 'extension';
        const row = !note || !note.fret ? 1 : note.fret - shape.firstFret + 2;
        return <span className="guitar-string" key={index}>
          <span className="guitar-string-line" />
          {Array.from({ length: 5 }, (_, fret) => <span className="guitar-fret-line" key={fret} style={{ gridRow: fret + 2 }} />)}
          <span className={`guitar-marker ${color}${note?.bass ? ' bass' : ''}${note?.fret === 0 ? ' open' : ''}${note ? '' : ' muted'}`}
            style={{ gridRow: row }}>{note ? interval === 'Bass' ? 'B' : interval : '×'}</span>
          <span className="guitar-string-note">{note ? pretty(note.note) : '–'}</span>
        </span>;
      })}
    </span> : <span className="guitar-shape-message">No guitar shape available</span>}
    {play && <span className="guitar-play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>}
  </>;
}
