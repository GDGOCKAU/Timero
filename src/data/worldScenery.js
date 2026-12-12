import { objectById } from './worldObjects'

const sceneryTargets = {
  tree: 15,
  'campus-tree': 45,
  'small-pine': 60,
  'large-pine': 180,
  bench: 30,
  path: 25,
  cloud: 20,
  rock: 35,
  lawn: 15,
  plaza: 90,
}

export function scenerySelection(type, id, details = {}) {
  const item = objectById(type === 'lamp' ? 'streetlight' : type)
  return {
    kind: 'env',
    id,
    name: details.name ?? item?.name ?? type,
    description: details.description ?? item?.description,
    targetMinutes: sceneryTargets[type] ?? (item?.hoursRequired ? item.hoursRequired * 60 : 30),
    placed: details.placed,
  }
}

export function treeScenery(tree, id) {
  switch (tree.variant) {
    case 'cherry': return scenerySelection('cherry', id)
    case 'pine':
      if (tree.size === 'sm') return scenerySelection('small-pine', id, { name: 'Small pine tree' })
      if (tree.size === 'lg') return scenerySelection('large-pine', id, { name: 'Large pine tree' })
      return scenerySelection('pine', id)
    default:
      if (tree.size === 'sm') return scenerySelection('tree', id)
      if (tree.size === 'lg') return scenerySelection('large-tree', id)
      return scenerySelection('campus-tree', id, { name: 'Campus tree' })
  }
}
