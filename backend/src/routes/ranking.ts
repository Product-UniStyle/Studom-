import { Router } from 'express';
import { requireEditorOrAdmin } from '../middleware/adminAuth';
import { FILTER_NAMES, MARK_NAMES, buildAiSheet, getLabelRanges, type Place } from '../lib/aiSheetExport';
import { MARKS_TABS } from '../lib/aiSheetImport';
import {
  FORMULAS,
  calculateScore,
  getLabel,
  isRankingFilter,
  rankPlaces,
  type RankingFilter,
  type WeightKey,
} from '../lib/ranking';
import { escapeRegex } from '../lib/inclusions';
import University from '../models/University';

const router = Router();

const VALUE_FIELDS =
  'name slug type city country weight qsRankText uaeRank fieldsOfStudy performance grade mode board subjects ' +
  'tuitionFees scholarships studentPopulation studentFacultyRatio internationalStudentPercent ' +
  'aggregateRating aggregateReviewCount inclusions';

/** What the website holds for each mark, so staff can compare the two. */
function websiteValues(place: Place): Record<WeightKey, string | null> {
  const count = (list: unknown[] | undefined, word: string) => (list?.length ? `${list.length} ${word}` : null);
  return {
    qsRank: place.qsRankText || null,
    countryRank: place.uaeRank?.toString() ?? null,
    fieldOfStudy: count(place.fieldsOfStudy, 'fields'),
    performance: place.performance || null,
    grade: place.grade || null,
    mode: place.mode || null,
    board: place.board || null,
    subjects: count(place.subjects, 'subjects'),
    tuitionFees: place.tuitionFees || null,
    scholarships: place.scholarships === undefined ? null : place.scholarships ? 'Yes' : 'No',
    studentPopulation: place.studentPopulation?.toLocaleString('en-US') ?? null,
    studentFacultyRatio: place.studentFacultyRatio || null,
    internationalStudents:
      place.internationalStudentPercent === undefined ? null : `${place.internationalStudentPercent}%`,
    ratingsReviews: place.aggregateRating
      ? `${place.aggregateRating} (${place.aggregateReviewCount ?? 0} reviews)`
      : null,
    inclusions: count(place.inclusions, 'facilities'),
  };
}

/**
 * Every place of one kind, ranked by one filter, with the marks and formulas
 * behind each score. Universities and colleges are ranked together, as on the
 * website.
 */
router.get('/', requireEditorOrAdmin, async (req, res) => {
  const tab = MARKS_TABS.find(({ types }) => types[0] === req.query.type);
  if (!tab) return res.status(400).json({ error: 'type must be University, School or Tuition' });

  const type = tab.types[0];
  const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
  if (!isRankingFilter(type, filter)) {
    return res.status(400).json({ error: `"${filter}" is not a ranking for ${type}` });
  }

  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const query: Record<string, unknown> = { type: { $in: tab.types } };
  if (city) query.city = new RegExp(`^${escapeRegex(city)}$`, 'i');

  const [places, cities] = await Promise.all([
    University.find(query).select(VALUE_FIELDS).lean(),
    University.distinct('city', { type: { $in: tab.types } }),
  ]);

  const filterKeys = Object.keys(FORMULAS[type]) as RankingFilter[];
  res.json({
    cities: cities.filter(Boolean).sort(),
    markNames: MARK_NAMES,
    marks: Object.keys(tab.marks),
    filters: filterKeys.map((key) => ({
      key,
      name: FILTER_NAMES[key],
      formula: FORMULAS[type][key],
      labels: getLabelRanges(key),
    })),
    places: rankPlaces(type, filter, places).map(({ place, id, position }) => ({
      _id: id,
      name: place.name,
      slug: place.slug,
      type: place.type,
      city: place.city,
      country: place.country,
      position,
      weight: place.weight ?? {},
      values: websiteValues(place),
      scores: Object.fromEntries(
        filterKeys.map((key) => {
          const score = calculateScore(type, key, place.weight);
          return [key, { score, label: getLabel(key, score) }];
        })
      ),
    })),
  });
});

router.get('/export', requireEditorOrAdmin, async (_req, res) => {
  const places = await University.find()
    .select(`sourceId ${VALUE_FIELDS}`)
    .sort({ sourceId: 1 })
    .lean();
  res
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .attachment('studom-ai-ranking.xlsx')
    .send(buildAiSheet(places));
});

export default router;
