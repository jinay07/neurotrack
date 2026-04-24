import { DysgraphiaResult, RiskLevel } from '../../types';

const getRiskLevel = (score: number): RiskLevel => {
  if (score < 35) return 'Low';
  if (score < 65) return 'Medium';
  return 'High';
};

export const analyzeDysgraphia = (method: 'canvas' | 'upload'): Omit<DysgraphiaResult, 'aiExplanation'> => {
  // Mock analysis — generates realistic varying scores
  const random = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  const letterConsistency = random(40, 90);
  const wordSpacing = random(35, 88);
  const lineAlignment = random(30, 92);
  const overallScore = Math.round((letterConsistency + wordSpacing + lineAlignment) / 3);

  const issues: string[] = [];
  if (letterConsistency < 60) issues.push('Letters are not consistent in size — some appear too large or too small');
  if (wordSpacing < 60) issues.push('Spacing between words is uneven — some words appear too close together');
  if (lineAlignment < 60) issues.push('Writing does not stay aligned on a straight line');
  if (letterConsistency >= 60 && wordSpacing >= 60 && lineAlignment >= 60) {
    issues.push('Good overall writing consistency observed');
  }

  const riskLevel = getRiskLevel(100 - overallScore);

  return {
    disorder: 'dysgraphia',
    riskLevel,
    score: overallScore,
    letterConsistency,
    wordSpacing,
    lineAlignment,
    issues,
    method,
    date: new Date().toISOString(),
  };
};
