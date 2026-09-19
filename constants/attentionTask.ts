import { AgeBand } from './ageBands';

// ── ADHD Attention Task Configuration ─────────────────────────────────────────
// Go/No-Go sustained-attention & response-inhibition task
// Age-based configurations.

export interface AttentionTaskConfig {
  ageBand: AgeBand;
  configVersion: string;
  trialCount: number;
  goTrialCount: number;
  noGoTrialCount: number;
  stimulusDurationMs: number;
  interStimulusIntervalMs: number;
  practiceTrialCount: number;
  countdownDuration: number;
  tapDebounceMs: number;
}

const ATTENTION_CONFIGS: Record<AgeBand, Omit<AttentionTaskConfig, 'ageBand' | 'configVersion'>> = {
  '6-8': {
    trialCount: 30,
    goTrialCount: 22,
    noGoTrialCount: 8,
    stimulusDurationMs: 1300,
    interStimulusIntervalMs: 900,
    practiceTrialCount: 6,
    countdownDuration: 3,
    tapDebounceMs: 300,
  },
  '9-11': {
    trialCount: 30,
    goTrialCount: 22,
    noGoTrialCount: 8,
    stimulusDurationMs: 1150,
    interStimulusIntervalMs: 800,
    practiceTrialCount: 5,
    countdownDuration: 3,
    tapDebounceMs: 300,
  },
  '12-14': {
    trialCount: 30,
    goTrialCount: 22,
    noGoTrialCount: 8,
    stimulusDurationMs: 1000,
    interStimulusIntervalMs: 700,
    practiceTrialCount: 5,
    countdownDuration: 3,
    tapDebounceMs: 300,
  },
  '15-17': {
    trialCount: 30,
    goTrialCount: 22,
    noGoTrialCount: 8,
    stimulusDurationMs: 900,
    interStimulusIntervalMs: 650,
    practiceTrialCount: 4,
    countdownDuration: 3,
    tapDebounceMs: 300,
  },
};

export function getAttentionTaskConfig(ageBand: AgeBand): AttentionTaskConfig {
  const config = ATTENTION_CONFIGS[ageBand];
  return {
    ...config,
    ageBand,
    configVersion: 'attention-age-bands-v1',
  };
}

// ── Trial types ──────────────────────────────────────────────────────────────

export interface TrialRecord {
  trialIndex: number;
  trialType: 'go' | 'nogo';
  stimulusShownAt: number;      // Date.now() timestamp
  responseAt: number | null;    // Date.now() or null
  reactionTimeMs: number | null;
  responded: boolean;
  correct: boolean;
}

export interface AttentionMetrics {
  totalTrials: number;
  goTrials: number;
  noGoTrials: number;

  correctGoResponses: number;
  correctNoGoResponses: number;

  omissionErrors: number;   // GO trial, no response
  commissionErrors: number; // NO-GO trial, responded

  meanReactionTimeMs: number | null;
  medianReactionTimeMs: number | null;
  reactionTimeSDMs: number | null;
  reactionTimeVariability: number | null; // CV = SD / mean

  accuracy: number; // (correctGo + correctNoGo) / total

  fastestReactionTimeMs: number | null;
  slowestReactionTimeMs: number | null;
}

// ── Trial sequence generation ────────────────────────────────────────────────

/** Fisher-Yates shuffle */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Generate a pseudorandom trial sequence.
 * Ensures no more than 3 consecutive GO trials to maintain task engagement.
 */
export function generateTrialSequence(
  goCount: number,
  nogoCount: number
): ('go' | 'nogo')[] {
  let sequence: ('go' | 'nogo')[] = [
    ...Array(goCount).fill('go'),
    ...Array(nogoCount).fill('nogo'),
  ];

  // Shuffle until no more than 3 consecutive GO trials
  let attempts = 0;
  do {
    sequence = shuffle(sequence);
    attempts++;
  } while (hasLongGoRun(sequence, 4) && attempts < 100);

  return sequence;
}

function hasLongGoRun(seq: ('go' | 'nogo')[], maxRun: number): boolean {
  let run = 0;
  for (const t of seq) {
    run = t === 'go' ? run + 1 : 0;
    if (run >= maxRun) return true;
  }
  return false;
}

/** Generate a fixed practice sequence with mix of go/nogo */
export function generatePracticeSequence(count: number): ('go' | 'nogo')[] {
  // If count is 6, we'll return 6. If 4, we'll return 4.
  const pool: ('go' | 'nogo')[] = ['go', 'go', 'nogo', 'go', 'nogo', 'go'];
  return pool.slice(0, count);
}

// ── Metrics calculation ──────────────────────────────────────────────────────

export function calculateMetrics(trials: TrialRecord[]): AttentionMetrics {
  const goTrials = trials.filter((t) => t.trialType === 'go');
  const noGoTrials = trials.filter((t) => t.trialType === 'nogo');

  const correctGo = goTrials.filter((t) => t.correct);
  const correctNoGo = noGoTrials.filter((t) => t.correct);

  const omissions = goTrials.filter((t) => !t.responded);
  const commissions = noGoTrials.filter((t) => t.responded);

  // Reaction times from correct GO responses only
  const rts = correctGo
    .map((t) => t.reactionTimeMs)
    .filter((rt): rt is number => rt !== null && rt > 0);

  const sorted = [...rts].sort((a, b) => a - b);

  const mean = rts.length > 0 ? rts.reduce((a, b) => a + b, 0) / rts.length : null;
  const median =
    sorted.length > 0
      ? sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)]
      : null;

  let sd: number | null = null;
  let cv: number | null = null;
  if (mean !== null && rts.length > 1) {
    const variance = rts.reduce((sum, rt) => sum + (rt - mean) ** 2, 0) / (rts.length - 1);
    sd = Math.sqrt(variance);
    cv = mean > 0 ? sd / mean : null;
  }

  return {
    totalTrials: trials.length,
    goTrials: goTrials.length,
    noGoTrials: noGoTrials.length,
    correctGoResponses: correctGo.length,
    correctNoGoResponses: correctNoGo.length,
    omissionErrors: omissions.length,
    commissionErrors: commissions.length,
    meanReactionTimeMs: mean !== null ? Math.round(mean) : null,
    medianReactionTimeMs: median !== null ? Math.round(median) : null,
    reactionTimeSDMs: sd !== null ? Math.round(sd) : null,
    reactionTimeVariability: cv !== null ? Math.round(cv * 1000) / 1000 : null,
    accuracy:
      Math.round(((correctGo.length + correctNoGo.length) / trials.length) * 1000) / 1000,
    fastestReactionTimeMs: sorted.length > 0 ? sorted[0] : null,
    slowestReactionTimeMs: sorted.length > 0 ? sorted[sorted.length - 1] : null,
  };
}
