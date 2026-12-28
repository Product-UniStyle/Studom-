import { Router } from 'express';
import University, { UNIVERSITY_TYPE_VALUES, type UniversityType } from '../models/University';
import Review from '../models/Review';
import { escapeRegex } from '../lib/inclusions';
import { bySlugOrId } from '../lib/slugify';
import { calculateScore, getLabel, isRankingFilter, haveSameFormulas, type RankingFilter } from '../lib/ranking';

const router = Router();

const LIST_FIELDS =
  'slug name city country type image logo qsRank costOfLiving studentPopulation origin ' +
  'aggregateRating aggregateReviewCount';
const RANKED_LIST_FIELDS =
  `${LIST_FIELDS} performance qsRankText tuitionFees studentFacultyRatio internationalStudentPercent scholarships`;
const DETAIL_FIELDS =
  'slug name city country area type image logo origin course qsRank uaeRank uaeScore overallScore ' +
  'latitude longitude googleMapLink costOfLiving studentPopulation aggregateRating aggregateReviewCount ' +
  'fieldsOfStudy board grade subjects performance locality mode detail inclusions essayQuestions';

/** Reads "University" or "University,College". Unknown types are ignored. */
function parseTypes(value: unknown): UniversityType[] {
  if (typeof value !== 'string') return [];
  const names = value.split(',').map((name) => name.trim());
  return UNIVERSITY_TYPE_VALUES.filter((type) => names.includes(type));
}

/**
 * One page of places ordered by score, best first. Equal scores are ordered by
 * the overall ("all") score, then by name. Places with no score come last and
 * have no position.
 */
async function findRankedPage(
  filter: Record<string, unknown>,
  type: UniversityType,
  ranking: RankingFilter,
  { search, skip, limit }: { search: string; skip: number; limit: number }
) {
  const places = await University.find(filter).select('name weight').lean();
  let ranked = places
    .map((place) => ({
      id: place._id.toString(),
      name: place.name,
      score: calculateScore(type, ranking, place.weight),
      overall: calculateScore(type, 'all', place.weight),
    }))
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) ||
        (b.overall ?? -1) - (a.overall ?? -1) ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id)
    )
    .map((place, i) => ({ ...place, position: place.score === null ? null : i + 1 }));

  // Search by name after ranking, so a place keeps its real position instead
  // of becoming number 1 of its own search.
  if (search) ranked = ranked.filter((place) => place.name.toLowerCase().includes(search.toLowerCase()));

  const pageRows = ranked.slice(skip, skip + limit);
  const details = await University.find({ _id: { $in: pageRows.map((place) => place.id) } })
    .select(RANKED_LIST_FIELDS)
    .lean();
  const detailById = new Map(details.map((d) => [d._id.toString(), d]));

  const items = pageRows.flatMap(({ id, score, position }) => {
    const detail = detailById.get(id);
    return detail ? [{ ...detail, score, position, label: getLabel(ranking, score) }] : [];
  });
  return { items, total: ranked.length };
}

router.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const types = parseTypes(req.query.type);
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';
  const fieldOfStudy = typeof req.query.fieldOfStudy === 'string' ? req.query.fieldOfStudy.trim() : '';
  const grade = typeof req.query.grade === 'string' ? req.query.grade.trim() : '';
  const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';
  const ranking = typeof req.query.ranking === 'string' ? req.query.ranking.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : '';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 8));

  const filter: Record<string, unknown> = {};
  if (types.length > 0) filter.type = { $in: types };
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (country) filter.country = new RegExp(`^${escapeRegex(country)}$`, 'i');
  if (fieldOfStudy) filter.fieldsOfStudy = new RegExp(`^${escapeRegex(fieldOfStudy)}$`, 'i');
  if (grade) filter.grade = new RegExp(`^${escapeRegex(grade)}$`, 'i');
  if (mode) filter.mode = new RegExp(`^${escapeRegex(mode)}$`, 'i');

  // Scores can only be compared between types with the same formulas, so
  // ranking needs a type, and several types must share theirs.
  if (ranking && types.length > 0) {
    const placeType = types[0];
    if (!haveSameFormulas(types)) {
      return res.status(400).json({ error: 'These types cannot be ranked together' });
    }
    if (!isRankingFilter(placeType, ranking)) {
      return res.status(400).json({ error: `"${ranking}" is not a ranking for ${placeType}` });
    }
    const result = await findRankedPage(filter, placeType, ranking, { search, skip: (page - 1) * limit, limit });
    return res.json({ ...result, page, limit });
  }

  if (search) filter.name = new RegExp(escapeRegex(search), 'i');

  // Ascending QS rank (1 = best). Mongo sorts a missing field first in
  // ascending order, so unranked universities are given a sentinel rank to
  // keep them after every ranked one.
  const findItems = () => {
    if (sort === 'qsRank_asc') {
      const projection = Object.fromEntries(LIST_FIELDS.split(' ').map((f) => [f, 1]));
      return University.aggregate([
        { $match: filter },
        { $addFields: { _rankSort: { $ifNull: ['$qsRank', Number.MAX_SAFE_INTEGER] } } },
        { $sort: { _rankSort: 1, name: 1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $project: projection },
      ]);
    }
    return University.find(filter)
      .select(LIST_FIELDS)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
  };

  const [items, total] = await Promise.all([findItems(), University.countDocuments(filter)]);

  res.json({ items, total, page, limit });
});

router.get('/facets', async (req, res) => {
  const types = parseTypes(req.query.type);
  const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';

  const baseFilter: Record<string, unknown> = {};
  if (types.length > 0) baseFilter.type = { $in: types };

  const cityFilter = { ...baseFilter };
  if (country) cityFilter.country = new RegExp(`^${escapeRegex(country)}$`, 'i');

  const [countries, cities, fieldsOfStudy, grades] = await Promise.all([
    University.distinct('country', baseFilter),
    University.distinct('city', cityFilter),
    University.distinct('fieldsOfStudy', baseFilter),
    University.distinct('grade', baseFilter),
  ]);

  res.json({
    countries: countries.filter(Boolean).sort(),
    cities: cities.filter(Boolean).sort(),
    fieldsOfStudy: fieldsOfStudy.filter(Boolean).sort(),
    grades: grades.filter(Boolean).sort(),
  });
});

router.get('/:id', async (req, res) => {
  // Every real detail-page load counts as one page view, tracked via an
  // atomic increment on the same lookup (rather than a separate call) so
  // the frontend doesn't need a second round-trip just to record a visit.
  const university = await University.findOneAndUpdate(
    bySlugOrId(req.params.id),
    { $inc: { pageViews: 1 } },
    { new: true }
  )
    .select(DETAIL_FIELDS)
    .populate('inclusions', 'label icon')
    .lean();
  if (!university) return res.status(404).json({ error: 'University not found' });
  res.json(university);
});

router.get('/:id/reviews', async (req, res) => {
  const university = await University.findOne(bySlugOrId(req.params.id)).select('_id').lean();
  if (!university) return res.status(404).json({ error: 'University not found' });

  // $nin (rather than status: 'approved') also matches legacy sheet-imported
  // reviews that predate this field and were never given a status at all.
  const reviews = await Review.find({ universityId: university._id, status: { $nin: ['pending', 'rejected'] } })
    .select('reviewerName text date rating platform reviewerMeta reviewerAvatar')
    .sort({ date: -1 })
    .limit(50)
    .lean();
  res.json({ items: reviews, total: reviews.length });
});

export default router;
