/** 3D layout aligned with approved GDG KAU campus reference (diamond platform). */

export const DEPT_BUILDINGS = {
  tech: { position: [-5.8, 0, -5.2], label: 'Tech', icon: 'code' },
  media: { position: [5.8, 0, -5.2], label: 'Media', icon: 'camera' },
  pr: { position: [-5.8, 0, 5.2], label: 'PR', icon: 'megaphone' },
  cm: { position: [5.8, 0, 5.2], label: 'CM', icon: 'heart' },
}

export const DEVU_OFFSET = {
  tech: [-6.8, 0, -4.2],
  media: [6.8, 0, -4.2],
  pr: [-6.8, 0, 4.2],
  cm: [6.8, 0, 4.2],
}

export const SECONDARY_BUILDINGS = [
  { id: 'library', type: 'library', position: [0, 0, -7.8], name: 'Library' },
  { id: 'shop', type: 'shop', position: [0, 0, 7.5], name: 'Shop' },
  { id: 'cafe', type: 'cafe', position: [-4.5, 0, -0.6], name: 'Café' },
  { id: 'study-lounge', type: 'lounge', position: [4.8, 0, -0.4], name: 'Study Lounge' },
]

export const PLACEMENT_SCALE = { x: 2.15, z: 2.15 }

export function placementToWorld(x, z) {
  return [x * PLACEMENT_SCALE.x, 0, z * PLACEMENT_SCALE.z]
}