import { ASDResult, RiskLevel } from '../../types';

const getRiskLevel = (score: number): RiskLevel => {
  if (score < 20) return 'Low';
  if (score < 40) return 'Medium';
  return 'High';
};

export const analyzeASD = (
  answers: number[]
): Omit<ASDResult, 'aiExplanation'> => {
  const totalScore = answers.reduce((sum, weight) => sum + weight, 0);
  const riskLevel = getRiskLevel(totalScore);

  const behavioralSummary: string[] = [];

  if (totalScore < 20) {
    behavioralSummary.push('Social comfort and interaction appear typical for the age group');
    behavioralSummary.push('Communication patterns are within the expected range');
  } else if (totalScore < 40) {
    behavioralSummary.push('Some social situations may be challenging or uncomfortable');
    behavioralSummary.push('Your child may benefit from structured social activities');
    if (answers[3] >= 3) behavioralSummary.push('Routine changes may cause some distress');
    if (answers[5] >= 3) behavioralSummary.push('Some repetitive behavior patterns observed');
  } else {
    behavioralSummary.push('May prefer limited or structured social interaction');
    behavioralSummary.push('Shows some repetitive behavior or interest patterns');
    if (answers[0] >= 3) behavioralSummary.push('Eye contact during conversation may be uncomfortable');
    if (answers[7] >= 3) behavioralSummary.push('Sensitivity to sensory inputs (sounds, textures) is notable');
    if (answers[2] >= 3) behavioralSummary.push('Limited engagement in imaginative or pretend play');
  }

  return {
    disorder: 'asd',
    riskLevel,
    score: totalScore,
    answers,
    behavioralSummary,
    date: new Date().toISOString(),
  };
};
