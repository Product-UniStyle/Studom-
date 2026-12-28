export interface NarrativeSegment {
  text: string
  bold?: boolean
}

export interface AdditionalFilterNarrative {
  intro: NarrativeSegment[]
  powered: NarrativeSegment[]
  cta: NarrativeSegment[]
}

function intro(text: string): NarrativeSegment[] {
  return [{ text, bold: true }]
}

function powered(prioritising: string): NarrativeSegment[] {
  return [
    { text: 'Powered by ' },
    { text: 'Studom’s intelligence model' },
    { text: ', prioritising: ' },
    { text: prioritising },
    { text: '.' },
  ]
}

function cta(text: string): NarrativeSegment[] {
  return [{ text: `→ ${text}` }]
}

export const ADDITIONAL_FILTER_NARRATIVES: Record<string, AdditionalFilterNarrative> = {
  All: {
    intro: intro(
      'Curated below are universities that best match your overall preferences across ranking, affordability, student environment and opportunities.'
    ),
    powered: powered(
      '🏆 QS Ranking, 💰 Tuition Fees, 👥 Student Population, 🧑‍🏫 Student-to-Faculty Ratio, 🌍 International Student %, and 🎓 Scholarships'
    ),
    cta: cta('Compare the strongest overall matches in one place.'),
  },
  'QS Ranking': {
    intro: intro(
      'Curated below are universities with the strongest global academic rankings based on your preference for recognised institutions.'
    ),
    powered: powered('QS Ranking and global academic standing'),
    cta: cta('Discover universities recognised worldwide.'),
  },
  'Tuition Fees': {
    intro: intro('Curated below are universities based on your preference for more affordable tuition fees.'),
    powered: powered('Tuition Fees and overall study affordability'),
    cta: cta('Find universities that better fit your budget.'),
  },
  'Student Population': {
    intro: intro(
      'Curated below are universities based on your preference for campus size and student community.'
    ),
    powered: powered('Total Student Population and campus scale'),
    cta: cta('Choose the university environment that suits you.'),
  },
  'Student-to-Faculty Ratio': {
    intro: intro(
      'Curated below are universities offering a stronger balance between students and faculty.'
    ),
    powered: powered('Student-to-Faculty Ratio and access to academic support'),
    cta: cta('Find a more personalised learning environment.'),
  },
  'International Student %': {
    intro: intro('Curated below are universities with a stronger international student community.'),
    powered: powered('International Student Percentage and campus diversity'),
    cta: cta('Study in a more globally diverse community.'),
  },
  Scholarships: {
    intro: intro('Curated below are universities offering stronger scholarship opportunities for students.'),
    powered: powered('Scholarship availability and funding opportunities'),
    cta: cta('Explore universities that can make studying more affordable.'),
  },
}

// Schools and tuition centres have no closing line in the sheet.
function withoutCta(introText: string, prioritising: string): AdditionalFilterNarrative {
  return { intro: intro(introText), powered: powered(prioritising), cta: [] }
}

export const SCHOOL_FILTER_NARRATIVES: Record<string, AdditionalFilterNarrative> = {
  All: withoutCta(
    'Curated below are schools that best match your overall preferences across ranking, affordability, student environment and opportunities.',
    '🏆 Performance, 💰 Tuition Fees, 👥 Student Population, 🧑‍🏫 Student-to-Faculty Ratio, 🌍 International Student %, and 🎓 Scholarships'
  ),
  Performance: withoutCta(
    'Curated below are schools with the strongest academic performance based on your preference for high-performing institutions.',
    'School Performance and academic excellence'
  ),
  'Tuition Fees': withoutCta(
    'Curated below are schools based on your preference for more affordable tuition fees.',
    'Tuition Fees and overall education affordability'
  ),
  'Student Population': withoutCta(
    'Curated below are schools based on your preference for campus size and student community.',
    'Total Student Population and campus scale'
  ),
  'Student-to-Faculty Ratio': withoutCta(
    'Curated below are schools offering a stronger balance between students and teachers.',
    'Student-to-Teacher Ratio and access to individual academic support'
  ),
  'International Student %': withoutCta(
    'Curated below are schools with a stronger international student community.',
    'International Student Percentage and campus diversity'
  ),
  Scholarships: withoutCta(
    'Curated below are schools offering stronger scholarship opportunities for students.',
    'Scholarship availability and financial support opportunities'
  ),
}

export const TUITION_FILTER_NARRATIVES: Record<string, AdditionalFilterNarrative> = {
  All: withoutCta(
    'Curated below are tuition institutes offering quality learning opportunities based on your preferences.',
    'Reviews & Ratings, Mode, Board, Grades and Subjects'
  ),
  Rank: withoutCta(
    'Curated below are tuition institutes with the strongest reviews and ratings based on your preference for highly rated learning centres.',
    'Google Ratings, Student Reviews and overall institute reputation'
  ),
}

const toCollegeText = (segments: NarrativeSegment[]): NarrativeSegment[] =>
  segments.map((segment) => ({
    ...segment,
    text: segment.text.replace(/universities/g, 'colleges').replace(/university/g, 'college'),
  }))

// Colleges use the university text, with the word changed.
export const COLLEGE_FILTER_NARRATIVES: Record<string, AdditionalFilterNarrative> = Object.fromEntries(
  Object.entries(ADDITIONAL_FILTER_NARRATIVES).map(([filter, narrative]) => [
    filter,
    {
      intro: toCollegeText(narrative.intro),
      powered: toCollegeText(narrative.powered),
      cta: toCollegeText(narrative.cta),
    },
  ])
)
