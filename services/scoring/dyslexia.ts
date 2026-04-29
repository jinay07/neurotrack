import { DyslexiaResult, RiskLevel } from '../../types';
import { GEMINI_API_KEY } from '../../gemini.config';

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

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
  const attempted = expected.filter((_, i) => (userAnswers[i] || '').trim().length > 0);
  if (attempted.length === 0) return 0;

  let correct = 0;
  attempted.forEach((word, i) => {
    const answer = (userAnswers[i] || '').toLowerCase().trim().replace(/[^a-z]/g, '');
    const target = word.toLowerCase().trim().replace(/[^a-z]/g, '');
    if (answer === target) correct++;
  });
  return Math.round((correct / attempted.length) * 100);
};

export const analyzeDyslexia = async (
  transcription: string,
  expectedText: string,
  spellingWords: string[],
  userSpellings: string[]
): Promise<Omit<DyslexiaResult, 'aiExplanation'>> => {

  // Filter to only attempted spelling words
  const attemptedPairs = spellingWords
    .map((word, i) => ({ word, answer: userSpellings[i] || '' }))
    .filter(pair => pair.answer.trim().length > 0);

  const prompt = `You are an expert child psychologist and reading specialist. Evaluate the child's reading and spelling performance for dyslexia risk.
  
Expected Reading Text: "${expectedText}"
Child's Spoken Transcription: "${transcription}"

Attempted Spelling Words (only these were answered):
${attemptedPairs.map(p => `  Expected: "${p.word}" → Child typed: "${p.answer}"`).join('\n')}

Analyze the errors, skipped words, mispronunciations, and spelling mistakes.
Calculate:
1. readingAccuracy: (0-100)
2. spellingScore: (0-100)
3. wordsSkipped: count of words missed in reading
4. spellingMistakes: count of incorrect spelling words
5. errorAnalysis: array of short strings describing specific patterns (e.g. "Difficulty with b/d reversal", "Skipped 3 words"). Max 3 items.
6. score: Overall score 0-100 (weighted average)
7. riskLevel: "Low", "Medium", or "High"

Return strictly valid JSON matching this structure exactly without markdown or comments:
{
  "readingAccuracy": number,
  "spellingScore": number,
  "wordsSkipped": number,
  "spellingMistakes": number,
  "errorAnalysis": string[],
  "score": number,
  "riskLevel": "Low" | "Medium" | "High"
}`;

  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini Dyslexia Eval Error:', errorText);
      throw new Error('Failed to evaluate dyslexia using Gemini: ' + response.status);
    }

    const data = await response.json();
    const resultText = data.candidates[0]?.content?.parts[0]?.text;
    if (!resultText) throw new Error('Empty response from Gemini');

    const parsed = JSON.parse(resultText);

    return {
      disorder: 'dyslexia',
      riskLevel: parsed.riskLevel || 'Medium',
      score: parsed.score || 50,
      readingAccuracy: parsed.readingAccuracy || 0,
      spellingScore: parsed.spellingScore || 0,
      wordsSkipped: parsed.wordsSkipped || 0,
      spellingMistakes: parsed.spellingMistakes || 0,
      errorAnalysis: parsed.errorAnalysis || [],
      transcription,
      expectedText,
      date: new Date().toISOString(),
    };
  } catch (err) {
    console.error("Gemini evaluation failed, falling back to manual scoring", err);

    // Fallback logic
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
      transcription,
      expectedText,
      date: new Date().toISOString(),
    };
  }
};
