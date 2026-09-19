export interface SpellingItem {
  id: string;
  target: string;
  options: string[];
  correctAnswer: string;
  audioRef: any;
  carrierSentence: string;
}

export const SPELLING_METADATA = {
  formId: 'cooper_2026_spelling_v1',
  formVersion: 1,
  sourceTitle: 'Assessing text experience in British primary school children: New validated title and author recognition tests',
  sourceYear: 2026,
  sourceMaterial: 'Supplemental Table S3 / original Gorilla task assets',
  license: 'CC BY 4.0',
};

// Ensure exactly 4 practice items
export const SPELLING_PRACTICE_ITEMS: SpellingItem[] = [
  {
    id: 'prac_1',
    target: 'heart',
    options: ['heart', 'hart', 'hert', 'haart'],
    correctAnswer: 'heart',
    audioRef: require('../../assets/audio/dyslexia/spelling/heart.mp3'),
    carrierSentence: 'The heart pumps blood around the body.',
  },
  {
    id: 'prac_2',
    target: 'forward',
    options: ['forward', 'forwood', 'forwurd', 'fourward'],
    correctAnswer: 'forward',
    audioRef: require('../../assets/audio/dyslexia/spelling/forward.mp3'),
    carrierSentence: 'She leaned forward to pet the dog.',
  },
  {
    id: 'prac_3',
    target: 'library',
    options: ['library', 'libary', 'liberry', 'liberary'],
    correctAnswer: 'library',
    audioRef: require('../../assets/audio/dyslexia/spelling/library2.mp3'),
    carrierSentence: 'There were lots of books on the Romans in the school library.',
  },
  {
    id: 'prac_4',
    target: 'difficult',
    options: ['difficult', 'dificult', 'difficalt', 'dificullt'],
    correctAnswer: 'difficult',
    audioRef: require('../../assets/audio/dyslexia/spelling/difficult2.mp3'),
    carrierSentence: 'The maths test was very difficult.',
  }
];

// Ensure exactly 20 scored items with exactly the casings and spaces specified
export const SPELLING_SCORED_ITEMS: SpellingItem[] = [
  {
    id: 'score_1',
    target: 'immediately',
    options: ['immediately', 'imediately', 'immediatly', 'immedietly'],
    correctAnswer: 'immediately',
    audioRef: require('../../assets/audio/dyslexia/spelling/Immediately.mp3'),
    carrierSentence: 'They had to move their car immediately for the ambulance to pass.',
  },
  {
    id: 'score_2',
    target: 'especially',
    options: ['especially', 'expecially', 'espeshly', 'espesially'],
    correctAnswer: 'especially',
    audioRef: require('../../assets/audio/dyslexia/spelling/especially.mp3'),
    carrierSentence: 'The music was written especially for the film.',
  },
  {
    id: 'score_3',
    target: 'guard',
    options: ['guard', 'gaurd', 'gard', 'guarde'],
    correctAnswer: 'guard',
    audioRef: require('../../assets/audio/dyslexia/spelling/guard.mp3'),
    carrierSentence: 'Rob was working as a security guard near the school.',
  },
  {
    id: 'score_4',
    target: 'familiar',
    options: ['familiar', 'familear', 'familier', 'familliar'],
    correctAnswer: 'familiar',
    audioRef: require('../../assets/audio/dyslexia/spelling/familiar.mp3'),
    carrierSentence: 'They were familiar with the area and recognised the buildings.',
  },
  {
    id: 'score_5',
    target: 'soldier',
    options: ['soldier', 'soldjer', 'soldger', 'solger'],
    correctAnswer: 'soldier',
    audioRef: require('../../assets/audio/dyslexia/spelling/soldier.mp3'),
    carrierSentence: "Tim's great grandfather was a soldier in the second world war.",
  },
  {
    id: 'score_6',
    target: 'knowledge',
    options: ['knowledge', 'knowlege', 'knolledge', 'nowledge'],
    correctAnswer: 'knowledge',
    audioRef: require('../../assets/audio/dyslexia/spelling/knowledge.mp3'),
    carrierSentence: 'The farmer had a lot of knowledge about animals.',
  },
  {
    id: 'score_7',
    target: 'necessary',
    options: ['necessary', 'neccesary', 'neccessary', 'nessacery'],
    correctAnswer: 'necessary',
    audioRef: require('../../assets/audio/dyslexia/spelling/necessary.mp3'),
    carrierSentence: 'It is necessary to handle scissors with care.',
  },
  {
    id: 'score_8',
    target: 'restaurant',
    options: ['restaurant', 'resterant', 'resturant', 'restarent'],
    correctAnswer: 'restaurant',
    audioRef: require('../../assets/audio/dyslexia/spelling/restaurant.mp3'),
    carrierSentence: 'Abbey loved the pizza at the local Italian restaurant.',
  },
  {
    id: 'score_9',
    target: 'pressure',
    options: ['pressure', 'presure', 'preshure', 'pressur'],
    correctAnswer: 'pressure',
    audioRef: require('../../assets/audio/dyslexia/spelling/pressure.mp3'),
    carrierSentence: 'Sam felt great pressure to perform well at the concert.',
  },
  {
    id: 'score_10',
    target: 'separate',
    options: ['separate', 'seprate', 'separete', 'separat'],
    correctAnswer: 'separate',
    audioRef: require('../../assets/audio/dyslexia/spelling/separate.mp3'),
    carrierSentence: 'The clean and dirty plates were in separate piles.',
  },
  {
    id: 'score_11',
    target: 'naughty',
    options: ['naughty', 'norty', 'naughtie', 'nauty'],
    correctAnswer: 'naughty',
    audioRef: require('../../assets/audio/dyslexia/spelling/naughty.mp3'),
    carrierSentence: 'The naughty puppy had chewed my shoe.',
  },
  {
    id: 'score_12',
    target: 'persuade',
    options: ['persuade', 'perswade', 'pursuade', 'persuaid'],
    correctAnswer: 'persuade',
    audioRef: require('../../assets/audio/dyslexia/spelling/Persuade.mp3'),
    carrierSentence: 'I tried to persuade my mum to let me stay up late.',
  },
  {
    id: 'score_13',
    target: 'bargain',
    options: ['bargain', 'bargian', 'bargin', 'bargan'],
    correctAnswer: 'bargain',
    audioRef: require('../../assets/audio/dyslexia/spelling/Bargain.mp3'),
    carrierSentence: 'Marie loved to find a bargain when she went shopping.',
  },
  {
    id: 'score_14',
    target: 'achieve',
    options: ['achieve', 'acheive', 'acheeve', 'acheave'],
    correctAnswer: 'achieve',
    audioRef: require('../../assets/audio/dyslexia/spelling/achieve.mp3'),
    carrierSentence: 'I would like to achieve excellent exam results.',
  },
  {
    id: 'score_15',
    target: 'bruise',
    options: ['bruise', 'briuse', 'bruse', 'bruiz'],
    correctAnswer: 'bruise',
    audioRef: require('../../assets/audio/dyslexia/spelling/bruise.mp3'),
    carrierSentence: 'She fell off her bike and had a bruise on her arm.',
  },
  {
    id: 'score_16',
    target: 'definite',
    options: ['definite', 'definate', 'definat', 'definit'],
    correctAnswer: 'definite',
    audioRef: require('../../assets/audio/dyslexia/spelling/definite.mp3'),
    carrierSentence: 'She needed a definite answer by Tuesday.',
  },
  {
    id: 'score_17',
    target: 'privilege',
    options: ['privilege', 'previlege', 'privlege', 'priviledge'],
    correctAnswer: 'privilege',
    audioRef: require('../../assets/audio/dyslexia/spelling/privilege.mp3'),
    carrierSentence: 'It was a massive privilege to watch my team win.',
  },
  {
    id: 'score_18',
    target: 'relevant',
    options: ['relevant', 'relevint', 'relavant', 'relavent'],
    correctAnswer: 'relevant',
    audioRef: require('../../assets/audio/dyslexia/spelling/relevant.mp3'),
    carrierSentence: 'The relevant information was highlighted in the textbook.',
  },
  {
    id: 'score_19',
    target: 'learn',
    options: ['learn', 'lern', 'lurn', 'leern'],
    correctAnswer: 'learn',
    audioRef: require('../../assets/audio/dyslexia/spelling/learn.mp3'),
    carrierSentence: 'Jack wants to learn how to play the piano.',
  },
  {
    id: 'score_20',
    target: 'certain',
    options: ['certain', 'certun', 'sertain', 'certern'],
    correctAnswer: 'certain',
    audioRef: require('../../assets/audio/dyslexia/spelling/certain.mp3'),
    carrierSentence: 'He was certain that he left his wallet on the desk.',
  },
];
