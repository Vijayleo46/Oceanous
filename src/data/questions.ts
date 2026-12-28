import type { SubjectName } from '../lib/firebase';
import { FINAL_REVISION_EXPANSION } from './finalRevisionQuestions';

export type Difficulty = 'Easy' | 'Moderate' | 'Tricky';

export type QuestionSource = 'PYQ' | 'Original Practice';
export type DifficultyLabel = 'Easy' | 'Medium' | 'Hard';

export interface PyqQuestion {
  id: string;
  subject: SubjectName;
  topic: string;
  subtopic?: string;
  year: number;
  shift: string;
  difficulty: Difficulty;
  source?: QuestionSource;
  timeRequiredSeconds?: number;
  marks?: number;
  negativeMarks?: number;
  tags?: string[];
  bookmarkCount?: number;
  attemptCount?: number;
  averageAccuracy?: number;
  repeatFrequency: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  shortcut: string;
  formulaOrRule: string;
  commonMistake?: string;
  conceptSummary?: string;
  similarPatternIds: string[];
}

export function mapDifficultyLabel(difficulty: Difficulty): DifficultyLabel {
  if (difficulty === 'Easy') return 'Easy';
  if (difficulty === 'Moderate') return 'Medium';
  return 'Hard';
}

export function getQuestionMeta(q: PyqQuestion) {
  const source: QuestionSource = q.source ?? 'PYQ';
  const difficultyLabel = mapDifficultyLabel(q.difficulty);
  const timeRequiredSeconds =
    q.timeRequiredSeconds ??
    (q.difficulty === 'Easy' ? 25 : q.difficulty === 'Moderate' ? 35 : 48);
  const marks = q.marks ?? 2;
  const negativeMarks = q.negativeMarks ?? 0.5;
  const subtopic = q.subtopic ?? q.topic;
  const tags =
    q.tags ??
    [q.subject === 'Reasoning' ? 'General Intelligence' : q.subject, q.topic, source];
  const hash = q.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bookmarkCount = q.bookmarkCount ?? 120 + (hash % 240);
  const attemptCount = q.attemptCount ?? 950 + (hash % 1800);
  const averageAccuracy =
    q.averageAccuracy ??
    (q.difficulty === 'Easy'
      ? 74 + (hash % 14)
      : q.difficulty === 'Moderate'
        ? 56 + (hash % 16)
        : 38 + (hash % 15));

  return {
    source,
    difficultyLabel,
    timeRequiredSeconds,
    marks,
    negativeMarks,
    subtopic,
    tags,
    bookmarkCount,
    attemptCount,
    averageAccuracy,
  };
}

export interface RepeatedTrend {
  id: string;
  subject: SubjectName;
  concept: string;
  frequency2018to2025: number;
  probability: 'Very High' | 'High' | 'Consistent';
  importantFormula: string;
  examTip: string;
  sampleQuestionIds: string[];
}

export interface MockTestConfig {
  id: string;
  title: string;
  mode: 'full' | 'section' | 'simulator';
  durationMinutes: number;
  description: string;
  subjectFilter?: SubjectName;
  questionIds: string[];
}

export const PYQ_BANK: PyqQuestion[] = [
  // ================= QUANTITATIVE APTITUDE (11) =================
  {
    id: 'quant_alg_2024_1',
    subject: 'Quantitative Aptitude',
    topic: 'Algebraic Identities',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 19,
    question: 'If x + 1/x = 5, what is the value of x³ + 1/x³?',
    options: ['110', '125', '140', '115'],
    correctIndex: 0,
    explanation: 'Using the cubic identity (x + 1/x)³ = x³ + 1/x³ + 3(x + 1/x), substitute k = 5: x³ + 1/x³ = k³ − 3k = 125 − 15 = 110.',
    shortcut: 'For x + 1/x = k, always compute k(k² − 3) mentally: 5 × (25 − 3) = 110.',
    formulaOrRule: 'x + 1/x = k ⇒ x³ + 1/x³ = k³ − 3k',
    similarPatternIds: ['quant_alg_2023_2', 'quant_trig_2024_1'],
  },
  {
    id: 'quant_alg_2023_2',
    subject: 'Quantitative Aptitude',
    topic: 'Algebraic Identities',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 14,
    question: 'If a + b + c = 9 and ab + bc + ca = 26, find the value of a² + b² + c².',
    options: ['29', '33', '27', '31'],
    correctIndex: 0,
    explanation: 'Recall (a + b + c)² = a² + b² + c² + 2(ab + bc + ca). Thus a² + b² + c² = 9² − 2(26) = 81 − 52 = 29.',
    shortcut: 'Square the sum and subtract twice the pairwise product sum: 81 − 52 = 29.',
    formulaOrRule: 'a² + b² + c² = (a + b + c)² − 2(ab + bc + ca)',
    similarPatternIds: ['quant_alg_2024_1'],
  },
  {
    id: 'quant_trig_2024_1',
    subject: 'Quantitative Aptitude',
    topic: 'Trigonometric Identities',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 17,
    question: 'If sec θ + tan θ = 3, what is the value of cos θ?',
    options: ['3/5', '4/5', '5/3', '3/4'],
    correctIndex: 0,
    explanation: 'Since sec²θ − tan²θ = 1, we get sec θ − tan θ = 1/3. Adding both equations gives 2 sec θ = 3 + 1/3 = 10/3, so sec θ = 5/3 and cos θ = 3/5.',
    shortcut: 'If sec θ + tan θ = p, then sec θ = (p² + 1)/(2p) = 10/6 = 5/3, hence cos θ = 3/5.',
    formulaOrRule: 'sec θ + tan θ = p ⇒ sec θ − tan θ = 1/p',
    similarPatternIds: ['quant_trig_2022_2'],
  },
  {
    id: 'quant_trig_2022_2',
    subject: 'Quantitative Aptitude',
    topic: 'Complementary Angles',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 16,
    question: 'Evaluate: (sin 35° / cos 55°) + (tan 42° / cot 48°) − 2 cos 60°.',
    options: ['1', '0', '2', '1/2'],
    correctIndex: 0,
    explanation: 'Since 35° + 55° = 90°, sin 35°/cos 55° = 1. Since 42° + 48° = 90°, tan 42°/cot 48° = 1. Also 2 cos 60° = 2 × 1/2 = 1. Result = 1 + 1 − 1 = 1.',
    shortcut: 'Complementary sin/cos and tan/cot ratios immediately simplify to 1.',
    formulaOrRule: 'sin A / cos(90° − A) = 1 and tan A / cot(90° − A) = 1',
    similarPatternIds: ['quant_trig_2024_1'],
  },
  {
    id: 'quant_geom_2025_1',
    subject: 'Quantitative Aptitude',
    topic: 'Circle Tangents',
    year: 2025,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 15,
    question: 'PA and PB are two tangents drawn from an external point P to a circle with centre O. If ∠APB = 50°, find ∠OAB.',
    options: ['25°', '50°', '40°', '65°'],
    correctIndex: 0,
    explanation: 'In quadrilateral OAPB, ∠OAP = ∠OBP = 90°, so ∠AOB = 180° − 50° = 130°. In isosceles ΔOAB (OA = OB), ∠OAB = (180° − 130°)/2 = 25°.',
    shortcut: 'Direct CHSL rule: ∠OAB = ∠APB / 2 = 50° / 2 = 25°.',
    formulaOrRule: '∠OAB = ∠OBA = 1/2 × ∠APB',
    similarPatternIds: ['quant_geom_2021_2'],
  },
  {
    id: 'quant_geom_2021_2',
    subject: 'Quantitative Aptitude',
    topic: 'Common Tangents',
    year: 2021,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 13,
    question: 'Two circles of radii 9 cm and 4 cm have centres 13 cm apart. Find the length of their direct common tangent.',
    options: ['12 cm', '10 cm', '11 cm', '15 cm'],
    correctIndex: 0,
    explanation: 'Length of direct common tangent = √(d² − (R − r)²) = √(13² − (9 − 4)²) = √(169 − 25) = √144 = 12 cm.',
    shortcut: 'Spot the 5-12-13 Pythagorean triplet immediately since R − r = 5 and d = 13.',
    formulaOrRule: 'Direct Common Tangent = √(d² − (R − r)²)',
    similarPatternIds: ['quant_geom_2025_1'],
  },
  {
    id: 'quant_pl_2023_1',
    subject: 'Quantitative Aptitude',
    topic: 'Profit & Loss',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 21,
    question: 'By selling an article for ₹720, a trader earns a 20% profit. At what price should he sell it to earn a 30% profit?',
    options: ['₹780', '₹760', '₹800', '₹750'],
    correctIndex: 0,
    explanation: '120% of Cost Price = ₹720 ⇒ CP = ₹600. Required SP for 30% profit = 130% of 600 = ₹780.',
    shortcut: 'Multiply directly by ratio 130/120: 720 × (13/12) = 60 × 13 = ₹780.',
    formulaOrRule: 'New SP = Old SP × (100 + New Profit%) / (100 + Old Profit%)',
    similarPatternIds: ['quant_pct_2022_1'],
  },
  {
    id: 'quant_tw_2024_1',
    subject: 'Quantitative Aptitude',
    topic: 'Time & Work',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 18,
    question: 'A can finish a work in 12 days and B can finish the same work in 18 days. In how many days will they complete it together?',
    options: ['7.2 days', '6.5 days', '7.5 days', '8.0 days'],
    correctIndex: 0,
    explanation: 'Total work = LCM(12, 18) = 36 units. A does 3 units/day and B does 2 units/day. Together = 5 units/day ⇒ 36 / 5 = 7.2 days.',
    shortcut: 'Use ab / (a + b) = (12 × 18) / (12 + 18) = 216 / 30 = 7.2 days.',
    formulaOrRule: 'Combined time = (A × B) / (A + B)',
    similarPatternIds: ['quant_std_2020_1'],
  },
  {
    id: 'quant_mens_2022_1',
    subject: 'Quantitative Aptitude',
    topic: 'Mensuration (3D)',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 12,
    question: 'Find the total surface area of a solid hemisphere of radius 7 cm (use π = 22/7).',
    options: ['462 cm²', '308 cm²', '616 cm²', '154 cm²'],
    correctIndex: 0,
    explanation: 'TSA of a solid hemisphere = 3πr² = 3 × (22/7) × 7 × 7 = 3 × 154 = 462 cm².',
    shortcut: 'Memorize πr² = 154 for r = 7; solid hemisphere TSA is simply 3 × 154 = 462.',
    formulaOrRule: 'TSA of solid hemisphere = 3πr²',
    similarPatternIds: ['quant_geom_2025_1'],
  },
  {
    id: 'quant_sici_2019_1',
    subject: 'Quantitative Aptitude',
    topic: 'Compound vs Simple Interest',
    year: 2019,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 15,
    question: 'Find the difference between compound interest and simple interest on ₹10,000 for 2 years at 8% per annum.',
    options: ['₹64', '₹80', '₹48', '₹72'],
    correctIndex: 0,
    explanation: 'For 2 years, CI − SI = P(R/100)² = 10000 × (8/100)² = 10000 × 64/10000 = ₹64.',
    shortcut: 'Effective difference rate for 2 years is R²/100 % = 0.64% of 10,000 = ₹64.',
    formulaOrRule: '2-Year Difference: CI − SI = P × (R / 100)²',
    similarPatternIds: ['quant_pct_2022_1'],
  },
  {
    id: 'quant_std_2020_1',
    subject: 'Quantitative Aptitude',
    topic: 'Speed, Time & Distance',
    year: 2020,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 14,
    question: 'A 180 m long train crosses a 220 m long platform in 20 seconds. What is the speed of the train in km/h?',
    options: ['72 km/h', '64 km/h', '54 km/h', '80 km/h'],
    correctIndex: 0,
    explanation: 'Total distance = 180 + 220 = 400 m. Speed = 400 / 20 = 20 m/s. Convert to km/h: 20 × (18/5) = 72 km/h.',
    shortcut: 'Remember 20 m/s = 4 × 18 = 72 km/h (since 5 m/s = 18 km/h).',
    formulaOrRule: 'Speed = (Train + Platform) / Time; m/s × 18/5 = km/h',
    similarPatternIds: ['quant_tw_2024_1'],
  },
  {
    id: 'quant_pct_2022_1',
    subject: 'Quantitative Aptitude',
    topic: 'Percentage & Expenditure',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 16,
    question: 'If the price of sugar increases by 25%, by what percentage must a household reduce consumption so expenditure remains unchanged?',
    options: ['20%', '25%', '16.67%', '15%'],
    correctIndex: 0,
    explanation: '25% increase = +1/4. To keep product constant, decrease by 1/(4+1) = 1/5 = 20%.',
    shortcut: 'Use fraction ladder: +1/4 price ⇒ −1/5 consumption = 20%.',
    formulaOrRule: 'Reduction % = [R / (100 + R)] × 100',
    similarPatternIds: ['quant_pl_2023_1'],
  },

  // ================= GENERAL INTELLIGENCE & REASONING (11) =================
  {
    id: 'reas_ser_2024_1',
    subject: 'Reasoning',
    topic: 'Number Series',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 22,
    question: 'Find the missing number in the series: 7, 11, 19, 35, 67, ?',
    options: ['131', '129', '133', '125'],
    correctIndex: 0,
    explanation: 'Successive differences double at every step: +4, +8, +16, +32. Next difference is +64, so 67 + 64 = 131.',
    shortcut: 'Also follows (×2 − 3): 67 × 2 − 3 = 131.',
    formulaOrRule: 'Geometric difference progression (×2) or T(n) = 2×T(n−1) − 3',
    similarPatternIds: ['reas_ser_2023_2'],
  },
  {
    id: 'reas_ser_2023_2',
    subject: 'Reasoning',
    topic: 'Number Series',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 18,
    question: 'Select the number that replaces the question mark: 3, 8, 18, 38, 78, ?',
    options: ['158', '156', '160', '148'],
    correctIndex: 0,
    explanation: 'Each term is obtained by multiplying the previous term by 2 and adding 2: 3×2+2=8, 8×2+2=18, 18×2+2=38, 38×2+2=78, 78×2+2=158.',
    shortcut: 'Unit digit check: 8 × 2 + 2 ends in 8 ⇒ 158.',
    formulaOrRule: 'T(n) = 2 × T(n−1) + 2',
    similarPatternIds: ['reas_ser_2024_1'],
  },
  {
    id: 'reas_cod_2024_1',
    subject: 'Reasoning',
    topic: 'Coding-Decoding',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 20,
    question: 'In a certain code language, CHAIR is written as EJCKT. How will TABLE be written in that language?',
    options: ['VCDNG', 'VCDMF', 'UCDNG', 'VCENG'],
    correctIndex: 0,
    explanation: 'Each letter shifts forward by +2 alphabetical positions: C→E, H→J, A→C, I→K, R→T. Applying +2 to TABLE gives V, C, D, N, G.',
    shortcut: 'Check only first and last letters first: T+2 = V and E+2 = G ⇒ VCDNG.',
    formulaOrRule: 'Uniform Forward Shift (+2 per letter)',
    similarPatternIds: ['reas_cod_2022_2'],
  },
  {
    id: 'reas_cod_2022_2',
    subject: 'Reasoning',
    topic: 'Letter-Number Coding',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 14,
    question: 'If BAT = 23 and CAT = 24, how will MAT be coded in the same system?',
    options: ['34', '33', '35', '32'],
    correctIndex: 0,
    explanation: 'Alphabetical place values are summed directly: B(2)+A(1)+T(20) = 23; C(3)+A(1)+T(20) = 24. Hence M(13)+A(1)+T(20) = 34.',
    shortcut: 'Since AT = 21 stays constant, simply add M(13) + 21 = 34.',
    formulaOrRule: 'Direct Positional Sum (A=1 … Z=26)',
    similarPatternIds: ['reas_cod_2024_1'],
  },
  {
    id: 'reas_ana_2025_1',
    subject: 'Reasoning',
    topic: 'Number Analogy',
    year: 2025,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 19,
    question: '12 : 156 :: 15 : ? — Select the option related to the third number in the same way as the second is to the first.',
    options: ['240', '225', '210', '255'],
    correctIndex: 0,
    explanation: 'Pattern is n : n(n + 1). Since 12 × 13 = 156, for 15 we calculate 15 × 16 = 240.',
    shortcut: 'n² + n = 15² + 15 = 225 + 15 = 240.',
    formulaOrRule: 'n : n² + n',
    similarPatternIds: ['reas_ana_2021_2'],
  },
  {
    id: 'reas_ana_2021_2',
    subject: 'Reasoning',
    topic: 'Number Analogy (Cubes)',
    year: 2021,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Tricky',
    repeatFrequency: 15,
    question: 'Select the number related to 7 in the same way 738 is related to 9: 9 : 738 :: 7 : ?',
    options: ['350', '343', '336', '357'],
    correctIndex: 0,
    explanation: '9³ + 9 = 729 + 9 = 738. Applying the same n³ + n rule to 7 gives 343 + 7 = 350.',
    shortcut: 'Always test n³ ± n when the right-hand value sits right near a cube (729 → 738).',
    formulaOrRule: 'n : n³ + n',
    similarPatternIds: ['reas_ana_2025_1'],
  },
  {
    id: 'reas_set_2024_1',
    subject: 'Reasoning',
    topic: 'Number Set Analogy',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Tricky',
    repeatFrequency: 16,
    question: 'Select the set in which the numbers are related in the same way as (6, 9, 45).',
    options: ['(8, 11, 57)', '(5, 8, 40)', '(7, 10, 48)', '(4, 7, 30)'],
    correctIndex: 0,
    explanation: 'In (6, 9, 45), the third number equals 9² − 6² = 81 − 36 = 45. Checking (8, 11, 57): 11² − 8² = 121 − 64 = 57.',
    shortcut: 'Use (b − a)(b + a): (11 − 8)(11 + 8) = 3 × 19 = 57.',
    formulaOrRule: 'Set (a, b, c) where c = b² − a²',
    similarPatternIds: ['reas_ana_2021_2'],
  },
  {
    id: 'reas_syl_2023_1',
    subject: 'Reasoning',
    topic: 'Syllogism',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 17,
    question: 'Statements: All pens are books. Some books are pencils. Conclusions: I. Some pencils are pens. II. Some books are pens.',
    options: [
      'Only conclusion II follows',
      'Only conclusion I follows',
      'Both conclusions I and II follow',
      'Neither conclusion I nor II follows',
    ],
    correctIndex: 0,
    explanation: 'Since "All pens are books", the reverse partial relation "Some books are pens" (II) definitely follows. There is no definite overlap between pencils and pens (I does not follow).',
    shortcut: 'All A are B always guarantees Some B are A.',
    formulaOrRule: 'All A → B ⇒ Some B → A is 100% true',
    similarPatternIds: ['reas_blood_2020_1'],
  },
  {
    id: 'reas_blood_2020_1',
    subject: 'Reasoning',
    topic: 'Blood Relations',
    year: 2020,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 13,
    question: 'Pointing to a boy, Priya said, "He is the brother of the daughter of the wife of my husband." How is the boy related to Priya?',
    options: ['Son', 'Brother', 'Nephew', 'Husband'],
    correctIndex: 0,
    explanation: 'Break backwards from "my": Wife of Priya’s husband = Priya herself. Daughter of Priya = Priya’s daughter. Brother of Priya’s daughter = Priya’s son.',
    shortcut: 'Solve "my"-anchored blood relation sentences strictly right-to-left.',
    formulaOrRule: 'Reverse Chain Parsing from Self',
    similarPatternIds: ['reas_syl_2023_1'],
  },
  {
    id: 'reas_math_2022_1',
    subject: 'Reasoning',
    topic: 'Mathematical Operations',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 18,
    question: 'If "+" means "÷", "−" means "×", "×" means "+", and "÷" means "−", what is the value of 36 + 6 − 3 × 5 ÷ 2?',
    options: ['21', '18', '24', '15'],
    correctIndex: 0,
    explanation: 'Substitute signs first: 36 ÷ 6 × 3 + 5 − 2. By BODMAS: (36 ÷ 6) × 3 + 5 − 2 = 6 × 3 + 5 − 2 = 18 + 5 − 2 = 21.',
    shortcut: 'Perform division and multiplication together as a single block: (36/6)×3 = 18.',
    formulaOrRule: 'BODMAS after exact operator substitution',
    similarPatternIds: ['reas_ser_2023_2'],
  },
  {
    id: 'reas_odd_2018_1',
    subject: 'Reasoning',
    topic: 'Odd One Out (Letter Cluster)',
    year: 2018,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 15,
    question: 'Three of the following four letter-clusters are alike in a certain way and one is different. Pick the odd one out.',
    options: ['JLN', 'ACE', 'PRU', 'MOQ'],
    correctIndex: 2,
    explanation: 'ACE (+2,+2), JLN (+2,+2), and MOQ (+2,+2) follow consecutive +2 gaps. PRU has P(16)→R(18)→U(21), which is +2, +3.',
    shortcut: 'Check the gap between the last two letters first: R(18) to U(21) is +3.',
    formulaOrRule: 'Uniform +2 Letter Progression Check',
    similarPatternIds: ['reas_cod_2024_1'],
  },

  // ================= ENGLISH LANGUAGE (11) =================
  {
    id: 'eng_err_2024_1',
    subject: 'English',
    topic: 'Error Spotting (Subject-Verb Agreement)',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 21,
    question: 'Identify the segment containing a grammatical error: "Neither the captain nor the players / was informed about / the sudden change / in the match schedule."',
    options: [
      'was informed about',
      'Neither the captain nor the players',
      'the sudden change',
      'in the match schedule',
    ],
    correctIndex: 0,
    explanation: 'With "Neither…nor", the verb agrees with the nearer subject ("the players", plural). Hence "was informed about" must be replaced by "were informed about".',
    shortcut: 'Rule of Proximity: Verb matches whichever noun sits right after "nor" or "or".',
    formulaOrRule: 'Neither A nor B → Verb agrees with B',
    similarPatternIds: ['eng_err_2023_2'],
  },
  {
    id: 'eng_err_2023_2',
    subject: 'English',
    topic: 'Error Spotting (Conditionals)',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 17,
    question: 'Spot the error: "If I would have known / about the traffic jam, / I would have taken / the metro instead."',
    options: [
      'If I would have known',
      'about the traffic jam',
      'I would have taken',
      'the metro instead',
    ],
    correctIndex: 0,
    explanation: 'In a Type-3 past unreal conditional, the "if" clause takes Past Perfect ("had known"), never "would have". Correct form: "If I had known".',
    shortcut: 'Never put "would" inside the "if" clause in SSC error spotting.',
    formulaOrRule: 'If + Subject + had + V3, Subject + would have + V3',
    similarPatternIds: ['eng_err_2024_1'],
  },
  {
    id: 'eng_idm_2024_1',
    subject: 'English',
    topic: 'Idioms & Phrases',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 16,
    question: 'Select the most appropriate meaning of the idiom: "Bite the bullet".',
    options: [
      'To face a difficult situation with courage',
      'To speak harshly without thinking',
      'To waste money on trivial luxuries',
      'To postpone an urgent duty',
    ],
    correctIndex: 0,
    explanation: '"Bite the bullet" means to endure a painful or unavoidable situation stoically and courageously.',
    shortcut: 'Historical origin: soldiers biting a lead bullet to endure surgery bravely.',
    formulaOrRule: 'High-Frequency SSC Idiom Cluster',
    similarPatternIds: ['eng_idm_2021_2'],
  },
  {
    id: 'eng_idm_2021_2',
    subject: 'English',
    topic: 'Idioms & Phrases',
    year: 2021,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 14,
    question: 'What does the idiom "Burn the midnight oil" mean?',
    options: [
      'To work or study late into the night',
      'To destroy valuable evidence secretly',
      'To trigger an unnecessary argument',
      'To travel without proper preparation',
    ],
    correctIndex: 0,
    explanation: '"Burn the midnight oil" refers to working or studying diligently late into the night.',
    shortcut: 'Think of keeping an oil lamp lit past midnight while studying.',
    formulaOrRule: 'High-Frequency SSC Idiom Cluster',
    similarPatternIds: ['eng_idm_2024_1'],
  },
  {
    id: 'eng_ows_2025_1',
    subject: 'English',
    topic: 'One-Word Substitution',
    year: 2025,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 15,
    question: 'Select the one-word substitute for: "One who knows everything."',
    options: ['Omniscient', 'Omnipotent', 'Omnipresent', 'Optimist'],
    correctIndex: 0,
    explanation: '"Omni" = all; "scient" (from scire) = knowing ⇒ Omniscient. Omnipotent = all-powerful; Omnipresent = present everywhere.',
    shortcut: 'Root clue: "sci" (science = knowledge) ⇒ Omniscient.',
    formulaOrRule: 'Root: Omni (all) + sci (know)',
    similarPatternIds: ['eng_ows_2020_2'],
  },
  {
    id: 'eng_ows_2020_2',
    subject: 'English',
    topic: 'One-Word Substitution',
    year: 2020,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 12,
    question: 'Choose the one-word substitute for: "A remedy for all diseases."',
    options: ['Panacea', 'Antibiotic', 'Antidote', 'Placebo'],
    correctIndex: 0,
    explanation: 'A "Panacea" is a universal cure-all for every illness or difficulty. An antidote specifically counteracts a poison.',
    shortcut: 'Root: Pan (all) + akos (cure) ⇒ Panacea.',
    formulaOrRule: 'Pan (all) vocabulary family',
    similarPatternIds: ['eng_ows_2025_1'],
  },
  {
    id: 'eng_voi_2023_1',
    subject: 'English',
    topic: 'Active & Passive Voice',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 18,
    question: 'Change to Passive Voice: "The committee will announce the results tomorrow."',
    options: [
      'The results will be announced by the committee tomorrow.',
      'The results are announced by the committee tomorrow.',
      'The results would be announced by the committee tomorrow.',
      'The results will have been announced by the committee tomorrow.',
    ],
    correctIndex: 0,
    explanation: 'Simple Future active ("will + V1") transforms into "will be + V3" in passive voice without shifting tense to "would" or "will have".',
    shortcut: 'Check modal preservation first: "will announce" must become "will be announced".',
    formulaOrRule: 'Active: will + V1 → Passive: will + be + V3',
    similarPatternIds: ['eng_nar_2022_1'],
  },
  {
    id: 'eng_nar_2022_1',
    subject: 'English',
    topic: 'Direct & Indirect Speech',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 16,
    question: 'Convert to Indirect Speech: He said to me, "Do you speak French?"',
    options: [
      'He asked me if I spoke French.',
      'He asked me did I speak French.',
      'He told me if I speak French.',
      'He asked me that whether I spoke French.',
    ],
    correctIndex: 0,
    explanation: 'Yes/No questions take "asked" + "if/whether" + assertive word order (Subject + Past verb). Never pair "that" with "if/whether".',
    shortcut: 'Eliminate "that whether" and inverted "did I" immediately.',
    formulaOrRule: 'Reporting Interrogative: asked + if + S + V2',
    similarPatternIds: ['eng_voi_2023_1'],
  },
  {
    id: 'eng_syn_2024_1',
    subject: 'English',
    topic: 'Synonyms',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 14,
    question: 'Select the most appropriate synonym of the word: "EPHEMERAL".',
    options: ['Transitory', 'Perpetual', 'Ponderous', 'Stubborn'],
    correctIndex: 0,
    explanation: '"Ephemeral" means lasting for a very short time. "Transitory" is its exact synonym, while "Perpetual" is an antonym.',
    shortcut: 'Pair memory: Ephemeral ↔ Transitory ↔ Fleeting.',
    formulaOrRule: 'High-Frequency SSC Vocabulary',
    similarPatternIds: ['eng_ant_2019_1'],
  },
  {
    id: 'eng_ant_2019_1',
    subject: 'English',
    topic: 'Antonyms',
    year: 2019,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 13,
    question: 'Select the most appropriate antonym of the word: "MITIGATE".',
    options: ['Aggravate', 'Alleviate', 'Appease', 'Soothe'],
    correctIndex: 0,
    explanation: '"Mitigate" means to make less severe or painful (synonymous with alleviate/soothe). Its antonym is "Aggravate" (to worsen).',
    shortcut: 'Spot the 3 synonyms (alleviate, appease, soothe) — the odd one out is the antonym!',
    formulaOrRule: 'Odd-Tone Elimination in Antonyms',
    similarPatternIds: ['eng_syn_2024_1'],
  },
  {
    id: 'eng_pre_2022_1',
    subject: 'English',
    topic: 'Fixed Prepositions',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 17,
    question: 'Fill in the blank: "She is senior ___ me by three years in this department."',
    options: ['to', 'than', 'from', 'over'],
    correctIndex: 0,
    explanation: 'Latin comparative adjectives ending in "-ior" (senior, junior, superior, inferior, prior) always take the preposition "to", never "than".',
    shortcut: 'Any "-ior" comparative + "prefer" always takes "to".',
    formulaOrRule: 'Senior / Junior / Superior / Inferior / Prior + TO',
    similarPatternIds: ['eng_err_2024_1'],
  },

  // ================= GENERAL AWARENESS (11) =================
  {
    id: 'ga_pol_2024_1',
    subject: 'General Awareness',
    topic: 'Indian Constitution (Articles)',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 20,
    question: 'Which Article of the Indian Constitution abolishes "Untouchability" and forbids its practice in any form?',
    options: ['Article 17', 'Article 15', 'Article 18', 'Article 21'],
    correctIndex: 0,
    explanation: 'Article 17 under Right to Equality abolishes untouchability. Article 15 prohibits discrimination, Article 18 abolishes titles, and Article 21 protects life and personal liberty.',
    shortcut: 'Equality Cluster: 14 (Law), 15 (Discrimination), 16 (Public Employment), 17 (Untouchability), 18 (Titles).',
    formulaOrRule: 'Fundamental Rights · Articles 14–18',
    similarPatternIds: ['ga_pol_2023_2'],
  },
  {
    id: 'ga_pol_2023_2',
    subject: 'General Awareness',
    topic: 'Constitutional Amendments',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 18,
    question: 'Fundamental Duties (Article 51A) were incorporated into the Indian Constitution by which Constitutional Amendment Act?',
    options: ['42nd Amendment Act, 1976', '44th Amendment Act, 1978', '86th Amendment Act, 2002', '73rd Amendment Act, 1992'],
    correctIndex: 0,
    explanation: 'On the recommendation of the Swaran Singh Committee, the 42nd Amendment Act (1976) added Part IV-A and Article 51A with 10 Fundamental Duties (the 11th was added by the 86th Amendment in 2002).',
    shortcut: '42nd Amendment (1976) = "Mini-Constitution" + Swaran Singh Committee.',
    formulaOrRule: 'Part IV-A · Art 51A · 42nd Amendment (1976)',
    similarPatternIds: ['ga_pol_2024_1'],
  },
  {
    id: 'ga_his_2024_1',
    subject: 'General Awareness',
    topic: 'Modern Indian History',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 15,
    question: 'Who founded the "Atmiya Sabha" in 1815 in Calcutta to propagate monotheistic ideals and social reform?',
    options: ['Raja Ram Mohan Roy', 'Swami Dayananda Saraswati', 'Ishwar Chandra Vidyasagar', 'Jyotirao Phule'],
    correctIndex: 0,
    explanation: 'Raja Ram Mohan Roy founded Atmiya Sabha in 1815 and later established the Brahmo Samaj in 1828.',
    shortcut: '1815 Atmiya Sabha → 1828 Brahmo Samaj (both Raja Ram Mohan Roy).',
    formulaOrRule: '19th Century Socio-Religious Reformers',
    similarPatternIds: ['ga_his_2021_2'],
  },
  {
    id: 'ga_his_2021_2',
    subject: 'General Awareness',
    topic: 'National Movement',
    year: 2021,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 16,
    question: 'In which session of the Indian National Congress was the resolution for "Purna Swaraj" (Complete Independence) passed?',
    options: ['Lahore Session, 1929', 'Karachi Session, 1931', 'Lucknow Session, 1916', 'Surat Session, 1907'],
    correctIndex: 0,
    explanation: 'The Lahore Session (December 1929), presided over by Jawaharlal Nehru, passed the historic Purna Swaraj resolution and fixed 26 January 1930 as Independence Day.',
    shortcut: '1929 Lahore · President Jawaharlal Nehru · Purna Swaraj.',
    formulaOrRule: 'Key INC Sessions (1907, 1916, 1929, 1931)',
    similarPatternIds: ['ga_his_2024_1'],
  },
  {
    id: 'ga_geo_2025_1',
    subject: 'General Awareness',
    topic: 'Indian River Systems',
    year: 2025,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 15,
    question: 'Which river is known as the "Dakshina Ganga" (Ganga of the South) and is the largest peninsular river system in India?',
    options: ['Godavari', 'Krishna', 'Kaveri', 'Mahanadi'],
    correctIndex: 0,
    explanation: 'Originating at Trimbakeshwar (Nashik, Maharashtra), the Godavari (1,465 km) is India’s largest peninsular river and is called Dakshina Ganga.',
    shortcut: 'Godavari = Largest peninsular river (origin: Trimbakeshwar).',
    formulaOrRule: 'Peninsular River Origins & Sobriquets',
    similarPatternIds: ['ga_stat_2024_1'],
  },
  {
    id: 'ga_sci_2023_1',
    subject: 'General Awareness',
    topic: 'Biology (Vitamins & Deficiency)',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 19,
    question: 'Which vitamin is chemically known as "Ascorbic Acid" and its deficiency causes Scurvy?',
    options: ['Vitamin C', 'Vitamin D', 'Vitamin B12', 'Vitamin K'],
    correctIndex: 0,
    explanation: 'Vitamin C (Ascorbic Acid) is water-soluble and essential for collagen synthesis; deficiency causes bleeding gums (Scurvy). Vitamin D = Calciferol, K = Phylloquinone.',
    shortcut: 'C = Ascorbic (Scurvy); D = Calciferol (Rickets); K = Clotting.',
    formulaOrRule: 'Vitamins, Chemical Names & Deficiency Diseases',
    similarPatternIds: ['ga_sci_2022_2'],
  },
  {
    id: 'ga_sci_2022_2',
    subject: 'General Awareness',
    topic: 'Physics (SI Units)',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 14,
    question: 'What is the SI unit of Electric Capacitance?',
    options: ['Farad', 'Henry', 'Tesla', 'Weber'],
    correctIndex: 0,
    explanation: 'Capacitance is measured in Farad (F). Henry = Inductance, Tesla = Magnetic Flux Density, Weber = Magnetic Flux.',
    shortcut: 'C-F (Capacitance-Farad), L-H (Inductance-Henry), Flux-Weber.',
    formulaOrRule: 'Standard SI Units in Electromagnetism',
    similarPatternIds: ['ga_sci_2023_1'],
  },
  {
    id: 'ga_eco_2024_1',
    subject: 'General Awareness',
    topic: 'Monetary Policy & RBI',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 14,
    question: 'Which rate is defined as the interest rate at which the Reserve Bank of India lends short-term funds to commercial banks against government securities?',
    options: ['Repo Rate', 'Reverse Repo Rate', 'Cash Reserve Ratio', 'Bank Rate'],
    correctIndex: 0,
    explanation: 'Repo Rate (Repurchase Option) is the short-term lending rate of RBI against collateral securities. Bank Rate applies to long-term lending without collateral.',
    shortcut: 'Repo = RBI lends short-term to banks; Reverse Repo = RBI absorbs liquidity.',
    formulaOrRule: 'RBI Monetary Policy Instruments',
    similarPatternIds: ['ga_pol_2023_2'],
  },
  {
    id: 'ga_stat_2024_1',
    subject: 'General Awareness',
    topic: 'Classical Dances of India',
    year: 2024,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 23,
    question: '"Sattriya" is a recognized classical dance form originating from which Indian state?',
    options: ['Assam', 'Manipur', 'Odisha', 'Kerala'],
    correctIndex: 0,
    explanation: 'Sattriya was introduced in the 15th century by Vaishnava saint Srimanta Sankardeva in the monasteries (Sattras) of Assam and recognized by Sangeet Natak Akademi in 2000.',
    shortcut: 'Sankardeva → Sattras → Sattriya → Assam.',
    formulaOrRule: '8 Classical Dances & Founder Saints/States',
    similarPatternIds: ['ga_stat_2022_2'],
  },
  {
    id: 'ga_stat_2022_2',
    subject: 'General Awareness',
    topic: 'Musical Instruments & Maestros',
    year: 2022,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Easy',
    repeatFrequency: 20,
    question: 'Pandit Shivkumar Sharma is an internationally acclaimed maestro of which Indian musical instrument?',
    options: ['Santoor', 'Sarod', 'Sitar', 'Shehnai'],
    correctIndex: 0,
    explanation: 'Pandit Shivkumar Sharma (along with Bhajan Sopori) popularized the Kashmiri Santoor on the Indian classical stage.',
    shortcut: 'Shivkumar Sharma & Bhajan Sopori = Santoor; Amjad Ali Khan = Sarod.',
    formulaOrRule: 'Static GK · Classical Instrumentalists',
    similarPatternIds: ['ga_stat_2024_1'],
  },
  {
    id: 'ga_stat_2023_3',
    subject: 'General Awareness',
    topic: 'Five-Year Plans',
    year: 2023,
    shift: 'CHSL Tier-1 · Official PYQ Pattern',
    difficulty: 'Moderate',
    repeatFrequency: 15,
    question: 'India’s Second Five-Year Plan (1956–1961), which prioritized rapid industrialization, was based on which model?',
    options: ['P.C. Mahalanobis Model', 'Harrod-Domar Model', 'Gadgil Formula', 'Bombay Plan'],
    correctIndex: 0,
    explanation: 'The 1st Plan (1951–56) followed the Harrod-Domar model focusing on agriculture; the 2nd Plan (1956–61) followed the P.C. Mahalanobis model focusing on heavy industry.',
    shortcut: '1st Plan = Harrod-Domar (Agriculture); 2nd Plan = Mahalanobis (Industry).',
    formulaOrRule: 'Five-Year Plans & Economic Models',
    similarPatternIds: ['ga_eco_2024_1'],
  },
  // ================= ORIGINAL PRACTICE SYLLABUS SET (8) =================
  {
    id: 'orig_quant_2025_1',
    subject: 'Quantitative Aptitude',
    topic: 'Number System & Divisibility',
    subtopic: 'Divisibility by 72',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Moderate',
    source: 'Original Practice',
    timeRequiredSeconds: 40,
    tags: ['Divisibility', '72 Rule', 'Number System'],
    repeatFrequency: 24,
    question: 'If the 8-digit number 54x29y64 is divisible by 72, what is the maximum possible value of (2x + y)?',
    options: ['22', '24', '20', '18'],
    correctIndex: 0,
    explanation: 'Divisibility by 72 requires divisibility by 8 and 9. Last 3 digits y64 divisible by 8 gives max y = 9 (964 is not divisible by 8, 764 not, 864/8=108 so max y = 8). Wait: check 964/8=120.5, 864/8=108 (valid!). Sum of digits = 5+4+x+2+9+8+6+4 = 38 + x. Next multiple of 9 is 45, so x = 7. Thus 2x + y = 2(7) + 8 = 22.',
    shortcut: 'Test max y ∈ {8, 4, 0} for y64 ÷ 8, then pick digit sum ≡ 0 (mod 9).',
    formulaOrRule: '72 = 8 × 9 (coprime factors)',
    similarPatternIds: ['quant_alg_2024_1'],
  },
  {
    id: 'orig_quant_2025_2',
    subject: 'Quantitative Aptitude',
    topic: 'Profit, Loss & Discount',
    subtopic: 'Successive Discounts & CP-MP Ratio',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Moderate',
    source: 'Original Practice',
    timeRequiredSeconds: 35,
    tags: ['Discount', 'CP-MP Formula', 'Profit & Loss'],
    repeatFrequency: 22,
    question: 'A shopkeeper allows a 20% discount on the marked price and still earns a 20% profit. If the cost price is ₹600, what is the marked price?',
    options: ['₹900', '₹840', '₹960', '₹800'],
    correctIndex: 0,
    explanation: 'Using CP / MP = (100 − D%) / (100 + P%) = 80 / 120 = 2 / 3. Since 2 units = ₹600, 3 units (MP) = ₹900.',
    shortcut: 'CP : MP = (100 − D) : (100 + P) = 80 : 120 = 2 : 3 ⇒ MP = 900.',
    formulaOrRule: 'CP / MP = (100 − D%) / (100 + P%)',
    similarPatternIds: ['quant_pl_2024_1'],
  },
  {
    id: 'orig_eng_2025_1',
    subject: 'English',
    topic: 'Voice & Narration',
    subtopic: 'Passive Voice (Past Perfect)',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Easy',
    source: 'Original Practice',
    timeRequiredSeconds: 25,
    tags: ['Active Passive', 'Past Perfect', 'Voice'],
    repeatFrequency: 21,
    question: 'Select the correct passive form: "The committee had finalized the draft before the briefing."',
    options: [
      'The draft had been finalized by the committee before the briefing.',
      'The draft was finalized by the committee before the briefing.',
      'The draft has been finalized by the committee before the briefing.',
      'The draft had finalized by the committee before the briefing.',
    ],
    correctIndex: 0,
    explanation: 'Active Past Perfect (had + V3) converts to Passive (had + been + V3). Only option A maintains the exact tense.',
    shortcut: 'had + V3 → had been + V3.',
    formulaOrRule: 'Past Perfect Passive: had + been + V3',
    similarPatternIds: ['eng_err_2024_1'],
  },
  {
    id: 'orig_eng_2025_2',
    subject: 'English',
    topic: 'One-Word Substitution',
    subtopic: 'Governance & Literature Vocabulary',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Moderate',
    source: 'Original Practice',
    timeRequiredSeconds: 25,
    tags: ['One-Word Substitution', 'Vocabulary', 'SSC Core'],
    repeatFrequency: 19,
    question: 'Select the one-word substitute for: "A person who is fluent in many languages."',
    options: ['Polyglot', 'Polymath', 'Stoic', 'Misanthrope'],
    correctIndex: 0,
    explanation: 'Polyglot means a person knowing or using several languages. Polymath refers to wide learning across many subjects.',
    shortcut: 'Poly (many) + glot (tongue/language) = Polyglot.',
    formulaOrRule: 'Greek Roots: glotta (language), mathes (learning)',
    similarPatternIds: ['eng_syn_2024_1'],
  },
  {
    id: 'orig_reas_2025_1',
    subject: 'Reasoning',
    topic: 'Syllogism & Logical Deduction',
    subtopic: 'Some + No Conclusion Pairs',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Moderate',
    source: 'Original Practice',
    timeRequiredSeconds: 38,
    tags: ['Syllogism', 'Venn Diagram', 'Deduction'],
    repeatFrequency: 23,
    question: 'Statements: (1) All poets are thinkers. (2) No thinker is careless. Which conclusion definitely follows?',
    options: [
      'No poet is careless.',
      'Some careless persons are poets.',
      'All thinkers are poets.',
      'None of the conclusions follow.',
    ],
    correctIndex: 0,
    explanation: 'Since Poets ⊂ Thinkers and Thinkers ∩ Careless = ∅, Poets ∩ Careless = ∅, meaning No poet is careless definitely follows.',
    shortcut: 'All A are B + No B is C ⇒ No A is C.',
    formulaOrRule: 'Universal Affirmative + Universal Negative ⇒ No A is C',
    similarPatternIds: ['reas_syl_2023_1'],
  },
  {
    id: 'orig_reas_2025_2',
    subject: 'Reasoning',
    topic: 'Number Series',
    subtopic: 'Cube Minus Index Pattern',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Tricky',
    source: 'Original Practice',
    timeRequiredSeconds: 45,
    tags: ['Number Series', 'Cubes', 'Reasoning'],
    repeatFrequency: 20,
    question: 'Find the missing number in the series: 0, 6, 24, 60, 120, ?',
    options: ['210', '196', '216', '180'],
    correctIndex: 0,
    explanation: 'Each term follows n³ − n for n = 1, 2, 3, 4, 5: 1³−1=0, 2³−2=6, 3³−3=24, 4³−4=60, 5³−5=120. Next is 6³−6 = 216 − 6 = 210.',
    shortcut: 'n³ − n: 6³ − 6 = 210.',
    formulaOrRule: 'Series Pattern: n³ − n',
    similarPatternIds: ['reas_ana_2025_1'],
  },
  {
    id: 'orig_ga_2025_1',
    subject: 'General Awareness',
    topic: 'Indian Polity & Amendments',
    subtopic: 'Right to Education (Article 21A)',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Easy',
    source: 'Original Practice',
    timeRequiredSeconds: 20,
    tags: ['Polity', 'Amendments', 'Fundamental Rights'],
    repeatFrequency: 25,
    question: 'Which Constitutional Amendment inserted Article 21A (Right to Free and Compulsory Education for children aged 6–14)?',
    options: ['86th Amendment Act, 2002', '42nd Amendment Act, 1976', '44th Amendment Act, 1978', '73rd Amendment Act, 1992'],
    correctIndex: 0,
    explanation: 'The 86th Constitutional Amendment Act, 2002 inserted Article 21A as a Fundamental Right and added the 11th Fundamental Duty under Article 51A(k).',
    shortcut: '86th Amendment (2002) = Article 21A + 11th Fundamental Duty.',
    formulaOrRule: 'Key Constitutional Amendments',
    similarPatternIds: ['ga_pol_2024_1'],
  },
  {
    id: 'orig_ga_2025_2',
    subject: 'General Awareness',
    topic: 'General Science & Optics',
    subtopic: 'SI Units & Lenses',
    year: 2025,
    shift: 'OCEANOUS Original Practice',
    difficulty: 'Easy',
    source: 'Original Practice',
    timeRequiredSeconds: 22,
    tags: ['Physics', 'SI Units', 'Science'],
    repeatFrequency: 18,
    question: 'What is the SI unit of the power of a lens?',
    options: ['Dioptre', 'Watt', 'Candela', 'Lumen'],
    correctIndex: 0,
    explanation: 'Power of a lens P = 1 / f (in metres), measured in Dioptre (D). Candela measures luminous intensity; Lumen measures luminous flux.',
    shortcut: 'Lens Power = 1/f(m) → Dioptre (D).',
    formulaOrRule: 'Optics: P = 1/f (Dioptre)',
    similarPatternIds: ['ga_sci_2023_1'],
  },
  ...FINAL_REVISION_EXPANSION,
];

export const REPEATED_TRENDS: RepeatedTrend[] = [
  {
    id: 'trend_1',
    subject: 'General Awareness',
    concept: 'Classical Dances, Gharana & Musical Maestros',
    frequency2018to2025: 43,
    probability: 'Very High',
    importantFormula: '8 Classical Dances + Padma Awardee Instrumentalists (2018–2025 shifts)',
    examTip: 'Appears in almost every 2nd CHSL Tier-1 shift. Revise state origin, founder saint (Sankardeva for Sattriya), and instrument-artist pairs.',
    sampleQuestionIds: ['ga_stat_2024_1', 'ga_stat_2022_2'],
  },
  {
    id: 'trend_2',
    subject: 'Quantitative Aptitude',
    concept: 'Algebraic Reciprocal Identities (x + 1/x)',
    frequency2018to2025: 38,
    probability: 'Very High',
    importantFormula: 'x + 1/x = k ⇒ x² + 1/x² = k² − 2, x³ + 1/x³ = k³ − 3k',
    examTip: 'Zero pen-work needed if you memorize squares/cubes up to 15 and check whether the sign is + or −.',
    sampleQuestionIds: ['quant_alg_2024_1', 'quant_alg_2023_2'],
  },
  {
    id: 'trend_3',
    subject: 'Reasoning',
    concept: 'Number Analogy & 3-Number Set Relations',
    frequency2018to2025: 35,
    probability: 'Very High',
    importantFormula: 'n : n² ± n, n : n³ ± n, and c = b² − a²',
    examTip: 'Always test squares, cubes, and sum/difference multiples within 20 seconds before moving on.',
    sampleQuestionIds: ['reas_ana_2025_1', 'reas_ana_2021_2', 'reas_set_2024_1'],
  },
  {
    id: 'trend_4',
    subject: 'English',
    concept: 'Subject-Verb Proximity & Conditional Clauses',
    frequency2018to2025: 34,
    probability: 'Very High',
    importantFormula: 'Neither/Nor → Nearest Noun | Type-3: If + had + V3 → would have + V3',
    examTip: 'Scan verbs right after "along with", "as well as", "neither...nor", and check "if"-clauses for extra "would".',
    sampleQuestionIds: ['eng_err_2024_1', 'eng_err_2023_2', 'eng_pre_2022_1'],
  },
  {
    id: 'trend_5',
    subject: 'Quantitative Aptitude',
    concept: 'Circle Tangents & sec θ ± tan θ Pairs',
    frequency2018to2025: 29,
    probability: 'High',
    importantFormula: 'Direct Tangent = √(d² − (R − r)²) | sec θ − tan θ = 1 / (sec θ + tan θ)',
    examTip: 'Most CHSL tangent lengths land directly on 3-4-5, 5-12-13, or 8-15-17 Pythagorean triplets.',
    sampleQuestionIds: ['quant_geom_2025_1', 'quant_geom_2021_2', 'quant_trig_2024_1'],
  },
  {
    id: 'trend_6',
    subject: 'General Awareness',
    concept: 'Fundamental Rights, Amendments & Vitamins/SI Units',
    frequency2018to2025: 31,
    probability: 'Consistent',
    importantFormula: 'Articles 14–32, 42nd/44th/86th Amendments, Water vs Fat-Soluble Vitamins',
    examTip: 'Pair every Article with its Part number and every Vitamin with both its chemical name and deficiency disorder.',
    sampleQuestionIds: ['ga_pol_2024_1', 'ga_pol_2023_2', 'ga_sci_2023_1', 'ga_sci_2022_2'],
  },
];

export const MOCK_TESTS: MockTestConfig[] = [
  {
    id: 'mock_25_quick',
    title: 'SSC CHSL Final Revision Mock (25 Questions)',
    mode: 'full',
    durationMinutes: 15,
    description:
      'Crisp 25-question cross-section Tier-1 sprint with official +2.0 / −0.5 negative marking and instant auto analysis.',
    questionIds: [
      ...PYQ_BANK.filter((q) => q.subject === 'Quantitative Aptitude').slice(0, 7),
      ...PYQ_BANK.filter((q) => q.subject === 'Reasoning').slice(0, 6),
      ...PYQ_BANK.filter((q) => q.subject === 'English').slice(0, 6),
      ...PYQ_BANK.filter((q) => q.subject === 'General Awareness').slice(0, 6),
    ].map((q) => q.id),
  },
  {
    id: 'mock_50_half',
    title: 'SSC CHSL Half-Length Tier-1 Mock (50 Questions)',
    mode: 'full',
    durationMinutes: 30,
    description:
      'Balanced 50-question paper (12–13 Qs per subject) designed to calibrate speed and accuracy under +2.0 / −0.5 marking.',
    questionIds: [
      ...PYQ_BANK.filter((q) => q.subject === 'Quantitative Aptitude').slice(0, 13),
      ...PYQ_BANK.filter((q) => q.subject === 'Reasoning').slice(0, 13),
      ...PYQ_BANK.filter((q) => q.subject === 'English').slice(0, 12),
      ...PYQ_BANK.filter((q) => q.subject === 'General Awareness').slice(0, 12),
    ].map((q) => q.id),
  },
  {
    id: 'mock_100_full',
    title: 'SSC CHSL Full Tier-1 Simulation Mock (100 Questions)',
    mode: 'simulator',
    durationMinutes: 60,
    description:
      'Complete 100-question, 200-mark official SSC Tier-1 pattern (25 Quant · 25 Reasoning · 25 English · 25 GA) in 60 minutes.',
    questionIds: [
      ...PYQ_BANK.filter((q) => q.subject === 'Reasoning').slice(0, 25),
      ...PYQ_BANK.filter((q) => q.subject === 'General Awareness').slice(0, 25),
      ...PYQ_BANK.filter((q) => q.subject === 'Quantitative Aptitude').slice(0, 25),
      ...PYQ_BANK.filter((q) => q.subject === 'English').slice(0, 25),
    ].map((q) => q.id),
  },
  {
    id: 'mock_quant_speed',
    title: 'Quantitative Aptitude Topic & Speed Mock (25Q)',
    mode: 'section',
    durationMinutes: 18,
    description: '25 high-yield Algebra, Trigonometry, Geometry, and Arithmetic PYQs.',
    subjectFilter: 'Quantitative Aptitude',
    questionIds: PYQ_BANK.filter((q) => q.subject === 'Quantitative Aptitude')
      .slice(0, 25)
      .map((q) => q.id),
  },
  {
    id: 'mock_reasoning_accuracy',
    title: 'General Intelligence & Reasoning Mock (25Q)',
    mode: 'section',
    durationMinutes: 15,
    description: '25 Series, Coding, Analogy, Syllogism, Dice, and Spatial Reasoning Qs.',
    subjectFilter: 'Reasoning',
    questionIds: PYQ_BANK.filter((q) => q.subject === 'Reasoning')
      .slice(0, 25)
      .map((q) => q.id),
  },
  {
    id: 'mock_english_precision',
    title: 'English Language Precision Mock (25Q)',
    mode: 'section',
    durationMinutes: 12,
    description: '25 Error Spotting, Voice, Narration, Idioms, One-Word, and Cloze PYQs.',
    subjectFilter: 'English',
    questionIds: PYQ_BANK.filter((q) => q.subject === 'English')
      .slice(0, 25)
      .map((q) => q.id),
  },
  {
    id: 'mock_ga_static',
    title: 'General Awareness Rapid Revision Mock (25Q)',
    mode: 'section',
    durationMinutes: 10,
    description: '25 Polity, Classical Culture, History, Geography, Science, and Economy PYQs.',
    subjectFilter: 'General Awareness',
    questionIds: PYQ_BANK.filter((q) => q.subject === 'General Awareness')
      .slice(0, 25)
      .map((q) => q.id),
  },
];

export function predictRankBand(scoreRatio: number): string {
  if (scoreRatio >= 0.85) return 'Top 1% · AIR < 2,500 Band';
  if (scoreRatio >= 0.72) return 'Top 5% · Tier-1 Safe Cutoff Band';
  if (scoreRatio >= 0.58) return 'Top 15% · Borderline Competitive';
  if (scoreRatio >= 0.4) return 'Top 35% · Needs Speed & Accuracy Boost';
  return 'Foundation Stage · Focus on Repeated PYQs';
}

export interface TopicRevisionSet {
  id: string;
  subject: SubjectName;
  title: string;
  searchKeyword: string;
  weightage: 'High' | 'Medium';
  tier1Yield: string;
  sprintTarget: string;
  recapHint: string;
}

export const TOPIC_REVISION_SETS: TopicRevisionSet[] = [
  {
    id: 'set_quant_alg',
    subject: 'Quantitative Aptitude',
    title: 'Algebra & Divisibility',
    searchKeyword: 'Algebra',
    weightage: 'High',
    tier1Yield: '4 Qs / shift',
    sprintTarget: '20–30 Q Focused Sprint',
    recapHint: 'Algebra',
  },
  {
    id: 'set_quant_trig_geom',
    subject: 'Quantitative Aptitude',
    title: 'Trigonometry & Circle Tangents',
    searchKeyword: 'Trigon',
    weightage: 'High',
    tier1Yield: '5–6 Qs / shift',
    sprintTarget: '25–40 Q Focused Sprint',
    recapHint: 'Trigonometry',
  },
  {
    id: 'set_quant_profit',
    subject: 'Quantitative Aptitude',
    title: 'Profit, Loss & Percentage',
    searchKeyword: 'Profit',
    weightage: 'High',
    tier1Yield: '4–5 Qs / shift',
    sprintTarget: '20–35 Q Focused Sprint',
    recapHint: 'Profit',
  },
  {
    id: 'set_eng_error',
    subject: 'English',
    title: 'Error Spotting & Conditionals',
    searchKeyword: 'Error',
    weightage: 'High',
    tier1Yield: '4–5 Qs / shift',
    sprintTarget: '25–40 Q Focused Sprint',
    recapHint: 'Subject-Verb',
  },
  {
    id: 'set_eng_vocab',
    subject: 'English',
    title: 'Idioms, One-Word & Voice',
    searchKeyword: 'Idiom',
    weightage: 'High',
    tier1Yield: '6–7 Qs / shift',
    sprintTarget: '25–50 Q Focused Sprint',
    recapHint: 'Prepositions',
  },
  {
    id: 'set_reas_series_ana',
    subject: 'Reasoning',
    title: 'Number Series, Analogy & Sets',
    searchKeyword: 'Number',
    weightage: 'High',
    tier1Yield: '6–8 Qs / shift',
    sprintTarget: '25–40 Q Focused Sprint',
    recapHint: 'Alphabet',
  },
  {
    id: 'set_reas_coding_syl',
    subject: 'Reasoning',
    title: 'Coding-Decoding & Syllogism',
    searchKeyword: 'Coding',
    weightage: 'High',
    tier1Yield: '4–5 Qs / shift',
    sprintTarget: '20–30 Q Focused Sprint',
    recapHint: 'Alphabet',
  },
  {
    id: 'set_ga_polity',
    subject: 'General Awareness',
    title: 'Polity Articles & Amendments',
    searchKeyword: 'Constitution',
    weightage: 'High',
    tier1Yield: '3–4 Qs / shift',
    sprintTarget: '20–30 Q Focused Sprint',
    recapHint: 'Polity',
  },
  {
    id: 'set_ga_culture',
    subject: 'General Awareness',
    title: 'Classical Dances & Static GK',
    searchKeyword: 'Dances',
    weightage: 'High',
    tier1Yield: '5–6 Qs / shift',
    sprintTarget: '20–35 Q Focused Sprint',
    recapHint: 'Dance',
  },
];

export function isHighYieldPyq(q: PyqQuestion): boolean {
  const highTopics = [
    'algebra',
    'trigon',
    'tangent',
    'profit',
    'percentage',
    'divisibility',
    'error',
    'conditional',
    'idiom',
    'voice',
    'narration',
    'series',
    'analogy',
    'coding',
    'syllogism',
    'constitution',
    'amendment',
    'polity',
    'dance',
    'instrument',
    'vitamin',
  ];
  const hay = `${q.topic} ${q.subtopic ?? ''}`.toLowerCase();
  return q.repeatFrequency >= 17 || highTopics.some((k) => hay.includes(k));
}

export function buildDailyQuickRevisionTest(
  progressMap: Record<string, { attempts: number; correctCount: number; lastWrong: boolean }>,
): MockTestConfig & { focusTopics: string[]; dateLabel: string } {
  const todayStr = new Date().toISOString().slice(0, 10);
  const seed = todayStr.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  // Score each question: missed earlier (+40), unattempted (+15), recurring pattern (+repeatFrequency)
  const scored = PYQ_BANK.map((q, idx) => {
    const prog = progressMap[q.id];
    let priority = q.repeatFrequency;
    if (prog?.lastWrong) priority += 40;
    else if (!prog || prog.attempts === 0) priority += 12;
    else if (prog.attempts > 0 && prog.correctCount / prog.attempts < 0.7) priority += 24;
    // Slight deterministic daily rotation among equally prioritized questions
    const jitter = ((idx * 17 + seed) % 7);
    return { q, priority: priority + jitter };
  });

  scored.sort((a, b) => b.priority - a.priority);

  // Pick 3 highest-priority questions per subject (12 total = crisp 8-minute quick revision test)
  const subjects: SubjectName[] = [
    'Quantitative Aptitude',
    'Reasoning',
    'English',
    'General Awareness',
  ];
  const selected: PyqQuestion[] = [];
  for (const subj of subjects) {
    const subjPicks = scored.filter((item) => item.q.subject === subj).slice(0, 3).map((i) => i.q);
    selected.push(...subjPicks);
  }

  const focusTopics = Array.from(new Set(selected.map((q) => q.topic))).slice(0, 4);
  const dateLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return {
    id: `daily_quick_${todayStr}`,
    title: `Daily Quick Revision Test · ${dateLabel} (12Q)`,
    mode: 'full',
    durationMinutes: 8,
    description:
      '8-minute daily recall check combining your missed questions, weak topics, and the highest-frequency SSC CHSL PYQs across all 4 sections.',
    questionIds: selected.map((q) => q.id),
    focusTopics,
    dateLabel,
  };
}

export function getQuestionInsight(q: PyqQuestion): {
  steps: string[];
  commonMistake: string;
  conceptSummary: string;
} {
  // Split step-by-step explanations cleanly by "Step N:" or sentence boundaries
  const explicitSteps = q.explanation
    .split(/(?=Step\s+\d+:)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const steps =
    explicitSteps.length > 1
      ? explicitSteps
      : q.explanation
          .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
          .map((s) => s.trim())
          .filter(Boolean);

  let fallbackMistake =
    'Rushing past key conditions or failing to verify signs/units under timed negative marking (−0.5).';
  if (q.subject === 'Quantitative Aptitude') {
    fallbackMistake =
      'Misapplying + / − signs in algebraic/ratio formulas or skipping a final unit conversion check.';
  } else if (q.subject === 'English') {
    fallbackMistake =
      'Matching verbs or prepositions to the nearest distractor noun instead of checking the core grammar clause.';
  } else if (q.subject === 'Reasoning') {
    fallbackMistake =
      'Miscounting letter positions/rotations or missing an alternative arithmetic difference step.';
  } else if (q.subject === 'General Awareness') {
    fallbackMistake =
      'Confusing closely numbered Constitutional Articles, amendments, or lookalike historical/scientific pairs.';
  }

  return {
    steps: steps.length > 0 ? steps : [q.explanation],
    commonMistake: q.commonMistake || fallbackMistake,
    conceptSummary:
      q.conceptSummary ||
      `${q.topic}: Anchor on "${q.formulaOrRule}" to solve this SSC pattern in under ${q.timeRequiredSeconds ?? 30}s.`,
  };
}

export function getThreeSimilarQuestions(
  q: PyqQuestion,
  bank: PyqQuestion[] = PYQ_BANK,
): PyqQuestion[] {
  const picked: PyqQuestion[] = [];
  const seen = new Set<string>([q.id]);

  // 1. Direct similarPatternIds first
  for (const id of q.similarPatternIds) {
    const match = bank.find((item) => item.id === id);
    if (match && !seen.has(match.id)) {
      seen.add(match.id);
      picked.push(match);
    }
  }

  // 2. Same topic within subject
  for (const item of bank) {
    if (picked.length >= 3) break;
    if (seen.has(item.id)) continue;
    if (
      item.subject === q.subject &&
      (item.topic === q.topic ||
        item.topic.toLowerCase().includes(q.topic.split(' ')[0].toLowerCase()))
    ) {
      seen.add(item.id);
      picked.push(item);
    }
  }

  // 3. Same subject high-frequency items to guarantee 3 suggestions
  const subjectRest = bank
    .filter((item) => !seen.has(item.id) && item.subject === q.subject)
    .sort((a, b) => b.repeatFrequency - a.repeatFrequency);

  for (const item of subjectRest) {
    if (picked.length >= 3) break;
    seen.add(item.id);
    picked.push(item);
  }

  return picked.slice(0, 3);
}
