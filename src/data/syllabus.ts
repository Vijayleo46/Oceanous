import type { SubjectName } from '../lib/firebase';

export interface SyllabusTopic {
  topic: string;
  subtopics: string[];
  weightage: 'High' | 'Medium' | 'Standard';
  avgQuestionsInTier1: string;
}

export interface SyllabusSubject {
  id: SubjectName;
  officialTitle: string;
  tier1Questions: number;
  maxMarks: number;
  topics: SyllabusTopic[];
}

export const SSC_CHSL_SYLLABUS: SyllabusSubject[] = [
  {
    id: 'English',
    officialTitle: 'English Language',
    tier1Questions: 25,
    maxMarks: 50,
    topics: [
      {
        topic: 'Spot the Error & Sentence Improvement',
        subtopics: ['Subject-Verb Agreement', 'Conditionals & Inversion', 'Prepositions', 'Modifiers'],
        weightage: 'High',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'Synonyms, Antonyms & Vocabulary',
        subtopics: ['Contextual Synonyms', 'Root-Word Antonyms', 'Spellings'],
        weightage: 'High',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'Idioms, Phrases & One-Word Substitution',
        subtopics: ['Common Idioms', 'One-Word Substitutes', 'Phrasal Verbs'],
        weightage: 'High',
        avgQuestionsInTier1: '4 Qs',
      },
      {
        topic: 'Active/Passive Voice & Direct/Indirect Narration',
        subtopics: ['Voice Conversion', 'Reported Speech', 'Imperative & Interrogative Sentences'],
        weightage: 'Medium',
        avgQuestionsInTier1: '3–4 Qs',
      },
      {
        topic: 'Cloze Test & Para Jumbles',
        subtopics: ['Cloze Passage Fillers', 'PQRS Sentence Rearrangement'],
        weightage: 'High',
        avgQuestionsInTier1: '6–7 Qs',
      },
    ],
  },
  {
    id: 'Quantitative Aptitude',
    officialTitle: 'Quantitative Aptitude',
    tier1Questions: 25,
    maxMarks: 50,
    topics: [
      {
        topic: 'Trigonometry & Heights/Distances',
        subtopics: ['Identities', 'Complementary Angles', 'Maxima/Minima', 'Angle of Elevation'],
        weightage: 'High',
        avgQuestionsInTier1: '3–4 Qs',
      },
      {
        topic: 'Geometry & Mensuration',
        subtopics: ['Circle Chords & Tangents', 'Triangle Similarity', 'Cylinder, Cone & Sphere'],
        weightage: 'High',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'Algebra & Number System',
        subtopics: ['Reciprocal Powers', 'Symmetric Identities', 'Divisibility (72, 88, 99)', 'Remainders'],
        weightage: 'High',
        avgQuestionsInTier1: '4 Qs',
      },
      {
        topic: 'Percentage, Profit & Loss, SI/CI',
        subtopics: ['Successive Change', 'Marked Price & Discount', 'Compound Interest'],
        weightage: 'High',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'Time & Work, Time/Speed/Distance & Ratio',
        subtopics: ['Efficiency & Pipes', 'Relative Speed', 'Average & Mixture'],
        weightage: 'Medium',
        avgQuestionsInTier1: '4 Qs',
      },
      {
        topic: 'Data Interpretation',
        subtopics: ['Bar Graph', 'Pie Chart', 'Table Comparison'],
        weightage: 'High',
        avgQuestionsInTier1: '3–4 Qs',
      },
    ],
  },
  {
    id: 'Reasoning',
    officialTitle: 'General Intelligence & Reasoning',
    tier1Questions: 25,
    maxMarks: 50,
    topics: [
      {
        topic: 'Analogy & Classification (Number/Word/Letter)',
        subtopics: ['Number Set Triplets', 'Semantic Analogy', 'Odd One Out'],
        weightage: 'High',
        avgQuestionsInTier1: '5–6 Qs',
      },
      {
        topic: 'Number & Alphabetical Series',
        subtopics: ['Double Difference', 'Square/Cube Offset', 'Repeating Letter Patterns'],
        weightage: 'High',
        avgQuestionsInTier1: '3–4 Qs',
      },
      {
        topic: 'Coding-Decoding & Mathematical Operations',
        subtopics: ['Positional Shift', 'Opposite Letter Sums', 'BODMAS Sign Swaps'],
        weightage: 'High',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'Syllogism, Venn Diagrams & Blood Relations',
        subtopics: ['Either-Or Cases', 'Coded Blood Relations', 'Logical Venn Sets'],
        weightage: 'Medium',
        avgQuestionsInTier1: '3–4 Qs',
      },
      {
        topic: 'Non-Verbal & Spatial Reasoning',
        subtopics: ['Mirror/Water Image', 'Paper Folding', 'Embedded Figures', 'Dice & Cube'],
        weightage: 'High',
        avgQuestionsInTier1: '5–6 Qs',
      },
    ],
  },
  {
    id: 'General Awareness',
    officialTitle: 'General Awareness',
    tier1Questions: 25,
    maxMarks: 50,
    topics: [
      {
        topic: 'Static GK & Art/Culture',
        subtopics: ['Classical Dances & Gharana', 'Festivals & Temples', 'Books & Authors'],
        weightage: 'High',
        avgQuestionsInTier1: '5–6 Qs',
      },
      {
        topic: 'Indian Polity & Constitution',
        subtopics: ['Fundamental Rights', 'Articles & Amendments', 'Constitutional Bodies'],
        weightage: 'High',
        avgQuestionsInTier1: '3–4 Qs',
      },
      {
        topic: 'History & Geography',
        subtopics: ['Modern Freedom Struggle', 'Indus & Medieval Dynasties', 'Rivers & Passes'],
        weightage: 'Medium',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'General Science & Economy',
        subtopics: ['Vitamins & Diseases', 'SI Units & Optics', 'RBI Policy & Five-Year Plans'],
        weightage: 'Medium',
        avgQuestionsInTier1: '4–5 Qs',
      },
      {
        topic: 'Current Affairs & Schemes',
        subtopics: ['National Schemes', 'Sports & Awards', 'Summits & Indices'],
        weightage: 'High',
        avgQuestionsInTier1: '5–6 Qs',
      },
    ],
  },
];

export const HIGH_WEIGHTAGE_TOPIC_KEYWORDS = [
  'Trigonometry',
  'Geometry',
  'Algebra',
  'Profit',
  'Percentage',
  'Error',
  'Idiom',
  'Narration',
  'Voice',
  'Analogy',
  'Series',
  'Coding',
  'Syllogism',
  'Polity',
  'Static GK',
  'Art',
];
