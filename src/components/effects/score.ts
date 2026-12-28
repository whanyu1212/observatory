import type { ProjectId } from '../observatory/curiosity';

// C major pentatonic. The hidden world adds B, the leading tone back to C.
// Keep identities stable when the project list changes order.
export const worldNotes: Record<ProjectId, number> = {
  'gem-dota': 60, wisp: 62, krill: 64, opencouch: 67, nimble: 69,
  quantrl: 72, 'fractional-bonds': 74, 'shipping-ml': 76, 'mental-gym': 79,
  'claude-code-anatomy': 81, 'alpha-workbench': 71,
};

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const phraseSeconds = 8;

// Two bars at 60 bpm. Common tones carry across the changes underneath a
// sparse, answering melody. Let the last part of each phrase breathe.
const phrases = [
  { chord: [36, 55, 62, 64], melody: [[.65, 67], [2.15, 74], [3, 76], [5.5, 72]] },
  { chord: [33, 52, 60, 67], melody: [[1, 69], [2.5, 67], [4.75, 64]] },
  { chord: [40, 55, 59, 62], melody: [[.5, 64], [2, 71], [3, 74], [5, 67]] },
  { chord: [31, 50, 57, 64], melody: [[1.5, 62], [3.5, 69]] },
  { chord: [41, 52, 60, 67], melody: [[.65, 67], [2.15, 72], [3, 76], [5.5, 79]] },
  { chord: [36, 55, 62, 64], melody: [[.5, 76], [2, 74], [4.5, 67]] },
  { chord: [38, 53, 60, 64], melody: [[1, 69], [2.5, 72], [3.25, 76], [5.5, 74]] },
  { chord: [31, 50, 57, 60], melody: [[1.5, 67], [3.5, 62], [5, 64]] },
];

export function scorePhrase(index: number) {
  return phrases[index % phrases.length];
}

// The upper worlds answer in a descending register. This makes two worlds
// an octave apart recognisable even on a small speaker.
export function arrivalNotes(id: ProjectId) {
  const root = worldNotes[id];
  if (id === 'alpha-workbench') return [59, 66, 71, 78];
  return root >= 72 ? [root, root - 5, root - 12] : [root, root + 7, root + 12];
}
