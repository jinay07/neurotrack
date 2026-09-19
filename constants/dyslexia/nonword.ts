import {
  NONWORD_DECODING_CONFIG as EGRA_CONFIG,
  NONWORD_DECODING_ITEMS as EGRA_ITEMS,
  NONWORD_DECODING_METADATA as EGRA_METADATA,
} from './egra';

export type NonwordPracticeItem = {
  id: string;
  word: string;
  type: 'demo' | 'practice';
  audioRef?: any;
};

export type NonwordProductionItem = {
  id: string;
  word: string;
  row: number;
  column: number;
};

export type NonwordScoringMode = 'egra_cnwpm' | 'caregiver_observed_raw';
export type NonwordTimingMode = 'timed_60s' | 'untimed';

export interface NonwordFormConfig {
  formId: string;
  sourceType: string;
  title: string;
  minAge?: number;
  maxAge?: number;
  minGrade?: number;
  maxGrade?: number;
  
  practiceItems: NonwordPracticeItem[];
  productionItems: NonwordProductionItem[];
  
  timingMode: NonwordTimingMode;
  scoringMode: NonwordScoringMode;
  
  stopIfNoCorrectInFirstRow: boolean;
  firstRowItemCount?: number;
  timeLimitSeconds?: number;
  hesitationTimeoutSeconds?: number;
  
  sourceMetadata: any;
}

// Map the items into a 5-column grid just for layout compatibility with EGRA component
const mapToGrid = (words: string[]): NonwordProductionItem[] => {
  return words.map((word, i) => ({
    id: `nw_g_${i}`,
    word,
    row: Math.floor(i / 5) + 1,
    column: (i % 5) + 1,
  }));
};

export const NONWORD_FORMS: NonwordFormConfig[] = [
  {
    formId: 'egra-tanzania-english-nonword-v1',
    sourceType: 'EGRA',
    title: 'Nonword Decoding (EGRA)',
    minAge: 6,
    maxAge: 8,
    practiceItems: [
      { id: 'nw_prac_demo', word: 'ut', type: 'demo', audioRef: require('../../assets/audio/dyslexia/nonword decoding/ut.mp3') },
      { id: 'nw_prac_1', word: 'dif', type: 'practice', audioRef: require('../../assets/audio/dyslexia/nonword decoding/dif.mp3') },
      { id: 'nw_prac_2', word: 'mab', type: 'practice', audioRef: require('../../assets/audio/dyslexia/nonword decoding/mab.mp3') },
    ],
    productionItems: EGRA_ITEMS,
    timingMode: 'timed_60s',
    scoringMode: 'egra_cnwpm',
    stopIfNoCorrectInFirstRow: EGRA_CONFIG.stopIfNoCorrectInFirstRow,
    firstRowItemCount: EGRA_CONFIG.firstRowItemCount,
    timeLimitSeconds: EGRA_CONFIG.timeLimitSeconds,
    hesitationTimeoutSeconds: EGRA_CONFIG.hesitationTimeoutSeconds,
    sourceMetadata: EGRA_METADATA,
  },
  {
    formId: 'neurotrack_nonword_g45_v1',
    sourceType: 'neurotrack_v1',
    title: 'Nonword Decoding (Grades 4-5)',
    minGrade: 4,
    maxGrade: 5,
    practiceItems: [
      { id: 'nw_prac_g45_1', word: 'zemp', type: 'demo', audioRef: require('../../assets/audio/dyslexia/nonword decoding/zemp.mp3') },
      { id: 'nw_prac_g45_2', word: 'drim', type: 'practice', audioRef: require('../../assets/audio/dyslexia/nonword decoding/drim.mp3') },
      { id: 'nw_prac_g45_3', word: 'navlet', type: 'practice', audioRef: require('../../assets/audio/dyslexia/nonword decoding/navlet.mp3') },
    ],
    productionItems: mapToGrid([
      'vemp', 'drash', 'plim', 'snabe', 'frusp',
      'mavlet', 'nustel', 'nemish', 'lodven', 'fampic',
      'seltan', 'bravon', 'clenish'
    ]),
    timingMode: 'untimed',
    scoringMode: 'caregiver_observed_raw',
    stopIfNoCorrectInFirstRow: false,
    sourceMetadata: {
      organization: 'NeuroTrack',
      framework: 'NeuroTrack V1',
      taskName: 'Nonword Decoding',
      version: '1.0'
    },
  },
  {
    formId: 'neurotrack_nonword_g68_v1',
    sourceType: 'neurotrack_v1',
    title: 'Nonword Decoding (Grades 6-8)',
    minGrade: 6,
    maxGrade: 8,
    practiceItems: [
      { id: 'nw_prac_g68_1', word: 'bremish', type: 'demo', audioRef: require('../../assets/audio/dyslexia/nonword decoding/bremish.mp3') },
      { id: 'nw_prac_g68_2', word: 'plavical', type: 'practice', audioRef: require('../../assets/audio/dyslexia/nonword decoding/plavical.mp3') },
      { id: 'nw_prac_g68_3', word: 'nustation', type: 'practice', audioRef: require('../../assets/audio/dyslexia/nonword decoding/nustation.mp3') },
    ],
    productionItems: mapToGrid([
      'drastel', 'clomance', 'nustive', 'trevance', 'glostic',
      'plomable', 'mepical', 'bremative', 'prastical', 'demation',
      'vornalize', 'slemative', 'brastion'
    ]),
    timingMode: 'untimed',
    scoringMode: 'caregiver_observed_raw',
    stopIfNoCorrectInFirstRow: false,
    sourceMetadata: {
      organization: 'NeuroTrack',
      framework: 'NeuroTrack V1',
      taskName: 'Nonword Decoding',
      version: '1.0'
    },
  },
];

export const getNonwordFormConfig = (age: number, grade?: number | null): NonwordFormConfig | null => {
  if (age >= 6 && age <= 8) {
    return NONWORD_FORMS.find(f => f.formId === 'egra-tanzania-english-nonword-v1') || null;
  }
  
  if (age >= 9 && age <= 13) {
    if (grade == null) return null;
    
    if (grade >= 4 && grade <= 5) {
      return NONWORD_FORMS.find(f => f.formId === 'neurotrack_nonword_g45_v1') || null;
    }
    
    if (grade >= 6 && grade <= 8) {
      return NONWORD_FORMS.find(f => f.formId === 'neurotrack_nonword_g68_v1') || null;
    }
    
    return null;
  }
  
  return null;
};
