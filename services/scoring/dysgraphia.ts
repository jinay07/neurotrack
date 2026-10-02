import { DysgraphiaResult, RiskLevel } from '../../types';

const getRiskLevel = (riskScore: number): RiskLevel => {
  if (riskScore < 35) return 'Low';
  if (riskScore < 65) return 'Medium';
  return 'High';
};

export const analyzeDysgraphia = (
  predictionText: string, 
  probabilityText: string, 
  localImageBase64?: string,
  imageUrl?: string
): Omit<DysgraphiaResult, 'aiExplanation'> => {
  // probabilityText e.g., "Model-estimated dysgraphia probability: 85.0%"
  const probMatch = probabilityText.match(/([\d.]+)%/);
  let probability = 0;
  if (probMatch && probMatch[1]) {
    probability = parseFloat(probMatch[1]);
  }
  
  // In the app, a higher score means better handwriting (closer to 100).
  // So if probability of dysgraphia is 85%, score is 15.
  const overallScore = Math.round(100 - probability);
  
  const issues: string[] = [];
  if (probability >= 50) {
    issues.push(`The model detected dysgraphic patterns with a ${probability.toFixed(1)}% probability.`);
  } else {
    issues.push('No significant dysgraphic patterns were detected by the AI.');
  }

  const riskLevel = getRiskLevel(probability);

  return {
    disorder: 'dysgraphia',
    riskLevel,
    score: overallScore,
    issues,
    method: 'upload',
    date: new Date().toISOString(),
    rawPrediction: predictionText,
    rawProbability: probabilityText,
    localImageBase64,
    imageUrl,
  };
};
