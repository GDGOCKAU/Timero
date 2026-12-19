export const DURATIONS = [15, 25, 45, 60]

export const POINT_TABLE = {
  15: 0,
  25: 1,
  45: 1,
  60: 2,
}

export const DEPARTMENTS = [
  {
    id: 'tech',
    name: 'Tech',
    colorName: 'Blue',
    accent: '#4285F4',
    accentDeep: '#1A73E8',
    soft: '#E8F0FE',
    wash: '#F4F8FE',
    targetHours: 5,
    blurb: 'Workshops, hackathons and everything technical.',
    cue: 'Code and development',
  },
  {
    id: 'media',
    name: 'Media & Marketing',
    colorName: 'Red',
    accent: '#EA4335',
    accentDeep: '#D93025',
    soft: '#FCE8E6',
    wash: '#FEF6F5',
    targetHours: 10,
    blurb: 'Design, photography and the stories we tell.',
    cue: 'Camera and studio',
  },
  {
    id: 'pr',
    name: 'PR & Activities',
    colorName: 'Yellow',
    accent: '#FBBC04',
    accentDeep: '#F9AB00',
    soft: '#FEF7E0',
    wash: '#FFFBF2',
    targetHours: 15,
    blurb: 'Partnerships, sponsors and our voice to the world.',
    cue: 'Events and partnerships',
  },
  {
    id: 'cm',
    name: 'CM Experience',
    colorName: 'Green',
    accent: '#34A853',
    accentDeep: '#188038',
    soft: '#E6F4EA',
    wash: '#F4FBF6',
    targetHours: 20,
    blurb: 'Growing and caring for our community members.',
    cue: 'Community and welcome',
  },
]

export function pointsFor(minutes) {
  if (Object.prototype.hasOwnProperty.call(POINT_TABLE, minutes)) {
    return POINT_TABLE[minutes]
  }
  if (minutes < 25) return 0
  if (minutes < 60) return 1
  return 2
}

export function departmentById(id) {
  return DEPARTMENTS.find((department) => department.id === id)
}
