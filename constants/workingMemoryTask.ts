import { AgeBand } from './ageBands';

// ── ADHD Working Memory Task Configuration ─────────────────────────────────────
// Visual Sequence Recall / Memory Pads Task
// Age-based configurations.

export interface WorkingMemoryConfig {
  ageBand: AgeBand;
  configVersion: string;
  padCount: number;
  sequenceLength: number;
  measuredRoundCount: number;
  practiceRoundCount: number;
  highlightDurationMs: number;
  gapBetweenHighlightsMs: number;
  countdownDuration: number;
  responseTapDebounceMs: number;
}

const WORKING_MEMORY_CONFIGS: Record<AgeBand, Omit<WorkingMemoryConfig, 'ageBand' | 'configVersion'>> = {
  '6-8': {
    padCount: 5,
    sequenceLength: 2,
    measuredRoundCount: 8,
    practiceRoundCount: 2,
    highlightDurationMs: 850,
    gapBetweenHighlightsMs: 350,
    countdownDuration: 3,
    responseTapDebounceMs: 250,
  },
  '9-11': {
    padCount: 5,
    sequenceLength: 3,
    measuredRoundCount: 8,
    practiceRoundCount: 2,
    highlightDurationMs: 750,
    gapBetweenHighlightsMs: 300,
    countdownDuration: 3,
    responseTapDebounceMs: 250,
  },
  '12-14': {
    padCount: 5,
    sequenceLength: 4,
    measuredRoundCount: 8,
    practiceRoundCount: 2,
    highlightDurationMs: 650,
    gapBetweenHighlightsMs: 250,
    countdownDuration: 3,
    responseTapDebounceMs: 250,
  },
  '15-17': {
    padCount: 5,
    sequenceLength: 5,
    measuredRoundCount: 8,
    practiceRoundCount: 2,
    highlightDurationMs: 600,
    gapBetweenHighlightsMs: 250,
    countdownDuration: 3,
    responseTapDebounceMs: 250,
  },
};

export function getWorkingMemoryConfig(ageBand: AgeBand): WorkingMemoryConfig {
  const config = WORKING_MEMORY_CONFIGS[ageBand];
  return {
    ...config,
    ageBand,
    configVersion: 'working-memory-age-bands-v1',
  };
}

// ── Stimulus Set (Playful Toy World) ─────────────────────────────────────────

export interface MemoryPadDefinition {
  id: string;
  icon: string;
  color: string;
  activeColor: string;
}

export const MEMORY_PADS: MemoryPadDefinition[] = [
  { id: 'pad_cloud', icon: 'cloud', color: '#64D2FF', activeColor: '#CCF0FF' },
  { id: 'pad_kite', icon: 'paper-plane', color: '#FFD966', activeColor: '#FFF2CC' },
  { id: 'pad_leaf', icon: 'leaf', color: '#6BAA7A', activeColor: '#D3E8D8' },
  { id: 'pad_balloon', icon: 'balloon', color: '#FF8A80', activeColor: '#FFD1CC' },
  { id: 'pad_star', icon: 'star', color: '#B39DDB', activeColor: '#E6E0F2' },
];

// ── Trial types ──────────────────────────────────────────────────────────────

export interface WMTapRecord {
  padId: string;
  tapIndex: number;
  tappedAt: number;
  latencyFromResponseStartMs: number;
}

export interface WMRoundRecord {
  roundIndex: number;

  shownSequence: string[];
  responseSequence: string[];

  sequenceLength: number;

  correct: boolean;
  correctPositionCount: number;
  firstErrorIndex: number | null;

  sequenceStartedAt: number;
  responseStartedAt: number | null;
  responseCompletedAt: number | null;

  totalResponseTimeMs: number | null;
  firstTapLatencyMs: number | null;

  responseTaps: WMTapRecord[];
}

export interface WMMetrics {
  totalRounds: number;
  correctSequences: number;
  incorrectSequences: number;
  sequenceAccuracy: number;

  totalPositions: number;
  correctPositions: number;
  positionAccuracy: number;

  meanCorrectPositionsPerRound: number | null;

  meanResponseCompletionTimeMs: number | null;
  medianResponseCompletionTimeMs: number | null;

  meanFirstTapLatencyMs: number | null;

  firstErrorPositionDistribution: Record<number, number>; // index -> count
  longestCorrectSequenceLength: number;
}

// ── Trial sequence generation ────────────────────────────────────────────────

/**
 * Generate a pseudorandom sequence of pad IDs.
 * Prevents immediate duplication (e.g., A -> A) for visual clarity.
 */
export function generateWMSequence(
  length: number,
  padIds: string[]
): string[] {
  const sequence: string[] = [];
  
  for (let i = 0; i < length; i++) {
    let availablePads = padIds;
    if (i > 0) {
      // Prevent immediately repeating the previous pad
      availablePads = padIds.filter(id => id !== sequence[i - 1]);
    }
    const randomPad = availablePads[Math.floor(Math.random() * availablePads.length)];
    sequence.push(randomPad);
  }

  return sequence;
}

/** Generate fixed practice sequences */
export function generateWMPracticeSequences(length: number, practiceCount: number): string[][] {
  const basePractices = [
    ['pad_cloud', 'pad_leaf', 'pad_star', 'pad_kite', 'pad_balloon'],
    ['pad_kite', 'pad_balloon', 'pad_cloud', 'pad_star', 'pad_leaf'],
  ];
  return basePractices.slice(0, practiceCount).map(seq => seq.slice(0, length));
}

// ── Metrics calculation ──────────────────────────────────────────────────────

export function calculateWMMetrics(rounds: WMRoundRecord[]): WMMetrics {
  const totalRounds = rounds.length;
  
  const correctSequences = rounds.filter(r => r.correct).length;
  const incorrectSequences = totalRounds - correctSequences;
  const sequenceAccuracy = totalRounds > 0 ? correctSequences / totalRounds : 0;

  let totalPositions = 0;
  let correctPositions = 0;

  const responseCompletionTimes: number[] = [];
  const firstTapLatencies: number[] = [];
  const firstErrorPositionDistribution: Record<number, number> = {};

  let longestCorrectSequenceLength = 0;

  for (const r of rounds) {
    totalPositions += r.sequenceLength;
    correctPositions += r.correctPositionCount;

    if (r.firstErrorIndex !== null) {
      firstErrorPositionDistribution[r.firstErrorIndex] = (firstErrorPositionDistribution[r.firstErrorIndex] || 0) + 1;
    }

    if (r.totalResponseTimeMs !== null) {
      responseCompletionTimes.push(r.totalResponseTimeMs);
    }
    if (r.firstTapLatencyMs !== null) {
      firstTapLatencies.push(r.firstTapLatencyMs);
    }

    if (r.correct && r.sequenceLength > longestCorrectSequenceLength) {
      longestCorrectSequenceLength = r.sequenceLength;
    }
  }

  const positionAccuracy = totalPositions > 0 ? correctPositions / totalPositions : 0;
  const meanCorrectPositionsPerRound = totalRounds > 0 ? correctPositions / totalRounds : null;

  const meanResponseTime = responseCompletionTimes.length > 0 
    ? responseCompletionTimes.reduce((a, b) => a + b, 0) / responseCompletionTimes.length 
    : null;

  const sortedTimes = [...responseCompletionTimes].sort((a, b) => a - b);
  const medianResponseTime = sortedTimes.length > 0
    ? sortedTimes.length % 2 === 0
      ? (sortedTimes[sortedTimes.length / 2 - 1] + sortedTimes[sortedTimes.length / 2]) / 2
      : sortedTimes[Math.floor(sortedTimes.length / 2)]
    : null;

  const meanFirstTapLatency = firstTapLatencies.length > 0
    ? firstTapLatencies.reduce((a, b) => a + b, 0) / firstTapLatencies.length
    : null;

  return {
    totalRounds,
    correctSequences,
    incorrectSequences,
    sequenceAccuracy: Math.round(sequenceAccuracy * 1000) / 1000,
    
    totalPositions,
    correctPositions,
    positionAccuracy: Math.round(positionAccuracy * 1000) / 1000,
    
    meanCorrectPositionsPerRound: meanCorrectPositionsPerRound !== null ? Math.round(meanCorrectPositionsPerRound * 100) / 100 : null,
    
    meanResponseCompletionTimeMs: meanResponseTime !== null ? Math.round(meanResponseTime) : null,
    medianResponseCompletionTimeMs: medianResponseTime !== null ? Math.round(medianResponseTime) : null,
    
    meanFirstTapLatencyMs: meanFirstTapLatency !== null ? Math.round(meanFirstTapLatency) : null,
    
    firstErrorPositionDistribution,
    longestCorrectSequenceLength,
  };
}
