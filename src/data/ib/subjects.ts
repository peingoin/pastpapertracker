import type { CSSProperties } from 'react'
import type { PaperSet, Subject } from './types'

export const SUBJECTS: Subject[] = [
  {
    id: 'english-lit-hl',
    code: 'ENG',
    name: 'English A: Literature',
    level: 'HL',
    group: 1,
    sortOrder: 1,
    hue: 310,
  },
  {
    id: 'french-b-sl',
    code: 'FRE',
    name: 'French B',
    level: 'SL',
    group: 2,
    sortOrder: 2,
    hue: 15,
  },
  {
    id: 'economics-hl',
    code: 'ECO',
    name: 'Economics',
    level: 'HL',
    group: 3,
    sortOrder: 3,
    hue: 75,
  },
  {
    id: 'business-hl',
    code: 'BUS',
    name: 'Business Management',
    level: 'HL',
    group: 3,
    sortOrder: 4,
    hue: 228,
  },
  {
    id: 'chemistry-hl',
    code: 'CHM',
    name: 'Chemistry',
    level: 'HL',
    group: 4,
    sortOrder: 5,
    hue: 195,
  },
  {
    id: 'biology-hl',
    code: 'BIO',
    name: 'Biology',
    level: 'HL',
    group: 4,
    sortOrder: 6,
    hue: 110,
  },
  {
    id: 'physics-sl',
    code: 'PHY',
    name: 'Physics',
    level: 'SL',
    group: 4,
    sortOrder: 7,
    hue: 260,
  },
  {
    id: 'math-aa-sl',
    code: 'MAA',
    name: 'Mathematics: Analysis & Approaches',
    level: 'SL',
    group: 5,
    sortOrder: 8,
    hue: 145,
  },
]

/** Inline style carrying the subject's hue into the token-driven chip colours. */
export function subjectHueStyle(subjectId: string): CSSProperties {
  const hue = SUBJECT_BY_ID.get(subjectId)?.hue ?? 200
  return { '--h': String(hue) } as CSSProperties
}

export const SUBJECT_BY_ID = new Map(SUBJECTS.map((s) => [s.id, s]))

export function subjectLabel(subjectId: string): string {
  const s = SUBJECT_BY_ID.get(subjectId)
  return s ? `${s.name} ${s.level}` : subjectId
}

export function subjectShortLabel(subjectId: string): string {
  const s = SUBJECT_BY_ID.get(subjectId)
  if (!s) return subjectId
  // "Mathematics: Analysis & Approaches" -> "Maths AA"
  if (s.id === 'math-aa-sl') return `Maths AA ${s.level}`
  if (s.id === 'english-lit-hl') return `English Lit ${s.level}`
  if (s.id === 'french-b-sl') return `French B ${s.level}`
  // "Business Management HL" and even "Business Mgmt HL" overrun the matrix's
  // 144px label column and truncate to an ellipsis.
  if (s.id === 'business-hl') return `Business ${s.level}`
  return `${s.name} ${s.level}`
}

/**
 * Paper structures, dated. Marks, durations and weights follow the published
 * subject guides for each period. Where a paper is split into components
 * (Physics/Chemistry Paper 1 A+B from 2025, French B Paper 2 listening+reading)
 * it is tracked as one sitting, which is how it is actually written.
 */
export const PAPER_SETS: Record<string, PaperSet[]> = {
  'english-lit-hl': [
    {
      from: 'M16',
      to: 'N20',
      label: '2013 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Literary commentary',
          maxMarks: 20,
          durationMinutes: 120,
          timezoned: true,
          weight: 0.2,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Essay',
          maxMarks: 25,
          durationMinutes: 120,
          timezoned: true,
          weight: 0.25,
        },
      ],
    },
    {
      from: 'M21',
      to: null,
      label: '2019 guide (first exams 2021)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Guided literary analysis',
          maxMarks: 40,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.35,
          note: 'Two unseen passages, 20 marks each.',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Comparative essay',
          maxMarks: 30,
          durationMinutes: 105,
          timezoned: true,
          weight: 0.25,
        },
        {
          code: 'HLE',
          name: 'HL Essay',
          maxMarks: 20,
          durationMinutes: 0,
          timezoned: false,
          weight: 0.2,
          note: 'Coursework — 1,200-1,500 words. Not sat under exam conditions.',
        },
      ],
    },
  ],

  'french-b-sl': [
    {
      from: 'M16',
      to: 'N19',
      label: '2011 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Receptive skills',
          maxMarks: 45,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.25,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Written productive skills',
          maxMarks: 25,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.25,
        },
      ],
    },
    {
      from: 'M20',
      to: null,
      label: '2018 guide (first exams 2020)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Productive skills (writing)',
          maxMarks: 30,
          durationMinutes: 75,
          timezoned: true,
          weight: 0.25,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Receptive skills',
          maxMarks: 65,
          durationMinutes: 105,
          timezoned: true,
          weight: 0.5,
          note: 'Listening (25 marks, 45 min) then reading (40 marks, 60 min).',
        },
      ],
    },
  ],

  'economics-hl': [
    {
      from: 'M16',
      to: 'N21',
      label: '2011 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Extended response',
          maxMarks: 50,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.3,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Data response',
          maxMarks: 40,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.3,
        },
        {
          code: 'P3',
          name: 'Paper 3 · HL extension',
          maxMarks: 50,
          durationMinutes: 60,
          timezoned: true,
          weight: 0.2,
        },
      ],
    },
    {
      from: 'M22',
      to: null,
      label: '2020 guide (first exams 2022)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Extended response',
          maxMarks: 25,
          durationMinutes: 75,
          timezoned: true,
          weight: 0.2,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Data response',
          maxMarks: 40,
          durationMinutes: 105,
          timezoned: true,
          weight: 0.3,
        },
        {
          code: 'P3',
          name: 'Paper 3 · Policy paper',
          maxMarks: 60,
          durationMinutes: 105,
          timezoned: true,
          weight: 0.3,
          note: 'HL only. Quantitative and policy recommendation.',
        },
      ],
    },
  ],

  'chemistry-hl': [
    {
      from: 'M16',
      to: 'N24',
      label: '2014 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Multiple choice',
          maxMarks: 40,
          durationMinutes: 60,
          timezoned: true,
          weight: 0.2,
          note: 'No calculator. Data booklet allowed.',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Structured',
          maxMarks: 95,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.36,
        },
        {
          code: 'P3',
          name: 'Paper 3 · Data analysis & option',
          maxMarks: 45,
          durationMinutes: 75,
          timezoned: true,
          weight: 0.24,
        },
      ],
    },
    {
      from: 'M25',
      to: null,
      label: '2023 guide (first exams 2025)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · A (MCQ) + B (data-based)',
          maxMarks: 75,
          durationMinutes: 120,
          timezoned: true,
          weight: 0.36,
          note: '1A multiple choice (40 marks), 1B data-based (35 marks).',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Structured',
          maxMarks: 90,
          durationMinutes: 150,
          timezoned: true,
          weight: 0.44,
        },
      ],
    },
  ],

  // Biology moves to two papers at M25 alongside Chemistry and Physics — the
  // same 2023 science guides.
  'biology-hl': [
    {
      from: 'M16',
      to: 'N24',
      label: '2014 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Multiple choice',
          maxMarks: 40,
          durationMinutes: 60,
          timezoned: true,
          weight: 0.2,
          note: 'No calculator. Data booklet allowed.',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Structured & data',
          maxMarks: 72,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.36,
        },
        {
          code: 'P3',
          name: 'Paper 3 · Data analysis & option',
          maxMarks: 45,
          durationMinutes: 75,
          timezoned: true,
          weight: 0.24,
        },
      ],
    },
    {
      from: 'M25',
      to: null,
      label: '2023 guide (first exams 2025)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · A (MCQ) + B (data-based)',
          maxMarks: 75,
          durationMinutes: 120,
          timezoned: true,
          weight: 0.36,
          note: '1A multiple choice (40 marks), 1B data-based (35 marks).',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Structured',
          maxMarks: 80,
          durationMinutes: 150,
          timezoned: true,
          weight: 0.44,
        },
      ],
    },
  ],

  'business-hl': [
    {
      from: 'M16',
      to: 'N23',
      label: '2014 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Pre-released case study',
          maxMarks: 75,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.35,
          note: 'Case study is issued before the exam.',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Data response',
          maxMarks: 80,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.4,
        },
      ],
    },
    {
      from: 'M24',
      to: null,
      label: '2022 guide (first exams 2024)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Pre-released case study',
          maxMarks: 60,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.35,
          note: 'Case study is issued before the exam.',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Data response',
          maxMarks: 70,
          durationMinutes: 135,
          timezoned: true,
          weight: 0.4,
        },
      ],
    },
  ],

  'physics-sl': [
    {
      from: 'M16',
      to: 'N24',
      label: '2014 guide',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · Multiple choice',
          maxMarks: 30,
          durationMinutes: 45,
          timezoned: true,
          weight: 0.2,
          note: 'No calculator. Data booklet allowed.',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Structured',
          maxMarks: 50,
          durationMinutes: 75,
          timezoned: true,
          weight: 0.4,
        },
        {
          code: 'P3',
          name: 'Paper 3 · Data analysis & option',
          maxMarks: 35,
          durationMinutes: 60,
          timezoned: true,
          weight: 0.2,
        },
      ],
    },
    {
      from: 'M25',
      to: null,
      label: '2023 guide (first exams 2025)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · A (MCQ) + B (data-based)',
          maxMarks: 50,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.36,
          note: '1A multiple choice (25 marks), 1B data-based (25 marks).',
        },
        {
          code: 'P2',
          name: 'Paper 2 · Structured',
          maxMarks: 50,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.44,
        },
      ],
    },
  ],

  'math-aa-sl': [
    {
      from: 'M16',
      to: 'N20',
      label: 'Mathematics SL (2012 guide)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · No calculator',
          maxMarks: 90,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.4,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Calculator',
          maxMarks: 90,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.4,
        },
      ],
    },
    {
      from: 'M21',
      to: null,
      label: 'Analysis & Approaches (2019 guide, first exams 2021)',
      papers: [
        {
          code: 'P1',
          name: 'Paper 1 · No calculator',
          maxMarks: 80,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.4,
        },
        {
          code: 'P2',
          name: 'Paper 2 · Calculator',
          maxMarks: 80,
          durationMinutes: 90,
          timezoned: true,
          weight: 0.4,
        },
      ],
    },
  ],
}
