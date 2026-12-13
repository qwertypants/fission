import { progressions } from '../data/progressions';
import { diatonicChords, getScale, pretty, qualityLabel, ROOTS, type ChordType, type Root, type ScaleId } from './music-theory';

type Destination = { kind: 'chord'; degree: number; chordType: ChordType } | { kind: 'scale' } | { kind: 'progression'; presetId: string };
export type SearchResult = Destination & { id: string; key: Root; scale: ScaleId; label: string; context: string; aliases: string[] };
const normalize = (value: string) => value.toLowerCase().replaceAll('♯', '#').replaceAll('♭', 'b').replaceAll('𝄫', 'bb').replaceAll('𝄪', '##').replace(/\s+/g, ' ').trim();

export const searchCatalog: SearchResult[] = ROOTS.flatMap(key => {
  const entries: SearchResult[] = [];
  for (const scale of ['major', 'minor'] as const) {
    const context = `${pretty(key)} ${scale === 'minor' ? 'natural minor' : 'major'}`;
    entries.push({ kind: 'scale', id: `scale:${key}:${scale}`, key, scale, label: context, context: 'Scale', aliases: [`${key} ${scale}`, context] });
    for (const chordType of ['triad', 'seventh'] as const) {
      for (const chord of diatonicChords(getScale(key, scale), chordType)) {
        entries.push({ kind: 'chord', id: `chord:${key}:${scale}:${chordType}:${chord.degree}`, key, scale, chordType, degree: chord.degree,
          label: pretty(chord.symbol), context: `${context} · ${chord.roman} · ${qualityLabel(chord.quality)}`,
          aliases: [chord.symbol, `${chord.root} ${qualityLabel(chord.quality)}`, `${chord.symbol} ${context} ${chordType}`] });
      }
    }
  }
  for (const preset of progressions) entries.push({ kind: 'progression', id: `progression:${key}:${preset.id}`, key, scale: 'major', presetId: preset.id,
    label: preset.name, context: `${pretty(key)} major · ${preset.technique}`, aliases: [preset.name, `${preset.name} ${key} major ${preset.mood} ${preset.technique}`] });
  return entries;
});

export function searchMusic(query: string, key: Root, scale: ScaleId): SearchResult[] {
  const term = normalize(query);
  if (!term) return [];
  const words = term.split(' ');
  return searchCatalog.map(result => {
    const aliases = result.aliases.map(normalize);
    const score = aliases.some(alias => alias === term) ? 0 : aliases.some(alias => alias.startsWith(term)) ? 1
      : aliases.some(alias => words.every(word => alias.includes(word))) ? 2 : 3;
    const proximity = result.key === key ? result.scale === scale ? 0 : 1 : 2;
    return { result, score, proximity };
  }).filter(item => item.score < 3).sort((a, b) => a.score - b.score || a.proximity - b.proximity || a.result.id.localeCompare(b.result.id)).map(item => item.result);
}
