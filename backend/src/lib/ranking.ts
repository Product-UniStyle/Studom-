import type { UniversityType } from '../models/University';

/**
 * Studom search ranking, from the "Studom AI Algorithm Sheet".
 *
 * Each place has marks out of 10 (`weight`), already normalised in the sheet.
 * A filter's score is its marks combined using the percentages below, and the
 * label is chosen from the score.
 */
export const WEIGHT_KEYS = [
  'qsRank',
  'countryRank',
  'fieldOfStudy',
  'performance',
  'grade',
  'mode',
  'board',
  'subjects',
  'tuitionFees',
  'scholarships',
  'studentPopulation',
  'studentFacultyRatio',
  'internationalStudents',
  'ratingsReviews',
  'inclusions',
] as const;

export type WeightKey = (typeof WEIGHT_KEYS)[number];
export type Weight = Partial<Record<WeightKey, number | null>>;

export const RANKING_FILTERS = [
  'all',
  'qsRanking',
  'performance',
  'tuitionFees',
  'studentPopulation',
  'studentFacultyRatio',
  'internationalStudents',
  'scholarships',
  'ratingsReviews',
] as const;

export type RankingFilter = (typeof RANKING_FILTERS)[number];

/** Percentages, so each formula adds up to 100. */
type Formula = Partial<Record<WeightKey, number>>;
type FormulaSet = Partial<Record<RankingFilter, Formula>>;

const UNIVERSITY_FORMULAS: FormulaSet = {
  all: {
    qsRank: 20,
    countryRank: 15,
    tuitionFees: 15,
    fieldOfStudy: 10,
    inclusions: 10,
    ratingsReviews: 10,
    studentFacultyRatio: 10,
    studentPopulation: 5,
    internationalStudents: 5,
  },
  qsRanking: { qsRank: 70, ratingsReviews: 15, inclusions: 15 },
  tuitionFees: {
    tuitionFees: 50,
    qsRank: 15,
    countryRank: 10,
    ratingsReviews: 10,
    fieldOfStudy: 10,
    inclusions: 5,
  },
  studentPopulation: {
    studentPopulation: 50,
    fieldOfStudy: 15,
    qsRank: 10,
    tuitionFees: 10,
    ratingsReviews: 10,
    inclusions: 5,
  },
  studentFacultyRatio: { studentFacultyRatio: 60, studentPopulation: 20, fieldOfStudy: 20 },
  internationalStudents: {
    internationalStudents: 50,
    qsRank: 20,
    ratingsReviews: 10,
    fieldOfStudy: 10,
    inclusions: 10,
  },
  scholarships: { scholarships: 100 },
};

const SCHOOL_FORMULAS: FormulaSet = {
  all: {
    performance: 30,
    grade: 15,
    tuitionFees: 15,
    inclusions: 15,
    studentPopulation: 10,
    studentFacultyRatio: 10,
    ratingsReviews: 5,
  },
  performance: { performance: 60, ratingsReviews: 25, inclusions: 15 },
  tuitionFees: { tuitionFees: 60, grade: 12.5, inclusions: 12.5, performance: 10, ratingsReviews: 5 },
  studentPopulation: {
    studentPopulation: 50,
    performance: 15,
    tuitionFees: 10,
    inclusions: 10,
    ratingsReviews: 10,
    grade: 5,
  },
  studentFacultyRatio: { studentFacultyRatio: 60, studentPopulation: 20, grade: 10, inclusions: 10 },
  internationalStudents: {
    internationalStudents: 60,
    performance: 15,
    grade: 10,
    tuitionFees: 10,
    inclusions: 5,
  },
  scholarships: { scholarships: 100 },
};

const TUITION_FORMULAS: FormulaSet = {
  all: { ratingsReviews: 40, mode: 20, board: 15, grade: 15, subjects: 10 },
  ratingsReviews: { ratingsReviews: 100 },
};

export const FORMULAS: Record<UniversityType, FormulaSet> = {
  University: UNIVERSITY_FORMULAS,
  College: UNIVERSITY_FORMULAS,
  School: SCHOOL_FORMULAS,
  Tuition: TUITION_FORMULAS,
};

/** Labels from best to worst, for scores of 8+, 6+, 4+, 2+ and below 2. */
export const LABELS: Record<Exclude<RankingFilter, 'scholarships'>, [string, string, string, string, string]> = {
  all: ['Excellent', 'Very Good', 'Good', 'Fair', 'Limited'],
  qsRanking: ['Top Ranked', 'Highly Ranked', 'Well Ranked', 'Moderately Ranked', 'Lower Ranked'],
  performance: ['Outstanding', 'Very Good', 'Good', 'Acceptable', 'Weak'],
  tuitionFees: ['Very Affordable', 'Affordable', 'Moderate', 'Costly', 'Very Costly'],
  studentPopulation: ['Very Large', 'Large', 'Medium', 'Small', 'Very Small'],
  studentFacultyRatio: ['Excellent', 'Very Good', 'Good', 'Moderate', 'Limited'],
  internationalStudents: [
    'Very Diverse',
    'Diverse',
    'Moderately Diverse',
    'Limited Diversity',
    'Low Diversity',
  ],
  ratingsReviews: ['Top Rated', 'Highly Rated', 'Well Rated', 'Moderately Rated', 'Low Rated'],
};

/** True for University and College, whose scores can be compared. */
export function haveSameFormulas(types: UniversityType[]): boolean {
  return types.every((type) => FORMULAS[type] === FORMULAS[types[0]]);
}

export function isRankingFilter(type: UniversityType, value: string): value is RankingFilter {
  return Object.hasOwn(FORMULAS[type], value);
}

/**
 * Score out of 10, to 4 decimals like the sheet. Marks a place does not have
 * are left out and the remaining percentages scaled up, also like the sheet.
 * Returns null when the place has none of the filter's marks.
 */
export function calculateScore(
  type: UniversityType,
  filter: RankingFilter,
  weight: Weight | null | undefined
): number | null {
  const formula = FORMULAS[type][filter];
  if (!formula || !weight) return null;

  let total = 0;
  let percentUsed = 0;
  for (const [key, percent] of Object.entries(formula) as [WeightKey, number][]) {
    const mark = weight[key];
    // 0 is a real mark (e.g. no scholarships), so only skip missing ones.
    if (typeof mark !== 'number' || !Number.isFinite(mark)) continue;
    total += mark * percent;
    percentUsed += percent;
  }

  return percentUsed > 0 ? Number((total / percentUsed).toFixed(4)) : null;
}

/** Null when there is no score, except scholarships, which say "Not known". */
export function getLabel(filter: RankingFilter, score: number | null): string | null {
  if (filter === 'scholarships') {
    if (score === null) return 'Not known';
    return score === 10 ? 'Available' : 'Not Available';
  }
  if (score === null) return null;

  const labels = LABELS[filter];
  if (score >= 8) return labels[0];
  if (score >= 6) return labels[1];
  if (score >= 4) return labels[2];
  if (score >= 2) return labels[3];
  return labels[4];
}

interface RankablePlace {
  _id: { toString(): string };
  name: string;
  weight?: Weight | null;
}

/**
 * Orders places by score, best first. Equal scores are ordered by the overall
 * ("all") score, then by name. Places with no score come last and have no
 * position.
 */
export function rankPlaces<T extends RankablePlace>(type: UniversityType, filter: RankingFilter, places: T[]) {
  return places
    .map((place) => ({
      place,
      id: place._id.toString(),
      score: calculateScore(type, filter, place.weight),
      overall: calculateScore(type, 'all', place.weight),
    }))
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) ||
        (b.overall ?? -1) - (a.overall ?? -1) ||
        a.place.name.localeCompare(b.place.name) ||
        a.id.localeCompare(b.id)
    )
    .map(({ place, id, score }, i) => ({ place, id, score, position: score === null ? null : i + 1 }));
}
