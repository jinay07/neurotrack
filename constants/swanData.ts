export type SwanDomain = 'inattention' | 'hyperactivity_impulsivity';

export interface SwanItem {
  id: number;
  domain: SwanDomain;
  text: string;
}

export const SWAN_RESPONSE_OPTIONS = [
  { label: 'Far Below', value: 3 },
  { label: 'Below', value: 2 },
  { label: 'Slightly Below', value: 1 },
  { label: 'Average', value: 0 },
  { label: 'Slightly Above', value: -1 },
  { label: 'Above', value: -2 },
  { label: 'Far Above', value: -3 },
];

export const SWAN_ITEMS: SwanItem[] = [
  // Inattention (Items 1-9)
  { id: 1, domain: 'inattention', text: 'Give close attention to detail and avoid careless mistakes' },
  { id: 2, domain: 'inattention', text: 'Sustain attention on tasks and play activities' },
  { id: 3, domain: 'inattention', text: 'Listen when spoken to directly' },
  { id: 4, domain: 'inattention', text: 'Follow through on instructions and finish schoolwork/chores' },
  { id: 5, domain: 'inattention', text: 'Organize tasks and activities' },
  { id: 6, domain: 'inattention', text: 'Engage in tasks that require sustained mental effort' },
  { id: 7, domain: 'inattention', text: 'Keep track of things necessary for activities' },
  { id: 8, domain: 'inattention', text: 'Ignore extraneous stimuli' },
  { id: 9, domain: 'inattention', text: 'Remember daily activities' },
  
  // Hyperactivity / Impulsivity (Items 10-18)
  { id: 10, domain: 'hyperactivity_impulsivity', text: 'Sit still (control movements of hands/feet or control squirming)' },
  { id: 11, domain: 'hyperactivity_impulsivity', text: 'Stay seated (when required by class rules/social conventions)' },
  { id: 12, domain: 'hyperactivity_impulsivity', text: 'Modulate motor activity (inhibit inappropriate running/climbing)' },
  { id: 13, domain: 'hyperactivity_impulsivity', text: 'Play quietly (keep noise level reasonable)' },
  { id: 14, domain: 'hyperactivity_impulsivity', text: 'Settle down and rest (control constant activity)' },
  { id: 15, domain: 'hyperactivity_impulsivity', text: 'Modulate motor activity (control excess talking)' },
  { id: 16, domain: 'hyperactivity_impulsivity', text: 'Reflect on questions (control blurting out answers)' },
  { id: 17, domain: 'hyperactivity_impulsivity', text: 'Await turn (stand in line and take turns)' },
  { id: 18, domain: 'hyperactivity_impulsivity', text: 'Enter into conversations and games (control interrupting/ intruding)' },
];
