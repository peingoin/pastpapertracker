import type { Topic } from './types'

/**
 * Top-level syllabus themes only. A dropdown of six is usable when you are
 * tagging marks lost at 11pm; a dropdown of forty is not. Each list ends with
 * the practical buckets that actually cost marks in exams.
 */
const RAW: Record<string, [code: string, name: string][]> = {
  'physics-sl': [
    ['A', 'Space, time and motion'],
    ['B', 'The particulate nature of matter'],
    ['C', 'Wave behaviour'],
    ['D', 'Fields'],
    ['E', 'Nuclear and quantum physics'],
    ['EXP', 'Experimental design & data analysis'],
    ['ERR', 'Units, sig figs & arithmetic slips'],
  ],
  'chemistry-hl': [
    ['S1', 'Structure 1 · Models of the particulate nature of matter'],
    ['S2', 'Structure 2 · Models of bonding and structure'],
    ['S3', 'Structure 3 · Classification of matter'],
    ['R1', 'Reactivity 1 · What drives chemical reactions'],
    ['R2', 'Reactivity 2 · How much, how fast, how far'],
    ['R3', 'Reactivity 3 · What are the mechanisms'],
    ['EXP', 'Experimental design & data analysis'],
    ['ERR', 'Units, sig figs & arithmetic slips'],
  ],
  'biology-hl': [
    ['A', 'Unity and diversity'],
    ['B', 'Form and function'],
    ['C', 'Interaction and interdependence'],
    ['D', 'Continuity and change'],
    ['EXP', 'Experimental design & data analysis'],
    ['ERR', 'Terminology & command-term slips'],
  ],
  'business-hl': [
    ['1', 'Introduction to business management'],
    ['2', 'Human resource management'],
    ['3', 'Finance and accounts'],
    ['4', 'Marketing'],
    ['5', 'Operations management'],
    ['TOOL', 'Business tools & calculations'],
    ['ERR', 'Application to the stimulus'],
  ],
  'math-aa-sl': [
    ['1', 'Number and algebra'],
    ['2', 'Functions'],
    ['3', 'Geometry and trigonometry'],
    ['4', 'Statistics and probability'],
    ['5', 'Calculus'],
    ['GDC', 'Calculator technique'],
    ['ERR', 'Arithmetic & notation slips'],
  ],
  'economics-hl': [
    ['1', 'Introduction to economics'],
    ['2', 'Microeconomics'],
    ['3', 'Macroeconomics'],
    ['4', 'The global economy'],
    ['DIA', 'Diagrams & labelling'],
    ['EVAL', 'Evaluation & real-world examples'],
    ['QUANT', 'Quantitative / Paper 3 technique'],
  ],
  'english-lit-hl': [
    ['RWT', 'Readers, writers and texts'],
    ['TS', 'Time and space'],
    ['INT', 'Intertextuality'],
    ['ARG', 'Structure of argument'],
    ['CLOSE', 'Close textual analysis'],
    ['COMP', 'Comparative technique'],
    ['LANG', 'Expression & register'],
  ],
  'french-b-sl': [
    ['ID', 'Identities'],
    ['EXP', 'Experiences'],
    ['ING', 'Human ingenuity'],
    ['SOC', 'Social organization'],
    ['PLAN', 'Sharing the planet'],
    ['GRAM', 'Grammar accuracy'],
    ['VOC', 'Vocabulary range'],
    ['LIS', 'Listening comprehension'],
    ['READ', 'Reading comprehension'],
  ],
}

export const TOPICS: Topic[] = Object.entries(RAW).flatMap(([subjectId, list]) =>
  list.map(([code, name]) => ({ id: `${subjectId}:${code}`, subjectId, code, name })),
)

export const TOPICS_BY_SUBJECT = TOPICS.reduce<Record<string, Topic[]>>((acc, t) => {
  ;(acc[t.subjectId] ??= []).push(t)
  return acc
}, {})
