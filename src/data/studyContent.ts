export type FormulaCategory =
  | 'Maths Formulas'
  | 'English Grammar Rules'
  | 'Reasoning Shortcuts'
  | 'Static GK Notes';

export interface FormulaCardItem {
  id: string;
  category: FormulaCategory;
  topic: string;
  title: string;
  formula: string;
  example: string;
  examNote: string;
}

export type CurrentAffairsCategory =
  | 'Monthly Capsules'
  | 'One-Liners'
  | 'Government Schemes'
  | 'Awards'
  | 'Sports'
  | 'Science'
  | 'Economy'
  | 'International News';

export interface CurrentAffairsItem {
  id: string;
  category: CurrentAffairsCategory;
  month: string;
  title: string;
  summary: string;
  examAngle: string;
}

export const FORMULA_CARDS: FormulaCardItem[] = [
  // Maths Formulas
  {
    id: 'fm_1',
    category: 'Maths Formulas',
    topic: 'Algebra',
    title: 'Reciprocal Powers Ladder',
    formula: 'If x + 1/x = k:  x² + 1/x² = k² − 2  |  x³ + 1/x³ = k³ − 3k  |  x − 1/x = √(k² − 4)',
    example: 'k = 5 ⇒ x³ + 1/x³ = 125 − 15 = 110',
    examNote: 'Tested in 30+ CHSL shifts between 2018 and 2025.',
  },
  {
    id: 'fm_2',
    category: 'Maths Formulas',
    topic: 'Trigonometry',
    title: 'Secant-Tangent Conjugate Identity',
    formula: 'sec θ + tan θ = p  ⇔  sec θ − tan θ = 1/p  |  cosec θ + cot θ = q  ⇔  cosec θ − cot θ = 1/q',
    example: 'If sec θ + tan θ = 3, then 2 sec θ = 3 + 1/3 = 10/3 ⇒ cos θ = 3/5',
    examNote: 'Convert to right-triangle sides immediately once sec θ is known.',
  },
  {
    id: 'fm_3',
    category: 'Maths Formulas',
    topic: 'Geometry',
    title: 'Common Tangents Between Two Circles',
    formula: 'Direct Tangent = √(d² − (R − r)²)   |   Transverse Tangent = √(d² − (R + r)²)',
    example: 'R = 9, r = 4, d = 13 ⇒ Direct = √(169 − 25) = 12 cm',
    examNote: 'Watch for 3-4-5, 5-12-13, and 8-15-17 Pythagorean triplets.',
  },
  {
    id: 'fm_4',
    category: 'Maths Formulas',
    topic: 'Profit & Discount',
    title: 'MP to CP Direct Ratio',
    formula: 'CP / MP = (100 − Discount%) / (100 + Profit%)',
    example: '20% discount still yields 20% profit ⇒ CP/MP = 80/120 = 2/3',
    examNote: 'Eliminates multi-step variable assumptions in discount problems.',
  },
  {
    id: 'fm_5',
    category: 'Maths Formulas',
    topic: 'Mensuration',
    title: 'Sphere, Hemisphere & Cone Essentials',
    formula: 'Hemisphere TSA = 3πr², CSA = 2πr², Vol = (2/3)πr³  |  Cone l = √(r² + h²), TSA = πr(l + r)',
    example: 'For r = 7 cm, πr² = 154 cm², so Solid Hemisphere TSA = 462 cm²',
    examNote: 'Memorize πr² = 154 for r = 7 and 616 for r = 14 to save 20s.',
  },
  {
    id: 'fm_6',
    category: 'Maths Formulas',
    topic: 'Simple & Compound Interest',
    title: '2-Year & 3-Year CI − SI Difference',
    formula: '2 Yrs: D = P(R/100)²   |   3 Yrs: D = P(R/100)² × (300 + R)/100',
    example: 'P = ₹10,000, R = 8%, 2 yrs ⇒ D = 10000 × 0.0064 = ₹64',
    examNote: 'Works directly for annual compounding without finding total CI.',
  },

  // English Grammar Rules
  {
    id: 'eg_1',
    category: 'English Grammar Rules',
    topic: 'Subject-Verb Agreement',
    title: 'Connector Agreement Rules',
    formula: 'A + as well as / along with / together with + B → Verb follows A\nNeither A nor B / Either A or B → Verb follows B (nearer)',
    example: 'The captain, along with his players, IS ready. / Neither the captain nor the players WERE informed.',
    examNote: 'Single highest-frequency Error Spotting rule in SSC CHSL.',
  },
  {
    id: 'eg_2',
    category: 'English Grammar Rules',
    topic: 'Conditionals',
    title: 'Zero, First, Second & Third Conditional',
    formula: 'Type 2: If + S + V2/were, S + would + V1\nType 3: If + S + had + V3, S + would have + V3',
    example: 'If I HAD known (not "would have known"), I would have taken the metro.',
    examNote: 'Never use will/would inside the "if" conditional clause.',
  },
  {
    id: 'eg_3',
    category: 'English Grammar Rules',
    topic: 'Inversion & Adverbs',
    title: 'Negative Adverb Inversion',
    formula: 'Hardly / Scarcely + had + S + V3 … WHEN + S + V2\nNo sooner + did/had + S … THAN + S + V2',
    example: 'No sooner had he reached the station THAN the train left.',
    examNote: 'SSC traps: pairing "No sooner" with "when", or "Hardly" with "than".',
  },
  {
    id: 'eg_4',
    category: 'English Grammar Rules',
    topic: 'Prepositions',
    title: 'Fixed Latin Comparatives',
    formula: 'Senior, Junior, Superior, Inferior, Prior, Anterior, Posterior, Prefer → always followed by TO (never THAN)',
    example: 'She is senior TO me by three years.',
    examNote: 'Also avoid "more" before these words (never "more senior").',
  },

  // Reasoning Shortcuts
  {
    id: 'rs_1',
    category: 'Reasoning Shortcuts',
    topic: 'Alphabet Positioning',
    title: 'EJOTY & Opposite Letter Pairs',
    formula: 'E=5, J=10, O=15, T=20, Y=25  |  Opposite pair sum = 27 (A↔Z, B↔Y, C↔X, D↔W, E↔V, F↔U, G↔T, H↔S, I↔R, J↔Q, K↔P, L↔O, M↔N)',
    example: 'Need opposite of K(11)? 27 − 11 = 16 = P.',
    examNote: 'Eliminates writing the full A–Z chart on rough sheets.',
  },
  {
    id: 'rs_2',
    category: 'Reasoning Shortcuts',
    topic: 'Counting Figures',
    title: 'Triangles & Squares in Grids',
    formula: 'Triangle divided into n parts from apex: n(n + 1)/2\nSquare n×n grid squares: Σk² = n(n + 1)(2n + 1)/6',
    example: '4-part triangle = 4×5/2 = 10 triangles. 3×3 square grid = 1+4+9 = 14 squares.',
    examNote: 'Diagonal square-X with k segments = 2k triangles (8 for 4-segment X).',
  },
  {
    id: 'rs_3',
    category: 'Reasoning Shortcuts',
    topic: 'Calendar & Clocks',
    title: 'Clock Angle & Century Odd Days',
    formula: 'Angle = |30H − 5.5M|   |   Century Odd Days: 100 yrs = 5, 200 = 3, 300 = 1, 400 = 0',
    example: 'At 4:20, angle = |120 − 110| = 10°.',
    examNote: 'If |30H − 5.5M| > 180°, subtract from 360° for the reflex/acute angle asked.',
  },
  {
    id: 'rs_4',
    category: 'Reasoning Shortcuts',
    topic: 'Dice & Cubes',
    title: 'One-Face & Two-Face Common Rules',
    formula: '1 Common Face: Rotate clockwise from common face in both views.\n2 Common Faces: Remaining 2 faces are strictly opposite.',
    example: 'Views (1,2,3) and (1,4,5): clockwise 1→2→3 vs 1→4→5 ⇒ 2↔4 and 3↔5.',
    examNote: 'Solves 95% of SSC CHSL dice questions in under 10 seconds.',
  },

  // Static GK Notes
  {
    id: 'gk_1',
    category: 'Static GK Notes',
    topic: 'Indian Polity',
    title: 'Key Constitutional Parts & Schedules',
    formula: 'Part III: Fundamental Rights (12–35) | Part IV: DPSP (36–51) | Part IV-A: Duties (51A) | Schedule 7: Union/State/Concurrent | Schedule 8: 22 Languages | Schedule 10: Anti-Defection',
    example: '52nd Amendment (1985) added Schedule 10 (Anti-Defection Law).',
    examNote: 'Also revise Art 32 (Writs) and Art 368 (Amendment procedure).',
  },
  {
    id: 'gk_2',
    category: 'Static GK Notes',
    topic: 'Culture & Dance',
    title: '8 Classical Dances of India',
    formula: 'Bharatanatyam (TN) · Kathak (UP/North) · Kathakali & Mohiniyattam (Kerala) · Kuchipudi (AP) · Odissi (Odisha) · Manipuri (Manipur) · Sattriya (Assam)',
    example: 'Sattriya was introduced by Srimanta Sankardeva in the 15th century.',
    examNote: 'Pair with Rukmini Devi (Bharatanatyam) and Birju Maharaj (Kathak).',
  },
  {
    id: 'gk_3',
    category: 'Static GK Notes',
    topic: 'Geography',
    title: 'Major Biosphere Reserves & Passes',
    formula: 'Nilgiri (1st, 1986) · Nanda Devi (UK) · Nokrek (Meghalaya) · Simlipal (Odisha) · Zoji La (J&K/Ladakh) · Nathu La (Sikkim) · Shipki La (HP)',
    example: 'Shipki La connects Himachal Pradesh with Tibet and marks the Sutlej entry.',
    examNote: 'Passes and National Parks are staple 1-question hits in Tier-1.',
  },
  {
    id: 'gk_4',
    category: 'Static GK Notes',
    topic: 'History',
    title: 'Chronology of Modern Freedom Milestones',
    formula: '1905 Bengal Partition → 1916 Lucknow Pact → 1917 Champaran → 1920 Non-Cooperation → 1929 Lahore (Purna Swaraj) → 1930 Dandi → 1942 Quit India',
    example: '1924 Belgaum INC Session was the only session presided over by Mahatma Gandhi.',
    examNote: 'Memorize president + year + venue for top 10 INC sessions.',
  },
];

export function getRecapCardsForContext(
  subject?: string,
  topicHint?: string,
  limit = 4,
): FormulaCardItem[] {
  const categoryMap: Record<string, FormulaCategory> = {
    'Quantitative Aptitude': 'Maths Formulas',
    English: 'English Grammar Rules',
    Reasoning: 'Reasoning Shortcuts',
    'General Awareness': 'Static GK Notes',
  };

  const targetCategory = subject && subject !== 'All' ? categoryMap[subject] : undefined;
  const pool = targetCategory
    ? FORMULA_CARDS.filter((card) => card.category === targetCategory)
    : FORMULA_CARDS;

  const hint = (topicHint || '').trim().toLowerCase();
  if (!hint) {
    if (!targetCategory) {
      // Balanced 1-per-category recap when viewing All / Full Test
      const picks: FormulaCardItem[] = [];
      for (const cat of [
        'Maths Formulas',
        'English Grammar Rules',
        'Reasoning Shortcuts',
        'Static GK Notes',
      ] as FormulaCategory[]) {
        const first = FORMULA_CARDS.find((c) => c.category === cat);
        if (first) picks.push(first);
      }
      return picks.slice(0, limit);
    }
    return pool.slice(0, limit);
  }

  const tokens = hint
    .split(/[\s,&/()-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);

  const scored = pool.map((card) => {
    const haystack = `${card.topic} ${card.title} ${card.formula} ${card.examNote}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 2;
    }
    return { card, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.card);
}

export const CURRENT_AFFAIRS: CurrentAffairsItem[] = [
  {
    id: 'ca_1',
    category: 'Monthly Capsules',
    month: 'Q4 2026 Capsule',
    title: 'National Governance, Digital Infrastructure & Clean Energy Push',
    summary: 'Consolidated revision capsule highlighting India’s grid-scale battery storage targets, UPI global merchant corridor expansions, and semiconductor fabrication milestones.',
    examAngle: 'Focus on nodal ministries, target years (2030/2047), and public sector implementing agencies.',
  },
  {
    id: 'ca_2',
    category: 'Monthly Capsules',
    month: 'Q3 2026 Capsule',
    title: 'Union Budget Priorities, Rail Corridors & Skill Missions',
    summary: 'Key allocations across PM Gati Shakti logistics corridors, youth internship stipends, and MSME credit guarantee enhancements.',
    examAngle: 'Remember percentage fiscal deficit targets and newly launched flagship mission names.',
  },
  {
    id: 'ca_3',
    category: 'Government Schemes',
    month: 'Flagship Schemes',
    title: 'PM Surya Ghar: Muft Bijli Yojana',
    summary: 'Rooftop solar subsidy scheme targeting 1 crore households with up to 300 units of free electricity per month through subsidized installation.',
    examAngle: 'Ministry of New & Renewable Energy (MNRE); 300 units free electricity benchmark.',
  },
  {
    id: 'ca_4',
    category: 'Government Schemes',
    month: 'Flagship Schemes',
    title: 'PM Vishwakarma Yojana & Lakhpati Didi Initiative',
    summary: 'Collateral-free concessional credit and modern toolkit support for 18 traditional artisan trades alongside SHG women enterprise scaling.',
    examAngle: 'Know the 18 artisan trades and 5% concessional interest rate.',
  },
  {
    id: 'ca_5',
    category: 'Awards',
    month: 'Honours & Literature',
    title: 'Padma Awards, Jnanpith & International Booker Highlights',
    summary: 'Revision table of Padma Vibhushan recipients across Public Affairs, Art, and Medicine, plus recent Sahitya Akademi and Jnanpith laureates.',
    examAngle: 'SSC CHSL routinely asks the state and field of Padma Vibhushan / Padma Bhushan awardees.',
  },
  {
    id: 'ca_6',
    category: 'Sports',
    month: 'Global & National Sports',
    title: 'Chess Olympiad, Thomas/Uber Cup & National Games Standings',
    summary: 'Key medal tallies, host cities, Indian grandmaster milestones, and mascot names for major multi-sport events.',
    examAngle: 'Host city, Indian flag-bearers, and first-time medalists are top CHSL picks.',
  },
  {
    id: 'ca_7',
    category: 'Science',
    month: 'ISRO & Frontier Tech',
    title: 'Gaganyaan Uncrewed Orbital Tests & Aditya-L1 Solar Observations',
    summary: 'Key propulsion milestones (CE-20 cryogenic engine), L1 Lagrange point halo orbit updates, and IndiaAI compute mission.',
    examAngle: 'Launch vehicle names (LVM3, PSLV) and Lagrange point distance (~1.5 million km).',
  },
  {
    id: 'ca_8',
    category: 'Economy',
    month: 'Macro & Banking',
    title: 'RBI Monetary Policy Stance, GDP Projections & UPI Volume Records',
    summary: 'Summary of MPC policy repo rate decisions, CPI inflation bands (4% ± 2%), and India’s forex reserve milestones.',
    examAngle: 'Statutory Liquidity Ratio (SLR), CRR, and RBI MPC composition (6 members: 3 RBI + 3 Govt).',
  },
  {
    id: 'ca_9',
    category: 'International News',
    month: 'Summits & Alliances',
    title: 'G20 Troika, BRICS Expansion & Quad Leaders’ Summits',
    summary: 'Host countries, summit themes, and new member accessions across multilateral groupings.',
    examAngle: 'Always revise Summit Host + Theme + Newly inducted member nations.',
  },
  {
    id: 'ca_10',
    category: 'One-Liners',
    month: 'Rapid Revision',
    title: '12 High-Yield Static + Current One-Liners for Final 48 Hours',
    summary: '1. Comptroller & Auditor General: Article 148. 2. Finance Commission: Article 280. 3. GST Council: Article 279A. 4. Election Commission: Article 324. 5. Money Bill: Article 110. 6. Joint Sitting: Article 108. 7. Ordinance (President): Article 123. 8. National Emergency: Article 352. 9. 101st Amendment: GST. 10. 106th Amendment: Nari Shakti Vandan Adhiniyam. 11. World Environment Day: 5 June. 12. National Science Day: 28 Feb (Raman Effect).',
    examAngle: 'Designed for zero-friction morning-of-exam recall.',
  },
];

export interface DailyCaQuizItem {
  id: string;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const DAILY_CA_QUIZ: DailyCaQuizItem[] = [
  {
    id: 'caq_1',
    topic: 'Government Schemes',
    prompt: 'Under PM Surya Ghar: Muft Bijli Yojana, how many units of free electricity per month are targeted for 1 crore households?',
    options: ['300 units', '150 units', '200 units', '400 units'],
    correctIndex: 0,
    explanation: 'PM Surya Ghar: Muft Bijli Yojana targets 1 crore households with up to 300 units of free electricity monthly via rooftop solar subsidies.',
  },
  {
    id: 'caq_2',
    topic: 'Constitutional Bodies',
    prompt: 'Which Article of the Indian Constitution establishes the Goods and Services Tax (GST) Council?',
    options: ['Article 279A', 'Article 280', 'Article 243I', 'Article 315'],
    correctIndex: 0,
    explanation: 'Article 279A (introduced via the 101st Constitutional Amendment Act, 2016) provides for the GST Council.',
  },
  {
    id: 'caq_3',
    topic: 'Space & Science',
    prompt: 'India’s Aditya-L1 solar observatory operates in a halo orbit around which Sun-Earth Lagrange point?',
    options: ['L1 (~1.5 million km from Earth)', 'L2 (~1.5 million km behind Earth)', 'L4', 'Geostationary Orbit'],
    correctIndex: 0,
    explanation: 'Aditya-L1 is positioned around the Sun-Earth L1 point roughly 1.5 million km from Earth for uninterrupted solar observation.',
  },
  {
    id: 'caq_4',
    topic: 'Economy & RBI',
    prompt: 'What is the total membership strength of the Reserve Bank of India’s Monetary Policy Committee (MPC)?',
    options: ['6 members (3 RBI + 3 Govt)', '5 members', '7 members', '4 members'],
    correctIndex: 0,
    explanation: 'The statutory MPC consists of 6 members: 3 officials from the RBI (including the Governor) and 3 external members appointed by the Central Government.',
  },
  {
    id: 'caq_5',
    topic: 'Traditional Artisans',
    prompt: 'How many traditional trades are covered under the central sector PM Vishwakarma Yojana?',
    options: ['18 trades', '12 trades', '24 trades', '15 trades'],
    correctIndex: 0,
    explanation: 'PM Vishwakarma Yojana covers 18 traditional craft and artisan trades with collateral-free credit and toolkit incentives.',
  },
];

