export interface ORFQuestion {
  id: string;
  question: string;
  targetWordIndex?: number; // For EGRA: child must reach this word to be asked the question
  acceptableAnswers?: string[]; // Used for EGRA
  isSubjective?: boolean; // True for Achieve the Core where AI is not judging
}

export interface ORFForm {
  formId: string;
  title: string;
  sourceType: 'EGRA' | 'ACHIEVE_THE_CORE';
  minAge?: number;
  maxAge?: number;
  minGrade?: number;
  maxGrade?: number;
  
  passage: string;
  words: string[]; // pre-split words for rendering
  
  administrationMode: 'TIMED_60S' | 'UNTIMED';
  
  questions: ORFQuestion[];
  
  sourceMetadata: {
    organization: string;
    document: string;
    originalSource?: string;
    licenseNote?: string;
    version: string;
  };
}

const parsePassage = (text: string) => text.trim().split(/\s+/);

export const ORF_FORMS: ORFForm[] = [
  {
    formId: 'egra-english-sample-1',
    title: 'Ama and Kojo',
    sourceType: 'EGRA',
    minAge: 6,
    maxAge: 8,
    passage: "There is no doctor in the village where Ama lives. Father is sick. Ama says that when she grows up she will be a doctor. She will help people who are sick like father. Kojo wants to be a teacher. He will teach boys and girls to be healthy. Father smiles. He is happy with both of his children.",
    words: parsePassage("There is no doctor in the village where Ama lives. Father is sick. Ama says that when she grows up she will be a doctor. She will help people who are sick like father. Kojo wants to be a teacher. He will teach boys and girls to be healthy. Father smiles. He is happy with both of his children."),
    administrationMode: 'TIMED_60S',
    questions: [
      { id: 'q1', question: "Who is sick?", targetWordIndex: 13, acceptableAnswers: ["Father"] },
      { id: 'q2', question: "What does Ama want to be when she grows up?", targetWordIndex: 25, acceptableAnswers: ["A doctor"] },
      { id: 'q3', question: "Why does Ama want to be a doctor?", targetWordIndex: 35, acceptableAnswers: ["To help people", "To help people who are sick"] },
      { id: 'q4', question: "What will Kojo teach boys and girls?", targetWordIndex: 46, acceptableAnswers: ["To be healthy"] },
      { id: 'q5', question: "Why is father happy with his children?", targetWordIndex: 56, acceptableAnswers: ["They want to be doctors", "They want to help people"] }
    ],
    sourceMetadata: {
      organization: 'RTI International',
      document: 'Early Grade Reading Assessment Toolkit, Second Edition (Exhibit 15 standard variant)',
      version: '2.0'
    }
  },
  {
    formId: 'achieve-core-grade-4-5',
    title: 'Little By Little',
    sourceType: 'ACHIEVE_THE_CORE',
    minGrade: 4,
    maxGrade: 5,
    passage: `When Charley awoke one morning, he looked from the window, and saw the ground deeply covered with snow. On the side of the house nearest the kitchen, the snow was piled higher than Charley's head. "We must have a path through this snow," said his father. "I would make one if I had time. But I must be at the office early this morning. Do you think you could make the path, my son?" he asked little Charley. "Why, the snow is higher than my head! How could I ever cut a path through that snow?" "How? Why, by doing it little by little. Suppose you try," said the father, as he left for his office. So Charley got the snow shovel and set to work. He threw up first one shovelful, and then another; but it was slow work. "Little by little, Charley," said his mother. "That snow fell in tiny bits, flake by flake, but you see what a great pile it has made." "Yes, mother, I see," said Charley. "If I throw it away little by little, it will soon be gone." So he worked on. When his father came home to dinner, he was pleased to see the fine path. The next day he gave little Charley a fine blue sled, and on it was painted in yellow letters, "Little by Little."`,
    words: parsePassage(`When Charley awoke one morning, he looked from the window, and saw the ground deeply covered with snow. On the side of the house nearest the kitchen, the snow was piled higher than Charley's head. "We must have a path through this snow," said his father. "I would make one if I had time. But I must be at the office early this morning. Do you think you could make the path, my son?" he asked little Charley. "Why, the snow is higher than my head! How could I ever cut a path through that snow?" "How? Why, by doing it little by little. Suppose you try," said the father, as he left for his office. So Charley got the snow shovel and set to work. He threw up first one shovelful, and then another; but it was slow work. "Little by little, Charley," said his mother. "That snow fell in tiny bits, flake by flake, but you see what a great pile it has made." "Yes, mother, I see," said Charley. "If I throw it away little by little, it will soon be gone." So he worked on. When his father came home to dinner, he was pleased to see the fine path. The next day he gave little Charley a fine blue sled, and on it was painted in yellow letters, "Little by Little."`),
    administrationMode: 'UNTIMED',
    questions: [
      { id: 'q1', question: "Please summarize what occurred in this text.", isSubjective: true },
      { id: 'q2', question: "How does Charley change from the beginning of the story to the end? Please include examples from the text to illustrate his change.", isSubjective: true },
      { id: 'q3', question: "What does the phrase, 'Little by Little,' mean?", isSubjective: true }
    ],
    sourceMetadata: {
      organization: 'Student Achievement Partners / Achieve the Core',
      document: 'Fluency Packet Grades 4–5',
      originalSource: 'Project Gutenberg',
      version: '1.0'
    }
  },
  {
    formId: 'achieve-core-grade-6-8',
    title: 'The Elephant and the Crocodile',
    sourceType: 'ACHIEVE_THE_CORE',
    minGrade: 6,
    maxGrade: 8,
    passage: `An Elephant and a Crocodile were once standing beside a river. They were disputing as to which was the better animal. 'Look at my strength,' said the Elephant. 'I can tear up a tree, roots and all, with my trunk.' 'Ah! But quantity is not quality, and your skin is not nearly so tough as mine,' replied the Crocodile, 'for neither spear, arrow, nor sword can pierce it.' Just as they were coming to blows, a Lion happened to pass. 'Heyday, sirs!' said His Majesty, going up to them, 'let me know the cause of your quarrel.' 'Will you kindly tell us which is the better animal?' cried both at once. 'Certainly,' said the Lion. 'Do you see that soldier's steel helmet on yonder wall?' pointing at the same time across the river. 'Yes!' replied the beasts. 'Well, then,' continued the Lion, 'go and fetch it, and bring it to me, and I shall be able then to decide between you.' Upon hearing this, off they started. The Crocodile, being used to the water, reached the opposite bank of the river first, and was not long in standing beside the wall. Here he waited till the Elephant came up. The latter, seeing at a glance how matters stood, extended his long trunk, and reached the helmet quite easily. They then made their way together back again across the river. The Elephant, anxious to keep up with the Crocodile in the water, forgot that he was carrying the helmet on his back, and a sudden lurch caused the prize to slip off and sink to the bottom. The Crocodile noticed the accident, so down he dived, and brought it up in his capacious mouth. They then returned, and the Crocodile laid the helmet at the Lion's feet. His Majesty took up the helmet, and addressing the Elephant, said: 'You, on account of your size and trunk, were able to reach the prize on the wall but, having lost it, you were unable to recover it. And you,' said the Lion, turning to the Crocodile, 'although unable to reach the helmet, were able to dive for it and save it. You are both wise and clever in your respective ways. Neither is better than the other.' Moral: Every one has his special use in the world.`,
    words: parsePassage(`An Elephant and a Crocodile were once standing beside a river. They were disputing as to which was the better animal. 'Look at my strength,' said the Elephant. 'I can tear up a tree, roots and all, with my trunk.' 'Ah! But quantity is not quality, and your skin is not nearly so tough as mine,' replied the Crocodile, 'for neither spear, arrow, nor sword can pierce it.' Just as they were coming to blows, a Lion happened to pass. 'Heyday, sirs!' said His Majesty, going up to them, 'let me know the cause of your quarrel.' 'Will you kindly tell us which is the better animal?' cried both at once. 'Certainly,' said the Lion. 'Do you see that soldier's steel helmet on yonder wall?' pointing at the same time across the river. 'Yes!' replied the beasts. 'Well, then,' continued the Lion, 'go and fetch it, and bring it to me, and I shall be able then to decide between you.' Upon hearing this, off they started. The Crocodile, being used to the water, reached the opposite bank of the river first, and was not long in standing beside the wall. Here he waited till the Elephant came up. The latter, seeing at a glance how matters stood, extended his long trunk, and reached the helmet quite easily. They then made their way together back again across the river. The Elephant, anxious to keep up with the Crocodile in the water, forgot that he was carrying the helmet on his back, and a sudden lurch caused the prize to slip off and sink to the bottom. The Crocodile noticed the accident, so down he dived, and brought it up in his capacious mouth. They then returned, and the Crocodile laid the helmet at the Lion's feet. His Majesty took up the helmet, and addressing the Elephant, said: 'You, on account of your size and trunk, were able to reach the prize on the wall but, having lost it, you were unable to recover it. And you,' said the Lion, turning to the Crocodile, 'although unable to reach the helmet, were able to dive for it and save it. You are both wise and clever in your respective ways. Neither is better than the other.' Moral: Every one has his special use in the world.`),
    administrationMode: 'UNTIMED',
    questions: [
      { id: 'q1', question: "What does 'latter' mean as it is used in the following sentence: 'Here he waited till the Elephant came up. The latter, seeing at a glance how matters stood, extended his long trunk, and reached the helmet quite easily.'", isSubjective: true },
      { id: 'q2', question: "Explain the moral of the story using your own words. Make sure to include evidence from the text to support your answer.", isSubjective: true }
    ],
    sourceMetadata: {
      organization: 'Student Achievement Partners / Achieve the Core',
      document: 'Fluency Packet Grades 6–8',
      originalSource: 'H. Berkeley Score, Chatterbox, 1905',
      version: '1.0'
    }
  }
];

export const getORFFormForChild = (age: number, grade?: number | null): ORFForm | null => {
  if (age >= 6 && age <= 8) {
    return ORF_FORMS.find(f => f.formId === 'egra-english-sample-1') || null;
  }
  
  if (age >= 9 && age <= 13) {
    if (grade == null) return null;
    
    if (grade >= 4 && grade <= 5) {
      return ORF_FORMS.find(f => f.formId === 'achieve-core-grade-4-5') || null;
    }
    
    if (grade >= 6 && grade <= 8) {
      return ORF_FORMS.find(f => f.formId === 'achieve-core-grade-6-8') || null;
    }
    

    // Fallback if grade is out of 1-8 bound but age is 9-13
    return null;
  }
  
  return null;
};
