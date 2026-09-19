import { UserProfile } from '../types';

export type DyslexiaGuidanceState =
  | 'no_clear_flags'
  | 'follow_up'
  | 'professional_evaluation'
  | 'incomplete';

export type DyslexiaGuidanceReason =
  | 'aser_criterion_not_met'
  | 'egra_early_stop'
  | 'older_comprehension_not_demonstrated'
  | 'reported_literacy_concern'
  | 'repeated_screening_flag';

export interface DyslexiaGuidanceResult {
  state: DyslexiaGuidanceState;
  reasons: DyslexiaGuidanceReason[];
}

export function getDyslexiaGuidance(
  tasks: Record<string, any> | null,
  profile: UserProfile | null
): DyslexiaGuidanceResult {
  if (!tasks || !profile || !profile.age) {
    return { state: 'incomplete', reasons: [] };
  }

  const age = profile.age;

  // 1. Check if complete
  let isComplete = true;
  if (age >= 4 && age <= 5) {
    if (!tasks.phonemicAwarenessInitialSound || !tasks.letterSoundIdentification) isComplete = false;
  } else if (age >= 6 && age <= 8) {
    if (!tasks.letterSoundIdentification || !tasks.aser_word_reading || !tasks.nonwordDecoding || !tasks.oralReadingFluency) isComplete = false;
    if (age >= 7 && !tasks.spelling) isComplete = false;
  } else if (age >= 9 && age <= 13) {
    if (!tasks.aser_word_reading || !tasks.oralReadingFluency) isComplete = false;
    if (age <= 11 && !tasks.spelling) isComplete = false;
  } else {
    // Unsupported age
    isComplete = false;
  }

  if (!isComplete) {
    return { state: 'incomplete', reasons: [] };
  }

  const reasons: DyslexiaGuidanceReason[] = [];

  // 2. Evaluate Objective Current Flags
  
  // ASER Word Reading
  if (tasks.aser_word_reading && tasks.aser_word_reading.criterionMet === false) {
    reasons.push('aser_criterion_not_met');
  }

  // EGRA Early Stops
  if (
    tasks.phonemicAwarenessInitialSound?.earlyStopTriggered === true ||
    tasks.letterSoundIdentification?.earlyStopTriggered === true ||
    tasks.nonwordDecoding?.earlyStopTriggered === true ||
    tasks.oralReadingFluency?.earlyStopTriggered === true
  ) {
    reasons.push('egra_early_stop');
  }

  // Older Comprehension Explicit 'none'
  if (tasks.oralReadingFluency?.comprehensionResponses) {
    const responses = Object.values(tasks.oralReadingFluency.comprehensionResponses);
    if (responses.includes('none')) {
      reasons.push('older_comprehension_not_demonstrated');
    }
  }

  // 3. Evaluate Ongoing Concerns
  // Using the actual PrimaryConcern enum from types which includes 'dyslexia'
  if (profile.primaryConcerns?.includes('dyslexia')) {
    reasons.push('reported_literacy_concern');
  }

  const hasCurrentObjectiveFlag =
    reasons.includes('aser_criterion_not_met') ||
    reasons.includes('egra_early_stop') ||
    reasons.includes('older_comprehension_not_demonstrated');

  const hasExplicitConcern = reasons.includes('reported_literacy_concern');

  // State calculations priority
  if (hasCurrentObjectiveFlag && hasExplicitConcern) {
    return { state: 'professional_evaluation', reasons };
  }

  if (hasCurrentObjectiveFlag || hasExplicitConcern) {
    return { state: 'follow_up', reasons };
  }

  return { state: 'no_clear_flags', reasons };
}
