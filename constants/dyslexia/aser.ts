// ASER English Word Reading
// Source: docs/dyslexia/English_ASER-2018.pdf
// Document: "Annual Status of Education Report ASER 2018 RURAL — Testing Tool"
// Facilitated by: PRATHAM / ASER Centre
//
// Administration rule (verbatim from PDF):
//   "Ask the child to read any 5 words. at least 4 must be correct."
//
// Word Level achieved: correctCount >= 4 out of 5 administered.
// No timer. No practice items in source. No early-stop rule stated.
// Verified against source on implementation: 2026-09-16

// ─────────────────────────────────────────────────────
// Source Metadata
// ─────────────────────────────────────────────────────
export const ASER_WORD_READING_METADATA = {
  instrument: 'ASER',
  instrumentFullName: 'Annual Status of Education Report',
  organization: 'ASER Centre / Pratham',
  task: 'English Word Reading',
  sourceDocument: 'English_ASER-2018.pdf',
  sourceDocumentPage: 4, // Sample 1 used
  assessmentLanguage: 'English',
  taskVersion: 'aser-english-word-reading-v1',
  formYear: 2018,
  administrationRule: 'Ask the child to read any 5 words. at least 4 must be correct.',
  wordLevelThreshold: 4, // out of 5 administered
  wordsToAdminister: 5,
  ageBand: '6-13',
  disclaimer:
    'NeuroTrack is not endorsed by or affiliated with ASER Centre or Pratham. This activity does not diagnose dyslexia.',
} as const;

// ─────────────────────────────────────────────────────
// Word List — Sample 1, Page 4, English_ASER-2018.pdf
// All words exactly as printed (lowercase)
// ─────────────────────────────────────────────────────
export interface AserWordItem {
  id: string;
  word: string;
  sourcePosition: number; // 1-based position in the Sample 1 list
}

export const ASER_WORD_READING_ITEMS: AserWordItem[] = [
  { id: 'aser_word_01', word: 'run',  sourcePosition: 1 },
  { id: 'aser_word_02', word: 'book', sourcePosition: 2 },
  { id: 'aser_word_03', word: 'cat',  sourcePosition: 3 },
  { id: 'aser_word_04', word: 'tall', sourcePosition: 4 },
  { id: 'aser_word_05', word: 'fan',  sourcePosition: 5 },
  { id: 'aser_word_06', word: 'jump', sourcePosition: 6 },
  { id: 'aser_word_07', word: 'cup',  sourcePosition: 7 },
  { id: 'aser_word_08', word: 'rope', sourcePosition: 8 },
  { id: 'aser_word_09', word: 'bag',  sourcePosition: 9 },
  { id: 'aser_word_10', word: 'nice', sourcePosition: 10 },
];

// ─────────────────────────────────────────────────────
// Scoring Config
// ─────────────────────────────────────────────────────
export const ASER_WORD_READING_CONFIG = {
  wordsToAdminister: 5,
  wordLevelThreshold: 4, // >= 4 correct → achieved
} as const;
