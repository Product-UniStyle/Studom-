import type { Document } from 'mongoose';
import * as XLSX from 'xlsx';
import type { IUniversity, UniversityType } from '../models/University';
import { MARKS_TABS } from './aiSheetImport';
import {
  FORMULAS,
  LABELS,
  getLabel,
  rankPlaces,
  type RankingFilter,
  type WeightKey,
} from './ranking';

export const FILTER_NAMES: Record<RankingFilter, string> = {
  all: 'All (overall)',
  qsRanking: 'QS Ranking',
  performance: 'Performance',
  tuitionFees: 'Tuition Fees',
  studentPopulation: 'Student Population',
  studentFacultyRatio: 'Student-to-Faculty Ratio',
  internationalStudents: 'International Student %',
  scholarships: 'Scholarships',
  ratingsReviews: 'Ratings & Reviews',
};

export const MARK_NAMES: Record<WeightKey, string> = {
  qsRank: 'QS Rank',
  countryRank: 'Country Rank',
  fieldOfStudy: 'Field of Study',
  performance: 'Performance',
  grade: 'Grade',
  mode: 'Mode',
  board: 'Board',
  subjects: 'Subjects',
  tuitionFees: 'Tuition Fees',
  scholarships: 'Scholarships',
  studentPopulation: 'Student Population',
  studentFacultyRatio: 'Student-to-Faculty Ratio',
  internationalStudents: 'International Student %',
  ratingsReviews: 'Ratings & Reviews',
  inclusions: 'Inclusions',
};

export type Place = Omit<IUniversity, keyof Document> & { _id: { toString(): string } };
type Row = Record<string, string | number | null>;

/** Best to worst labels, or null for scholarships, which are only yes or no. */
export function getLabelRanges(filter: RankingFilter): { label: string; from: number }[] | null {
  if (filter === 'scholarships') return null;
  return LABELS[filter].map((label, i) => ({ label, from: 8 - i * 2 }));
}

/** The columns the upload reads besides the marks. Fees go back without their currency. */
function sheetValues(place: Place): Row {
  return {
    'student population': place.studentPopulation ?? null,
    'student:faculty ratio': place.studentFacultyRatio ?? null,
    'international student %':
      place.internationalStudentPercent === undefined ? null : place.internationalStudentPercent / 100,
    'tuition fees': place.tuitionFees?.replace(/^[A-Z]{3} /, '') ?? null,
    scholarships: place.scholarships === undefined ? null : place.scholarships ? 'Yes' : 'No',
  };
}

function scoreRows(types: UniversityType[], places: Place[]): Row[] {
  const type = types[0];
  const rowById = new Map<string, Row>(
    places.map((p) => [
      p._id.toString(),
      { ID: p.sourceId ?? null, Name: p.name, Type: p.type, City: p.city, Country: p.country },
    ])
  );
  for (const filter of Object.keys(FORMULAS[type]) as RankingFilter[]) {
    for (const { id, position, score } of rankPlaces(type, filter, places)) {
      const row = rowById.get(id)!;
      row[`${FILTER_NAMES[filter]} - Rank`] = position;
      row[`${FILTER_NAMES[filter]} - Score`] = score;
      row[`${FILTER_NAMES[filter]} - Label`] = getLabel(filter, score);
    }
  }
  return [...rowById.values()];
}

/**
 * The saved marks as a workbook. The marks tabs have the same names and columns
 * as the AI algorithm sheet, plus each place's ID, so the file can be edited and
 * uploaded again. The score tabs are for reading only: the upload ignores them.
 */
export function buildAiSheet(allPlaces: Place[]): Buffer {
  const places = allPlaces.filter((p) => p.sourceId);
  const workbook = XLSX.utils.book_new();
  const addTab = (name: string, rows: Row[]) => {
    const sheet = XLSX.utils.json_to_sheet(rows);
    const titles = Object.keys(rows[0] ?? {});
    sheet['!cols'] = titles.map((title) => ({ wch: /^name$/i.test(title) ? 45 : Math.max(12, title.length + 2) }));
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  };

  const byTab = MARKS_TABS.map((tab) => ({ tab, places: places.filter((p) => tab.types.includes(p.type)) }));
  for (const { tab, places: tabPlaces } of byTab) {
    const marks = Object.entries(tab.marks) as [WeightKey, string][];
    const rows = tabPlaces.map((p) => ({
      id: p.sourceId ?? null,
      name: p.name,
      type: p.type,
      city: p.city,
      country: p.country,
      ...(tab.types.includes('University') && { 'qs rank': p.qsRankText ?? null }),
      ...(!tab.types.includes('Tuition') && sheetValues(p)),
      ...Object.fromEntries(marks.map(([key, column]) => [column, p.weight?.[key] ?? null])),
    }));
    addTab(tab.name, rows);
  }
  for (const { tab, places: tabPlaces } of byTab) {
    addTab(`${tab.types[0]} Scores`, scoreRows(tab.types, tabPlaces));
  }

  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx', compression: true });
}
