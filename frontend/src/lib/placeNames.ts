/** What the website calls each type of place, in lower case. */
interface PlaceNames {
  one: string
  many: string
}

const UNIVERSITY: PlaceNames = { one: 'university', many: 'universities' }

const PLACE_NAMES: Record<string, PlaceNames> = {
  University: UNIVERSITY,
  School: { one: 'school', many: 'schools' },
  College: { one: 'college', many: 'colleges' },
  Tuition: { one: 'tuition centre', many: 'tuition centres' },
}

export function getPlaceNames(type?: string): PlaceNames {
  return PLACE_NAMES[type || ''] || UNIVERSITY
}

/** "tuition centre" -> "Tuition Centre" */
export function toTitleCase(text: string): string {
  return text.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}
