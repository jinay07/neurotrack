// ASD Questionnaire & Dyslexia Reading Passages

export const ASD_QUESTIONS = [
  {
    id: 1,
    question: 'How comfortable is your child making eye contact during conversations?',
    options: [
      { label: 'Very comfortable, always maintains eye contact', weight: 0 },
      { label: 'Mostly comfortable, occasional avoidance', weight: 1 },
      { label: 'Sometimes uncomfortable, looks away often', weight: 3 },
      { label: 'Frequently avoids eye contact', weight: 5 },
    ],
  },
  {
    id: 2,
    question: 'How does your child respond when someone calls their name?',
    options: [
      { label: 'Responds immediately almost every time', weight: 0 },
      { label: 'Responds most of the time', weight: 1 },
      { label: 'Responds inconsistently', weight: 3 },
      { label: 'Rarely or never responds', weight: 5 },
    ],
  },
  {
    id: 3,
    question: 'Does your child engage in pretend play or imaginative games?',
    options: [
      { label: 'Yes, frequently and enthusiastically', weight: 0 },
      { label: 'Yes, sometimes', weight: 1 },
      { label: 'Rarely engages in pretend play', weight: 3 },
      { label: 'Does not engage in pretend play', weight: 5 },
    ],
  },
  {
    id: 4,
    question: 'How does your child handle changes in daily routine?',
    options: [
      { label: 'Adapts easily to changes', weight: 0 },
      { label: 'Mild discomfort but adapts', weight: 1 },
      { label: 'Gets upset and needs time to adjust', weight: 3 },
      { label: 'Extreme distress with any routine change', weight: 5 },
    ],
  },
  {
    id: 5,
    question: 'Does your child show unusual attachment to specific objects or topics?',
    options: [
      { label: 'No more than other children', weight: 0 },
      { label: 'Mild preference for certain things', weight: 1 },
      { label: 'Strong focus on 1-2 topics/objects', weight: 3 },
      { label: 'Intense, consuming interest in specific things', weight: 5 },
    ],
  },
  {
    id: 6,
    question: 'Does your child repeat movements or behaviors (rocking, hand-flapping, spinning)?',
    options: [
      { label: 'No repetitive behaviors observed', weight: 0 },
      { label: 'Occasionally, especially when excited', weight: 1 },
      { label: 'Frequently throughout the day', weight: 3 },
      { label: 'Almost constantly', weight: 5 },
    ],
  },
  {
    id: 7,
    question: 'How does your child communicate with other children?',
    options: [
      { label: 'Initiates and maintains conversations easily', weight: 0 },
      { label: 'Can communicate but needs prompting', weight: 1 },
      { label: 'Struggles with back-and-forth conversation', weight: 3 },
      { label: 'Rarely initiates or responds to peers', weight: 5 },
    ],
  },
  {
    id: 8,
    question: 'How sensitive is your child to sensory inputs (sounds, textures, lights)?',
    options: [
      { label: 'Normal sensitivity, not an issue', weight: 0 },
      { label: 'A bit sensitive but manageable', weight: 1 },
      { label: 'Significantly bothered by certain sensory inputs', weight: 3 },
      { label: 'Extreme reactions to sensory stimuli', weight: 5 },
    ],
  },
  {
    id: 9,
    question: 'Does your child point at things to share interest with you?',
    options: [
      { label: 'Yes, frequently points to share experiences', weight: 0 },
      { label: 'Sometimes points to share interest', weight: 1 },
      { label: 'Rarely points to share (may point to get something)', weight: 3 },
      { label: 'Does not point to share interest', weight: 5 },
    ],
  },
  {
    id: 10,
    question: 'Does your child use facial expressions and gestures when communicating?',
    options: [
      { label: 'Rich use of expressions and gestures', weight: 0 },
      { label: 'Moderate use of expressions', weight: 1 },
      { label: 'Limited facial expressions or gestures', weight: 3 },
      { label: 'Very flat affect, minimal gestures', weight: 5 },
    ],
  },
  {
    id: 11,
    question: 'How does your child handle social situations with unfamiliar people?',
    options: [
      { label: 'Comfortable and friendly with new people', weight: 0 },
      { label: 'Shy but warms up over time', weight: 1 },
      { label: 'Anxious and avoids unfamiliar people', weight: 3 },
      { label: 'Strong distress around unfamiliar people', weight: 5 },
    ],
  },
  {
    id: 12,
    question: 'Does your child seem to understand other people\'s feelings and emotions?',
    options: [
      { label: 'Yes, shows clear empathy and understanding', weight: 0 },
      { label: 'Sometimes, needs reminders', weight: 1 },
      { label: 'Struggles to understand others\' feelings', weight: 3 },
      { label: 'Rarely notices or responds to others\' emotions', weight: 5 },
    ],
  },
];

// Age-appropriate dyslexia reading passages
export const READING_PASSAGES = {
  young: {
    ageRange: '4-7',
    title: 'The Little Cat',
    text: 'The little cat sat on the mat. The cat was fat and had a hat. The cat can nap on the lap. The cat likes to play and run all day.',
    wordCount: 32,
  },
  middle: {
    ageRange: '8-11',
    title: 'A Sunny Day',
    text: 'It was a bright and sunny day. Tom and his sister went to the park near their house. They played on the swings and ran through the green grass. After playing, they sat under a big tree and shared a sandwich. It was a wonderful day to be outside with family.',
    wordCount: 52,
  },
  older: {
    ageRange: '12-18',
    title: 'The Discovery',
    text: 'Maria had always been curious about science. One afternoon, while conducting an experiment in her school laboratory, she noticed something unexpected happening in her test tube. The liquid had changed color, from clear to a bright shade of blue. She carefully recorded her observations and decided to research the phenomenon further. This moment of discovery sparked a lifelong passion for chemistry.',
    wordCount: 65,
  },
};

// Dyslexia spelling words by age
export const SPELLING_WORDS = {
  young: ['cat', 'sun', 'big', 'run', 'hop', 'sit', 'man', 'top', 'bed', 'cup'],
  middle: ['friend', 'because', 'should', 'people', 'thought', 'enough', 'through', 'brought', 'daughter', 'beautiful'],
  older: ['necessary', 'definitely', 'environment', 'occasionally', 'accommodation', 'embarrass', 'recommend', 'separate', 'independent', 'occurred'],
};
