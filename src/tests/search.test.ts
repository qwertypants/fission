import { describe, expect, it } from 'vitest';
import { searchCatalog, searchMusic } from '../lib/search';
import { ROOTS } from '../lib/music-theory';
import { progressions } from '../data/progressions';

describe('global music search', () => {
  it('covers all supported destinations with unique stable IDs', () => {
    expect(searchCatalog.filter(item => item.kind === 'scale')).toHaveLength(ROOTS.length * 2);
    expect(searchCatalog.filter(item => item.kind === 'chord')).toHaveLength(ROOTS.length * 2 * 14);
    expect(searchCatalog.filter(item => item.kind === 'progression')).toHaveLength(ROOTS.length * progressions.length);
    expect(new Set(searchCatalog.map(item => item.id)).size).toBe(searchCatalog.length);
  });
  it('ranks exact symbols before prefixes and favors the current scale', () => {
    const results = searchMusic('C', 'C', 'major');
    expect(results[0]).toMatchObject({ kind: 'chord', label: 'C', key: 'C', scale: 'major', degree: 1, chordType: 'triad' });
    const firstPrefix = results.findIndex(result => result.label !== 'C');
    expect(results.slice(0, firstPrefix).every(result => result.label === 'C')).toBe(true);
    expect(results).toEqual(searchMusic('C', 'C', 'major'));
  });
  it('normalizes accidentals and keeps diatonic spelling', () => {
    expect(searchMusic('F♯ minor', 'C', 'major')).toEqual(searchMusic('f# minor', 'C', 'major'));
    expect(searchMusic('E♯', 'F#', 'major').some(result => result.label === 'E♯dim')).toBe(true);
    expect(searchMusic('Cb', 'Ab', 'minor').some(result => result.label === 'C♭')).toBe(true);
  });
  it('finds descriptive names and key-specific preset destinations', () => {
    expect(searchMusic('C major seventh', 'C', 'major')[0]).toMatchObject({ label: 'Cmaj7', degree: 1, chordType: 'seventh' });
    expect(searchMusic('F# minor', 'C', 'major').find(result => result.kind === 'scale')).toMatchObject({ key: 'F#', scale: 'minor' });
    expect(searchMusic('bittersweet Db', 'C', 'major')[0]).toMatchObject({ kind: 'progression', presetId: 'bittersweet', key: 'Db', scale: 'major' });
    expect(searchMusic('modal interchange', 'C', 'major')[0]).toMatchObject({ presetId: 'nostalgia' });
  });
  it('handles empty and unmatched queries', () => {
    expect(searchMusic('  ', 'C', 'major')).toEqual([]);
    expect(searchMusic('xyz', 'C', 'major')).toEqual([]);
  });
});
