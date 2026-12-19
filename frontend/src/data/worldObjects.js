import { buildingDesign } from './buildingDesigns'

export const FLOOR_HOURS = 15
export const MAX_BUILDING_FLOORS = 10
export const DEVU_STAGE_HOURS = [0, 5, 15, 30, 60]
export const DEVU_COMPLETE_HOURS = DEVU_STAGE_HOURS.at(-1)
export const PERSONAL_DEVU_COLOR_HOURS = 2
export const POINT_MINUTES = 25

function item(id, name, category, hoursRequired, price, description, mesh = id) {
  return { id, name, category, hoursRequired, price, description, mesh }
}
function buildingItem(id, hoursRequired, price) {
  const { name, description } = buildingDesign(id)
  return item(id, name, 'Buildings', hoursRequired, price, description)
}
export const WORLD_OBJECTS = [
  item('tree', 'Small tree', 'Trees and plants', 0, 1, 'A shady tree for a walking path.'),
  item('large-tree', 'Broadleaf tree', 'Trees and plants', 2, 2, 'A wide canopy for your campus.'),
  item('pine', 'Pine tree', 'Trees and plants', 2, 2, 'Evergreen foliage with three stacked branches.'),
  item('cherry', 'Cherry blossom', 'Trees and plants', 5, 3, 'A tree covered in pink spring blossoms.'),
  item('bush', 'Flowering shrub', 'Trees and plants', 1, 1, 'A bright border planting.'),
  item('garden', 'Flower garden', 'Gardens', 1, 1, 'A planted flower bed.'),
  item('park', 'Community park', 'Gardens', 6, 4, 'Trees, flowering borders and a seat.'),
  item('botanical', 'Botanical garden', 'Gardens', 9, 5, 'A small collection of ornamental plants.'),
  item('bench', 'Bench', 'Decorations', 0, 1, 'A wooden seat for the plaza.'),
  item('streetlight', 'Streetlight', 'Decorations', 2, 2, 'A lantern that glows at night.', 'lamp'),
  item('statue', 'GDG monument', 'Decorations', 9, 5, 'A miniature GDG landmark.'),
  item('path', 'Walking path', 'Decorations', 0, 1, 'A short strip of stone paving.'),
  item('fountain', 'Fountain', 'Recreation objects', 4, 3, 'A stone pool with flowing water.'),
  item('pond', 'Pond and bridge', 'Recreation objects', 6, 4, 'A lily pond with a wooden crossing.'),
  item('playground', 'Swings and slide', 'Recreation objects', 5, 3, 'A small playground.'),
  item('gazebo', 'Gazebo', 'Recreation objects', 7, 4, 'A shaded gathering spot.'),
  item('picnic', 'Picnic area', 'Recreation objects', 3, 2, 'A table beside flowering plants.'),
  buildingItem('house', 4, 3),
  buildingItem('library', 10, 5),
  buildingItem('cafe', 7, 4),
  buildingItem('lounge', 8, 4),
  buildingItem('shop', 10, 5),
  buildingItem('innovation', 12, 6),
  buildingItem('recreation', 14, 7),
  buildingItem('community', 12, 6),
  buildingItem('greenhouse', 15, 7),
  buildingItem('observatory', 20, 9),
  buildingItem('tower', 25, 10),
  buildingItem('landmark', 30, 12),
  buildingItem('focus-tower', 9, 5),
  buildingItem('coding-lab', 11, 6),
  buildingItem('workshop-center', 13, 7),
  buildingItem('achievement-hall', 18, 8),
  buildingItem('collaboration-hub', 16, 8),
  buildingItem('leaderboard-arena', 22, 10),
  buildingItem('design-studio', 11, 6),
  buildingItem('devu-boutique', 12, 7),
  buildingItem('wellness-center', 17, 8),
]
export const STORE_AVATARS = [
  item('avatar-focus', 'Focus Master outfit', 'Avatars', 1, 1, 'A blue tech outfit.'),
  item('avatar-night', 'Night Owl outfit', 'Avatars', 4, 3, 'A red studio outfit.'),
  item('avatar-builder', 'World Builder outfit', 'Avatars', 8, 4, 'A yellow event outfit.'),
  item('devu-hat', 'Devu cap', 'Character accessories', 2, 2, 'A red cap for your Devu.'),
  item('devu-scarf', 'Devu scarf', 'Character accessories', 3, 2, 'A colorful scarf for your Devu.'),
]
export const STORE_TITLES = [
  item('title-focus', 'Focus Master', 'Profile titles', 2, 0, 'A title for your first two study hours.'),
  item('title-owl', 'Night Owl', 'Profile titles', 5, 0, 'A title for reaching five hours.'),
  item('title-builder', 'World Builder', 'Profile titles', 15, 0, 'A title for reaching the first floor milestone.'),
  item('title-champ', 'Department Champion', 'Profile titles', 50, 0, 'A title for fifty study hours.'),
]
export const CATALOG = [...WORLD_OBJECTS, ...STORE_AVATARS, ...STORE_TITLES]
export const objectById = id => CATALOG.find(entry => entry.id === id)
export const isWorldObject = id => WORLD_OBJECTS.some(entry => entry.id === id)

