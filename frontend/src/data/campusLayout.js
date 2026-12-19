/** Shared campus layout — diamond platform, original four department slots, extras inside the platform. */

export const DEPT_SLOTS = {
  tech: { position: [-6.2, 0, -5.2], devu: [-7.4, 0, -4.2] },
  media: { position: [6.2, 0, -5.2], devu: [7.4, 0, -4.2] },
  pr: { position: [-6.2, 0, 5.2], devu: [-7.4, 0, 4.2] },
  cm: { position: [6.2, 0, 5.2], devu: [7.4, 0, 4.2] },
}

export const CAMPUS_STRUCTURES = [
  { id: 'gdg-shop', name: 'GDG Shop', purpose: 'Spend world coins on campus items', position: [-1.5, 0, 2.8], accent: '#4285F4', type: 'shop' },
  { id: 'library', name: 'Campus Library', purpose: 'Study resources and quiet reading', position: [2.6, 0, -1.8], accent: '#9aa0a6', type: 'library' },
  { id: 'study-lounge', name: 'Study Lounge', purpose: 'Collaborative study space', position: [-2.8, 0, 1.2], accent: '#fbbc04', type: 'lounge' },
  { id: 'innovation', name: 'Innovation Center', purpose: 'Prototypes and demos', position: [3.4, 0, 2.2], accent: '#34a853', type: 'innovation' },
  { id: 'pavilion', name: 'Garden Pavilion', purpose: 'Outdoor events', position: [-3.2, 0, -1.6], accent: '#ea4335', type: 'pavilion' },
  { id: 'recreation', name: 'Recreation Area', purpose: 'Breaks between focus sessions', position: [3.2, 0, -3.2], accent: '#8ab4f8', type: 'recreation' },
]

export const ENV_SCATTER = [
  { kind: 'tree-lg', position: [-4.8, 0, 0.5], scale: 1.25 },
  { kind: 'tree-lg', position: [4.6, 0, 0.2], scale: 1.2 },
  { kind: 'tree-md', position: [-5.5, 0, -2.8], scale: 1 },
  { kind: 'tree-md', position: [5.4, 0, -2.5], scale: 0.95 },
  { kind: 'tree-sm', position: [-1.2, 0, -3.8], scale: 0.75 },
  { kind: 'tree-sm', position: [1.4, 0, -4.2], scale: 0.72 },
  { kind: 'tree-sm', position: [-4.2, 0, 3.5], scale: 0.78 },
  { kind: 'tree-sm', position: [4.3, 0, 3.6], scale: 0.8 },
  { kind: 'bush', position: [-3.6, 0, 2.8], scale: 1 },
  { kind: 'bush', position: [3.5, 0, 1.1], scale: 1.1 },
  { kind: 'bush', position: [0.5, 0, -2.2], scale: 0.9 },
  { kind: 'garden', position: [-4, 0, -0.5] },
  { kind: 'garden', position: [4.1, 0, -0.6] },
  { kind: 'fountain', position: [0.8, 0, -0.6] },
  { kind: 'bench', position: [-0.6, 0, -0.2] },
  { kind: 'bench', position: [1.8, 0, 0.8] },
  { kind: 'lamp', position: [-2.2, 0, -3.2] },
  { kind: 'lamp', position: [2.3, 0, -3.1] },
  { kind: 'lamp', position: [-2.1, 0, 3.3] },
  { kind: 'lamp', position: [2.2, 0, 3.2] },
  { kind: 'pond', position: [-0.8, 0, 4.2] },
  { kind: 'rocks', position: [2.8, 0, 4.4] },
  { kind: 'seating', position: [-3.8, 0, -0.2] },
]