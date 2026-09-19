export type AgeBand = '6-8' | '9-11' | '12-14' | '15-17';

/**
 * Resolves a raw age to one of the fixed performance task age bands.
 * Does not support ages outside 6-17.
 */
export function getAgeBand(age: number): AgeBand {
  if (age >= 6 && age <= 8) {
    return '6-8';
  }
  if (age >= 9 && age <= 11) {
    return '9-11';
  }
  if (age >= 12 && age <= 14) {
    return '12-14';
  }
  if (age >= 15 && age <= 17) {
    return '15-17';
  }
  
  throw new Error(`Age ${age} is out of bounds for ADHD performance tasks (supported: 6-17).`);
}
