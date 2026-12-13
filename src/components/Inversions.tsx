import { GuitarChordCard, describeGuitarShape } from './GuitarChordCard';
import { guitarShape } from '../lib/music-theory/guitar';
import { Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { playVoicing, type Instrument, type StrumMode } from '../lib/audio/engine';
import { chordInversions, pretty, qualityLabel, type Chord, type ChordType } from '../lib/music-theory';
import { InstrumentDiagram } from './InstrumentDiagram';

const positions = ['Root position', 'First inversion', 'Second inversion', 'Third inversion'];

type InversionsProps = {
  triads: Chord[];
  sevenths: Chord[];
  chord: Chord;
  chordType: ChordType;
  strum: StrumMode;
  instrument: Instrument;
  onSelect: (chord: Chord, type: ChordType) => void;
};

export function Inversions({ triads, sevenths, chord, chordType, strum, instrument, onSelect }: InversionsProps) {
  const guitarist = instrument === 'guitar';
  const guitarClass = guitarist ? ' guitar-chord-card' : '';
  const picker = useRef<HTMLDivElement>(null);
  const selectedButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const strip = picker.current;
    const button = selectedButton.current;
    if (!strip || !button) return;
    const viewport = strip.getBoundingClientRect();
    const tile = button.getBoundingClientRect();
    if (tile.left < viewport.left + 4) strip.scrollLeft += tile.left - viewport.left - 4;
    if (tile.right > viewport.right - 4) strip.scrollLeft += tile.right - viewport.right + 4;
  }, [chord.degree, chordType]);

  const groups = [
    { type: 'triad', label: 'Triads', chords: triads },
    { type: 'seventh', label: 'Sevenths', chords: sevenths },
  ] as const;
  return (
    <div className="inversions">
      <div ref={picker} className="inversion-picker" role="group" aria-label="Choose chord">
        {groups.map(group => (
          <div key={group.type} className="inversion-choices" role="group" aria-label={group.label}>
            {group.chords.map(choice => {
              const selected = chordType === group.type && chord.degree === choice.degree;
              const shape = guitarist ? guitarShape(choice) : undefined;
              return (
                <button key={choice.degree} ref={selected ? selectedButton : undefined} type="button" className={`focus-chord${selected ? ' selected' : ''}${guitarClass}`}
                  aria-pressed={selected} aria-label={`${pretty(choice.symbol)}, ${choice.roman}, ${qualityLabel(choice.quality)}`}
                  aria-description={guitarist ? describeGuitarShape(shape) : undefined}
                  onClick={() => onSelect(choice, group.type)}>
                  {guitarist ? <GuitarChordCard symbol={choice.symbol} detail={choice.roman} shape={shape} play={false} /> : <>
                  <span className="focus-chord-top"><strong>{pretty(choice.symbol)}</strong><span>{choice.roman}</span></span>
                  <InstrumentDiagram instrument={instrument} notes={choice.notes} root={choice.root} />
                  </>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="focus-chord-grid" role="group" aria-label="Play inversions">
        {chordInversions(chord).map(({ notes, midi }, index) => {
          const symbol = index ? `${chord.symbol}/${notes[0]}` : chord.symbol;
          const position = positions[index];
          const shape = guitarist ? guitarShape(chord, notes[0]) : undefined;
          return <button type="button" className={`focus-chord inversion-card${guitarClass}`} key={position}
            aria-label={guitarist ? `Play ${position}, ${pretty(symbol)}. Bass ${pretty(notes[0])}` : undefined}
            aria-description={guitarist ? describeGuitarShape(shape) : undefined}
            onClick={() => void playVoicing(shape?.midi ?? midi, strum)}>
            {guitarist ? <GuitarChordCard symbol={symbol} detail={position} shape={shape} /> : <>
              <span className="inversion-position"><Play size={13} aria-hidden="true" /><span className="sr-only">Play </span>{position}</span>
              <strong>{pretty(symbol)}</strong>
              <InstrumentDiagram instrument={instrument} notes={notes} root={chord.root} bass={notes[0]} startMidi={midi[0]} />
              <span className="sr-only">{notes.map(pretty).join(' · ')}</span>
              <span>Bass {pretty(notes[0])}</span>
            </>}
          </button>;
        })}
      </div>
    </div>
  );
}
