import * as XLSX from 'xlsx';
import University, { UniversityType } from '../models/University';
import { ImportReport } from './mainSheetImport';
import { Weight, WeightKey } from './ranking';

type SheetRow = Record<string, unknown> & { __rowNum__: number };

export interface MarksTab {
  name: string;
  types: UniversityType[];
  marks: Partial<Record<WeightKey, string>>;
}

const RAW_TAB = 'RawData(All)';

// Column titles are compared in lower case with single spaces, because the
// sheet is not consistent about either.
export const MARKS_TABS: MarksTab[] = [
  {
    name: 'University Normalised value',
    types: ['University', 'College'],
    marks: {
      fieldOfStudy: 'field of study normalised value',
      countryRank: 'country rank normalised value',
      qsRank: 'qs rank normalised value',
      studentPopulation: 'student population normalised value',
      studentFacultyRatio: 'student:faculty ratio normalised value',
      internationalStudents: 'international student normalised value',
      tuitionFees: 'tuition fees normalised value',
      scholarships: 'scholarships normalised value',
      ratingsReviews: 'ratings & reviews normalised value',
      inclusions: 'inclusion normalised value',
    },
  },
  {
    name: 'School Normalised value',
    types: ['School'],
    marks: {
      grade: 'grade normalised value',
      performance: 'performance normalised value',
      studentPopulation: 'student population normalised value',
      studentFacultyRatio: 'student:faculty ratio normalised value',
      internationalStudents: 'international student % normalised value',
      tuitionFees: 'tuition fees normalised value',
      scholarships: 'scholarships normalised value',
      ratingsReviews: 'ratings & reviews normalised value',
      inclusions: 'inclusion normalised value',
    },
  },
  {
    name: 'Tuition Normalised Value',
    types: ['Tuition'],
    marks: {
      mode: 'mode normalised value',
      board: 'board normalised value',
      grade: 'grade normalised value',
      subjects: 'subjects normalised value',
      ratingsReviews: 'ratings & reviews normalised value',
    },
  },
];

const CURRENCIES: Record<string, string> = { uae: 'AED', 'united arab emirates': 'AED', bahrain: 'BHD' };
const AED_PER_BHD = 9.7673;

function cleanText(v: unknown): string {
  if (v === null || v === undefined) return '';
  const text = String(v)
    .replace(/\u200b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return /^n\/?a$/i.test(text) ? '' : text;
}

const matchKey = (v: unknown) => cleanText(v).toLowerCase();

function readTab(workbook: XLSX.WorkBook, tabName: string, requiredColumns: string[]): SheetRow[] {
  const sheet = workbook.Sheets[tabName];
  if (!sheet) throw new Error(`No "${tabName}" tab found in the uploaded file`);

  const rows = XLSX.utils.sheet_to_json<SheetRow>(sheet, { defval: null }).map((row) => {
    const clean = { __rowNum__: row.__rowNum__ + 1 } as SheetRow;
    for (const [title, value] of Object.entries(row)) clean[matchKey(title)] = value;
    return clean;
  });
  if (rows.length === 0) throw new Error(`The "${tabName}" tab is empty`);

  const missing = requiredColumns.filter((column) => !(column in rows[0]));
  if (missing.length > 0) throw new Error(`"${tabName}" is missing these columns: ${missing.join(', ')}`);
  return rows;
}

/**
 * Pairs each marks row with its RawData row, which holds the place's ID when
 * the marks tab has no ID column.
 */
function pairRows(tab: MarksTab, marksRows: SheetRow[], rawRows: SheetRow[]): [SheetRow, SheetRow][] {
  // The two tabs must list the same places in the same order. Names
  // repeat between branches, so the name alone is not enough.
  if (marksRows.length !== rawRows.length) {
    throw new Error(
      `"${tab.name}" has ${marksRows.length} places but ${RAW_TAB} has ${rawRows.length}. ` +
        'Both must list the same places in the same order, or the marks tab needs an ID column.'
    );
  }
  return marksRows.map((row, i) => {
    const raw = rawRows[i];
    if (matchKey(row.name) !== matchKey(raw.name)) {
      throw new Error(
        `"${tab.name}" row ${row.__rowNum__} is "${cleanText(row.name)}" but ${RAW_TAB} row ${raw.__rowNum__} is ` +
          `"${cleanText(raw.name)}". Both must be in the same order, or the marks tab needs an ID column.`
      );
    }
    return [row, raw];
  });
}

function parseFeeRange(text: string): [number, number] | null {
  // Commas must sit in real thousands positions, so a damaged value such as
  // "70,00-120000" is rejected instead of being read as 7,000.
  const amount = String.raw`(\d+(?:\.\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?)`;
  const match = text.match(new RegExp(`^${amount}(?:\\s*[-–]\\s*${amount})?$`));
  if (!match) return null;
  const low = Number(match[1].replace(/,/g, ''));
  const high = match[2] ? Number(match[2].replace(/,/g, '')) : low;
  return low > 0 && low <= high ? [low, high] : null;
}

function formatFees([low, high]: [number, number], currency: string): string {
  const format = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return low === high ? `${currency} ${format(low)}` : `${currency} ${format(low)} - ${format(high)}`;
}

/** The sheet's own school fee mark: AED 5,000 gives 10 and AED 100,000 gives 1. */
function schoolFeeMark(averageAed: number): number {
  const mark = 10 - (9 * Math.log(averageAed / 5000)) / Math.log(20);
  return Number(Math.min(10, Math.max(1, mark)).toFixed(2));
}

interface PlaceUpdate {
  rowNum: number;
  sourceId: string;
  name: string;
  country: string;
  weight: Weight;
  fields: Record<string, string | number | boolean | undefined>;
  studentPopulation?: number;
  warnings: string[];
}

export function readAiSheet(buffer: Buffer): PlaceUpdate[] {
  const workbook = XLSX.read(buffer, {
    type: 'buffer',
    sheets: [RAW_TAB, ...MARKS_TABS.map((t) => t.name)],
  });

  const places: PlaceUpdate[] = [];
  const seenIds = new Set<string>();

  for (const tab of MARKS_TABS) {
    const marksRows = readTab(workbook, tab.name, ['name', 'country', ...Object.values(tab.marks)]);
    // RawData is only for older sheets, whose marks tabs have no ID column.
    // Otherwise it is ignored, so it does not have to be kept up to date.
    const needed = tab.types.includes('University') ? ['id', 'qs rank'] : ['id'];
    const missing = needed.filter((column) => !(column in marksRows[0]));
    let pairs: [SheetRow, SheetRow][];
    if (missing.length === 0) {
      pairs = marksRows.map((row) => [row, row]);
    } else if (workbook.Sheets[RAW_TAB]) {
      const allRaw = readTab(workbook, RAW_TAB, ['id', 'name', 'type', 'country', 'qs rank']);
      const rawRows = allRaw.filter((r) => (tab.types as string[]).includes(cleanText(r.type)));
      pairs = pairRows(tab, marksRows, rawRows);
    } else {
      throw new Error(`"${tab.name}" is missing these columns: ${missing.join(', ')}`);
    }
    let marksFound = 0;

    for (const [row, raw] of pairs) {
      const sourceId = cleanText(raw.id);
      const name = cleanText(raw.name);
      const rowNum = raw.__rowNum__;
      const warnings: string[] = [];
      const warn = (reason: string) => warnings.push(`Row ${rowNum} (${name}): ${reason}`);

      if (sourceId && seenIds.has(sourceId)) throw new Error(`The ID ${sourceId} is used more than once`);
      seenIds.add(sourceId);

      const weight: Weight = {};
      for (const [key, column] of Object.entries(tab.marks) as [WeightKey, string][]) {
        const value = row[column];
        if (cleanText(value) === '') continue;
        if (typeof value !== 'number' || value < 0 || value > 10) {
          warn(`${key} mark is not a number from 0 to 10, so it was left out`);
          continue;
        }
        weight[key] = value;
        marksFound++;
      }

      const fields: PlaceUpdate['fields'] = {};
      let studentPopulation: number | undefined;
      if (!tab.types.includes('Tuition')) {
        fields.studentFacultyRatio = /^\d+(\.\d+)?:\d+$/.test(cleanText(row['student:faculty ratio']))
          ? cleanText(row['student:faculty ratio'])
          : undefined;

        const population = Number(cleanText(row['student population']).replace(/[+,]/g, ''));
        if (Number.isFinite(population) && population > 0) studentPopulation = population;

        const international = row['international student %'];
        fields.internationalStudentPercent =
          typeof international === 'number' && international >= 0 && international <= 1
            ? Number((international * 100).toFixed(1))
            : undefined;

        const scholarships = matchKey(row.scholarships);
        fields.scholarships = scholarships === 'yes' ? true : scholarships === 'no' ? false : undefined;

        const country = matchKey(row.country);
        const feesText = cleanText(row['tuition fees']);
        const fees = parseFeeRange(feesText);
        const currency = CURRENCIES[country];
        fields.tuitionFees = fees && currency ? formatFees(fees, currency) : undefined;
        if (feesText && !fees) {
          warn('Tuition fees look wrong, so they are hidden on the card. Please check them in the sheet');
        }

        // The sheet scores Bahrain school fees as if they were dirhams. Only
        // correct marks that still have that mistake, so that a fixed sheet
        // is not converted twice.
        if (fees && country === 'bahrain' && tab.types.includes('School')) {
          const average = (fees[0] + fees[1]) / 2;
          if (typeof weight.tuitionFees === 'number' && Math.abs(weight.tuitionFees - schoolFeeMark(average)) < 0.02) {
            weight.tuitionFees = schoolFeeMark(average * AED_PER_BHD);
          }
        }
      }
      if (tab.types.includes('University')) fields.qsRankText = cleanText(raw['qs rank']).replace('–', '-') || undefined;

      places.push({ rowNum, sourceId, name, country: cleanText(raw.country), weight, fields, studentPopulation, warnings });
    }

    // Formulas saved without their results would otherwise erase every mark.
    if (marksFound === 0) {
      throw new Error(`"${tab.name}" has no marks. Open the file in Excel or Google Sheets, save it again and retry.`);
    }
  }

  return places.sort((a, b) => a.rowNum - b.rowNum);
}

export async function importAiSheet(buffer: Buffer, opts: { write: boolean }): Promise<ImportReport> {
  const places = readAiSheet(buffer);
  const report: ImportReport = {
    totalRows: places.length,
    created: 0,
    updated: 0,
    skipped: 0,
    warnings: [],
    rows: [],
  };

  const existing = await University.find({ sourceId: { $in: places.map((p) => p.sourceId) } })
    .select('sourceId')
    .lean();
  const existingIds = new Set(existing.map((u) => u.sourceId));

  const matched: PlaceUpdate[] = [];
  for (const place of places) {
    const { rowNum: row, sourceId, name } = place;
    if (sourceId && existingIds.has(sourceId)) {
      matched.push(place);
      report.updated++;
      report.rows.push({ row, sourceId, name, action: 'update' });
    } else {
      const reason = sourceId ? `Not on the website yet: ${place.country}` : 'Missing ID';
      report.skipped++;
      report.rows.push({ row, sourceId, name, action: 'skip', reason });
    }
  }

  report.warnings = matched.flatMap((p) => p.warnings);

  if (opts.write && matched.length > 0) {
    await University.bulkWrite(
      matched.map((place) => {
        // Values removed from the sheet are removed here too, except the student
        // population, which staff can also type in by hand.
        const entries = Object.entries(place.fields);
        const unset = entries.filter(([, v]) => v === undefined).map(([field]) => [field, 1]);
        return {
          updateOne: {
            filter: { sourceId: place.sourceId },
            update: {
              $set: {
                weight: place.weight,
                ...Object.fromEntries(entries.filter(([, v]) => v !== undefined)),
                ...(place.studentPopulation !== undefined && { studentPopulation: place.studentPopulation }),
              },
              ...(unset.length > 0 && { $unset: Object.fromEntries(unset) }),
            },
          },
        };
      }),
      { ordered: false }
    );
  }

  return report;
}
