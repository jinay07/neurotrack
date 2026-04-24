import { ADHDResult, RiskLevel } from '../../types';

const getRiskLevel = (score: number): RiskLevel => {
  if (score >= 70) return 'Low';
  if (score >= 45) return 'Medium';
  return 'High';
};

export const analyzeADHD = (
  reactionTimes: number[], // in milliseconds
  missedTaps: number,
  memoryAccuracy: number // 0–100
): Omit<ADHDResult, 'aiExplanation'> => {
  const validTimes = reactionTimes.filter((t) => t > 0 && t < 3000);
  const avgReactionTime =
    validTimes.length > 0
      ? Math.round(validTimes.reduce((a, b) => a + b, 0) / validTimes.length)
      : 1500;

  // Reaction time score: < 400ms = excellent, > 900ms = poor
  const reactionScore = Math.max(
    0,
    Math.min(100, Math.round(100 - ((avgReactionTime - 300) / 700) * 100))
  );
  const missedTapPenalty = missedTaps * 10;
  const attentionScore = Math.round(
    reactionScore * 0.4 + memoryAccuracy * 0.4 - missedTapPenalty * 0.2
  );
  const finalScore = Math.max(0, Math.min(100, attentionScore));

  const riskLevel = getRiskLevel(finalScore);

  const focusInsights: string[] = [];
  if (avgReactionTime > 700) focusInsights.push(`Response time averages ${avgReactionTime}ms — a bit slower than typical for this age`);
  if (missedTaps > 1) focusInsights.push(`${missedTaps} signal(s) were missed — may indicate difficulty maintaining sustained attention`);
  if (memoryAccuracy < 60) focusInsights.push('Difficulty maintaining sequence in working memory tasks');
  if (reactionScore < 50) focusInsights.push('Response time varies significantly across trials, suggesting inconsistent focus');
  if (focusInsights.length === 0) focusInsights.push('Reaction time and memory performance are within the expected range');

  return {
    disorder: 'adhd',
    riskLevel,
    score: finalScore,
    avgReactionTime,
    missedTaps,
    memoryAccuracy,
    focusInsights,
    date: new Date().toISOString(),
  };
};
