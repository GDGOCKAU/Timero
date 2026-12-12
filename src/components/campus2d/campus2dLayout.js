export const CAMPUS_VIEWBOX = '0 0 1600 1040'
export const CAMPUS_GROUND = 'M800 50 1546 500 800 950 54 500Z'
export const CAMPUS_BUILDING_SCALE = 1.06
export const DEPARTMENT_CAMPUS_BUILDING_SCALE = .74

export const BUILDING_LAYOUT = {
  tech: { icon: 'code', x: 570, y: 412 },
  media: { icon: 'camera', x: 1030, y: 412 },
  pr: { icon: 'megaphone', x: 522, y: 651 },
  cm: { icon: 'heart', x: 1078, y: 651 },
}

export const DEVU_NEAR = {
  tech: { x: 658, y: 512 },
  media: { x: 942, y: 512 },
  pr: { x: 645, y: 640 },
  cm: { x: 955, y: 640 },
}

// Reserve each vertical strip for the full silhouette at floor ten, including its caption.
export const PERSONAL_POSITIONS = {
  library: { x: 800, y: 336, scale: .81 },
  shop: { x: 800, y: 851, scale: .83 },
  cafe: { x: 305, y: 539, scale: .69 },
  lounge: { x: 1288, y: 522, scale: .64 },
  tech: { x: 545, y: 430, scale: .72 },
  media: { x: 1055, y: 430, scale: .72 },
  pr: { x: 536, y: 661, scale: .65 },
  cm: { x: 1064, y: 661, scale: .65 },
}
export const PERSONAL_LIGHTS = [[245, 598], [1355, 598], [727, 744], [873, 744]]
export const PERSONAL_TREES = [
  { x: 209, y: 510, size: 'lg', name: 'Large tree', id: 'tree-nw' },
  { x: 1391, y: 510, size: 'lg', name: 'Large tree', id: 'tree-ne' },
  { x: 541, y: 255, size: 'sm', scale: .76 },
  { x: 1059, y: 255, size: 'sm', scale: .76 },
  { x: 595, y: 234, size: 'sm', scale: .8 },
  { x: 1005, y: 234, size: 'sm', scale: .8 },
  { x: 211, y: 571, size: 'sm', variant: 'pine' },
  { x: 1389, y: 571, size: 'sm', variant: 'pine' },
  { x: 677, y: 197, variant: 'cherry', scale: .84 },
  { x: 923, y: 197, variant: 'cherry', scale: .84 },
  { x: 763, y: 414, size: 'sm', variant: 'pine' },
  { x: 837, y: 414, size: 'sm', variant: 'pine' },
  { x: 714, y: 874, size: 'sm', scale: .63 },
  { x: 886, y: 874, size: 'sm', scale: .63 },
]
export const PERSONAL_BUSHES = [
  { x: 130, y: 503, name: 'Shrub', id: 'bush-a' }, { x: 1470, y: 503 },
  { x: 343, y: 642 }, { x: 1160, y: 699 },
  { x: 718, y: 129, scale: .8 }, { x: 882, y: 129, scale: .8 },
]
export const PERSONAL_GARDENS = [
  { x: 723, y: 634, id: 'garden-a' }, { x: 877, y: 634, id: 'garden-b' },
  { x: 562, y: 487 }, { x: 1038, y: 487 },
]
export const PERSONAL_LANDMARKS = {
  fountain: { x: 800, y: 625 },
  pondBridge: { x: 554, y: 724 },
  playground: { x: 1046, y: 719 },
  gazebo: { x: 1264, y: 610, scale: .75 },
}

export const STRUCTURES_2D = [
  { id: 'library', type: 'library', name: 'Library', x: 800, y: 250, scale: .98 },
  { id: 'gdg-shop', type: 'shop', name: 'Shop', x: 800, y: 869 },
  { id: 'cafe', type: 'cafe', name: 'Break Café', x: 294, y: 551, scale: .78 },
  { id: 'study-lounge', type: 'lounge', name: 'Study Lounge', x: 1306, y: 551, scale: .78 },
]

// A small selection leaves the rest of the shared campus open for landscaping.
export const CAMPUS_COLLECTION_LOTS = [
  { type: 'coding-lab', x: 427, y: 437, scale: .82 },
  { type: 'observatory', x: 988, y: 315, scale: .89 },
  { type: 'greenhouse', x: 629, y: 798, scale: .82 },
  { type: 'recreation', x: 971, y: 798, scale: .82 },
]

export const DEPARTMENT_CAMPUS_POSITIONS = {
  tech: { x: 562, y: 358 },
  media: { x: 1138, y: 433 },
  pr: { x: 505, y: 651 },
  cm: { x: 1095, y: 651 },
  library: { y: 269 },
  shop: { y: 859 },
  cafe: { x: 289, y: 523 },
  lounge: { x: 1303, y: 523 },
}

export const LANDMARKS_2D = {
  fountain: { x: 800, y: 633 },
  pondBridge: { x: 531, y: 724 },
  playground: { x: 1075, y: 721 },
  gazebo: { x: 1240, y: 615 },
}

export const BENCHES = [[722, 588], [878, 588]]

export const DEPARTMENT_DEVU_NEAR = {
  tech: { x: 708, y: 412 },
  media: { x: 984, y: 468 },
  pr: { x: 657, y: 704 },
  cm: { x: 943, y: 704 },
}

export const TREES = [
  { x: 195, y: 491, size: 'lg', name: 'Large tree', id: 'tree-nw' },
  { x: 1405, y: 491, size: 'lg', name: 'Large tree', id: 'tree-ne' },
  { x: 459, y: 328, size: 'md', scale: 0.9 },
  { x: 1141, y: 328, size: 'md', scale: 0.9 },
  { x: 613, y: 270, size: 'sm', scale: 0.85 },
  { x: 1003, y: 243, size: 'sm', scale: 0.85 },
  { x: 188, y: 561, size: 'md', variant: 'pine' },
  { x: 1412, y: 561, size: 'md', variant: 'pine' },
  { x: 666, y: 210, variant: 'cherry' },
  { x: 934, y: 210, variant: 'cherry' },
  { x: 759, y: 350, size: 'sm', variant: 'pine' },
  { x: 841, y: 350, size: 'sm', variant: 'pine' },
  { x: 447, y: 678, size: 'sm' },
  { x: 1153, y: 678, size: 'sm' },
]

export const GARDENS = [
  { x: 619, y: 501, name: 'Flower garden', id: 'garden-a' },
  { x: 981, y: 501, name: 'Flower garden', id: 'garden-b' },
  { x: 614, y: 575 },
  { x: 986, y: 575 },
]

export const BUSHES = [
  { x: 130, y: 503, name: 'Shrub', id: 'bush-a' },
  { x: 1470, y: 503 },
  { x: 406, y: 668 },
  { x: 1153, y: 726 },
  { x: 685, y: 158, scale: 0.8 },
  { x: 915, y: 158, scale: 0.8 },
]

export const LIGHTS = [[252, 584], [1348, 584], [746, 748], [854, 748]]
export const DEPARTMENT_CAMPUS_LIGHTS = [[301, 574], [1299, 574], [747, 762], [853, 762]]

export const DEPARTMENT_GROVES = [
  { x: 343, y: 427, size: 'lg', variant: 'pine' },
  { x: 1300, y: 438, size: 'lg', variant: 'pine' },
  { x: 245, y: 599, size: 'sm' },
  { x: 1355, y: 599, size: 'sm' },
  { x: 375, y: 612, variant: 'cherry' },
  { x: 1230, y: 375, variant: 'cherry' },
  { x: 759, y: 913, size: 'sm', variant: 'pine' },
  { x: 841, y: 913, size: 'sm' },
]

export const DEPARTMENT_FLOWER_BEDS = [
  { x: 503, y: 539 },
  { x: 1097, y: 539 },
  { x: 706, y: 723 },
  { x: 894, y: 723 },
]

// Keep the saved plot keys stable while mapping each lot to a larger, separate area.
export const PLOTS = [
  { id: 'west', name: 'West lawn', x: -5.7, z: -0.4, svgX: 423, svgY: 641 },
  { id: 'east', name: 'East lawn', x: 5.7, z: -0.4, svgX: 1177, svgY: 641 },
  { id: 'north-west', name: 'Library west garden', x: -2.4, z: -3.8, svgX: 669, svgY: 362 },
  { id: 'north-east', name: 'Library east garden', x: 2.4, z: -3.8, svgX: 931, svgY: 362 },
  { id: 'plaza-west', name: 'West of plaza', x: -2, z: 0.9, svgX: 423, svgY: 451 },
  { id: 'plaza-east', name: 'East of plaza', x: 2, z: 0.9, svgX: 1177, svgY: 451 },
  { id: 'shop-west', name: 'Shop west garden', x: -1.6, z: 1.95, svgX: 665, svgY: 806 },
  { id: 'shop-east', name: 'Shop east garden', x: 1.6, z: 1.95, svgX: 935, svgY: 806 },
]

export function findPlacementPlot(placement) {
  const legacyShopPlot = placement.z === 3.1 && Math.abs(placement.x) === 1.8
  const plotId = placement.plotId ?? (legacyShopPlot ? (placement.x < 0 ? 'shop-west' : 'shop-east') : null)
  return PLOTS.find(plot => plot.id === plotId || (plot.x === placement.x && plot.z === placement.z))
}

export function placementToSvg(placement) {
  const plot = findPlacementPlot(placement)
  return plot ? { x: plot.svgX, y: plot.svgY } : null
}
