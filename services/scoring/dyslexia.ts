import { DyslexiaResult, RiskLevel } from '../../types';

const getRiskLevel = (accuracy: number): RiskLevel => {
  if (accuracy >= 75) return 'Low';
  if (accuracy >= 50) return 'Medium';
  return 'High';
};

const compareTexts = (expected: string, spoken: string): { accuracy: number; skipped: number } => {
  const expectedWords = expected.toLowerCase().trim().split(/\s+/);
  const spokenWords = spoken.toLowerCase().trim().split(/\s+/);

  let matched = 0;
  let skipped = 0;

  expectedWords.forEach((word) => {
    if (spokenWords.includes(word)) {
      matched++;
    } else {
      skipped++;
    }
  });

  const accuracy = Math.round((matched / expectedWords.length) * 100);
  return { accuracy, skipped };
};

const compareSpelling = (expected: string[], userAnswers: string[]): number => {
  let correct = 0;
  expected.forEach((word, i) => {
    const answer = (userAnswers[i] || '').toLowerCase().trim();
    if (answer === word.toLowerCase()) correct++;
  });
  return Math.round((correct / expected.length) * 100);
};

export const analyzeDyslexia = (
  transcription: string,
  expectedText: string,
  spellingWords: string[],
  userSpellings: string[]
): Omit<DyslexiaResult, 'aiExplanation'> => {
  const { accuracy: readingAccuracy, skipped: wordsSkipped } = compareTexts(
    expectedText,
    transcription
  );
  const spellingScore = compareSpelling(spellingWords, userSpellings);
  const spellingMistakes = spellingWords.length - Math.round((spellingScore / 100) * spellingWords.length);

  const overallScore = Math.round(readingAccuracy * 0.6 + spellingScore * 0.4);
  const riskLevel = getRiskLevel(overallScore);

  const errorAnalysis: string[] = [];
  if (readingAccuracy < 75) errorAnalysis.push('Difficulty recognizing and reading certain words aloud');
  if (wordsSkipped > 3) errorAnalysis.push(`${wordsSkipped} words were skipped or mispronounced during reading`);
  if (spellingScore < 70) errorAnalysis.push('Frequent spelling errors with common words');
  if (spellingScore < 50) errorAnalysis.push('Significant difficulty with letter-sound associations');
  if (errorAnalysis.length === 0) errorAnalysis.push('Reading and spelling performance within typical range');

  return {
    disorder: 'dyslexia',
    riskLevel,
    score: overallScore,
    readingAccuracy,
    spellingScore,
    wordsSkipped,
    spellingMistakes,
    errorAnalysis,
    date: new Date().toISOString(),
  };
};
