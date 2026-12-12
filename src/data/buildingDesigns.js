function building(name, description, color, trim, plan, roof, symbol, width, depth, details = {}) {
  return { name, description, color, trim, plan, roof, symbol, width, depth, ...details }
}

export const BUILDING_DESIGNS = {
  'focus-tower': building('Focus Tower', 'A quiet tower for focused study sessions.', '#2252a5', '#ffd476', 'tower', 'flag-dome', 'hourglass', 26, 23, { window: 'arch', clock: true }),
  'coding-lab': building('Coding Lab', 'Program and experiment in a glass-fronted lab.', '#2376c4', '#d0e8fb', 'step', 'solar', 'code', 65, 38, { window: 'glass' }),
  innovation: building('Innovation Hub', 'A glass dome for solving problems and testing new ideas.', '#2b8ecd', '#dbe8fc', 'oval', 'dome', 'bulb', 61, 42, { window: 'glass', dish: true }),
  'workshop-center': building('Workshop Center', 'A practical workshop for building and making.', '#df842e', '#ffdb91', 'wing', 'industrial', 'tools', 61, 36, { window: 'panel' }),
  'achievement-hall': building('Achievement Hall', 'A grand hall for celebrating study milestones.', '#70419a', '#ffd685', 'steps', 'crown', 'trophy', 64, 39, { window: 'column', banners: true }),
  'collaboration-hub': building('Collaboration Hub', 'A rooftop garden and glass rooms for group study.', '#416899', '#f3ddb4', 'round', 'garden', 'people', 62, 44, { window: 'glass' }),
  'leaderboard-arena': building('Leaderboard Arena', 'A stadium for friendly study competition.', '#6754ab', '#fdcb77', 'stadium', 'arena', 'trophy', 70, 38, { window: 'panel', banners: true }),
  'design-studio': building('Design Studio', 'A bright studio for art and creative projects.', '#d84889', '#ffd6e0', 'swept', 'wave', 'palette', 62, 35, { window: 'glass' }),
  cafe: building('Break Café', 'A warm café with a striped canopy and outdoor tables.', '#9e5939', '#ffe5bd', 'cafe', 'cafe', 'coffee', 50, 32, { window: 'arch', seating: true, awning: '#c84b32' }),
  'devu-boutique': building('Devu Boutique', 'A fashion boutique for Devu outfits and accessories.', '#8c43b3', '#ead1fb', 'boutique', 'barrel', 'shirt', 55, 36, { window: 'display', awning: '#8d49b6' }),
  shop: building('Shop', 'Buy buildings and decorations for your personal world.', '#d9473c', '#ffe4d2', 'storefront', 'storefront', 'cart', 58, 30, { window: 'display', awning: '#db493b' }),
  library: building('Library', 'A reading room beneath a blue glass dome.', '#a46638', '#ffe4bb', 'library', 'dome', 'book', 54, 37, { window: 'column', dome: '#268aca' }),
  lounge: building('Study Lounge', 'An airy lounge for general study sessions.', '#314e92', '#cfdef9', 'lounge', 'terrace', 'laptop', 51, 36, { window: 'glass', seating: true }),
  tech: building('Tech', 'The department’s blue technology building.', '#4285F4', '#b7d7ff', 'tech', 'solar-barrel', 'code', 59, 40, { window: 'glass' }),
  media: building('Media & Marketing', 'The media department’s red studio and satellite station.', '#EA4335', '#ffcfbf', 'media', 'barrel', 'camera', 57, 39, { window: 'panel', dish: true }),
  pr: building('PR & Activities', 'The department’s yellow activity center and banner hall.', '#FBBC04', '#fff0ae', 'pr', 'flags', 'megaphone', 60, 34, { window: 'column', banners: true }),
  cm: building('CM Experience', 'A green department center with a planted roof.', '#34A853', '#bcecc7', 'cm', 'garden-barrel', 'heart', 55, 41, { window: 'arch' }),
  observatory: building('Observatory', 'A stargazing dome with a telescope.', '#655096', '#e9d7fb', 'observatory', 'stars', 'star', 55, 41, { window: 'arch' }),
  greenhouse: building('Greenhouse', 'A glasshouse with visible plants and flowers.', '#38896b', '#c7f4de', 'glasshouse', 'glass', 'sprout', 57, 37, { window: 'greenhouse' }),
  community: building('Community Hall', 'A welcoming hall for gatherings and community engagement.', '#b96831', '#ffe0b9', 'hall', 'pediment', 'people', 64, 41, { window: 'arch', banners: true }),
  recreation: building('Recreation Center', 'A colorful building for games and study breaks.', '#a051b2', '#f8dcff', 'rec', 'sport', 'game', 59, 39, { window: 'display', banners: true }),
  tower: building('Clock Tower', 'A classical clock tower for tracking the study day.', '#3e5685', '#ffe2b5', 'clock', 'spire', 'clock', 23, 23, { window: 'arch', clock: true }),
  'wellness-center': building('Wellness Center', 'A green, airy space for balanced study habits.', '#439863', '#e2efd2', 'wellness', 'wellness', 'sprout', 65, 43, { window: 'greenhouse', seating: true }),
  house: building('Study cottage', 'A quiet cottage for focused work.', '#c87a54', '#ffe5c5', 'cafe', 'pediment', 'book', 39, 28, { window: 'arch' }),
  landmark: building('Campus pavilion', 'A roofed hall for campus celebrations.', '#a07451', '#ffe7bb', 'steps', 'flags', 'star', 49, 33, { window: 'column' }),
}

export const REFERENCE_BUILDINGS = Object.keys(BUILDING_DESIGNS).filter(id => id !== 'house' && id !== 'landmark')
export function buildingDesign(id) {
  return BUILDING_DESIGNS[id]
}

