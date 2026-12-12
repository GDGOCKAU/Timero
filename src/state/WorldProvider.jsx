import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { CATALOG, isWorldObject, objectById, WORLD_OBJECTS } from '../data/worldObjects'
import { useAuth } from './AuthProvider'
import { useStudy } from './StudyProvider'
import { departmentRankings, personalCampusState, personalStudyMinutes } from './worldLogic'
import { personalStats } from './studyLogic'
import { findPlacementPlot, PLOTS } from '../components/campus2d/campus2dLayout'

const KEY = 'gdg-study-world-v1'
const WorldContext = createContext(null)
const seed = {
  maya: [{ id: 'maya-g1', itemId: 'garden', type: 'garden', ...PLOTS[1] }, { id: 'maya-t1', itemId: 'cherry', type: 'cherry', ...PLOTS[3] }],
  omar: [{ id: 'omar-t1', itemId: 'pine', type: 'pine', ...PLOTS[0] }, { id: 'omar-b1', itemId: 'bench', type: 'bench', ...PLOTS[4] }],
  aisha: [{ id: 'aisha-f1', itemId: 'fountain', type: 'fountain', ...PLOTS[2] }],
}
function load() {
  let saved
  try { saved = JSON.parse(localStorage.getItem(KEY)) } catch { /* Use seed worlds. */ }
  const placements = {}
  const inventory = { ...saved?.inventory }
  for (const [userId, items] of Object.entries({ ...seed, ...saved?.placements })) {
    const assigned = new Set()
    const waiting = []
    placements[userId] = []
    const assign = (item, plot) => {
      assigned.add(plot.id)
      placements[userId].push({ ...item, plotId: plot.id, x: plot.x, z: plot.z })
    }
    for (const item of items ?? []) {
      const preferred = findPlacementPlot(item)
      if (preferred && !assigned.has(preferred.id)) assign(item, preferred)
      else waiting.push(item)
    }
    for (const item of waiting) {
      const plot = PLOTS.find(candidate => !assigned.has(candidate.id))
      if (plot) {
        assign(item, plot)
      } else {
        const id = item.itemId ?? WORLD_OBJECTS.find(entry => entry.mesh === item.type)?.id
        if (id) inventory[userId] = [...new Set([...(inventory[userId] ?? []), id])]
      }
    }
  }
  return { placements, inventory,
    purchased: saved?.purchased ?? {}, ownedMeta: { maya: { avatars: ['avatar-night'], titles: ['title-owl'] }, omar: { avatars: ['avatar-focus'], titles: ['title-builder'] }, ...saved?.ownedMeta }, spent: saved?.spent ?? {} }
}
const metaKey = item => item.category === 'Profile titles' ? 'titles'
  : item.category === 'Character accessories' ? 'accessories' : 'avatars'
const equipmentSlot = {
  'Avatars': 'avatarId',
  'Profile titles': 'titleId',
  'Character accessories': 'accessory',
}
function owned(state, userId, item) {
  if (!isWorldObject(item.id)) return state.ownedMeta[userId]?.[metaKey(item)]?.includes(item.id) ?? false
  return Boolean(state.purchased[userId]?.includes(item.id) || state.inventory[userId]?.includes(item.id) ||
    state.placements[userId]?.some(placement => placement.itemId === item.id || (!placement.itemId && placement.type === item.mesh)))
}
export function worldReducer(state, action) {
  const { userId, itemId, points, minutes } = action
  if (action.type === 'purchase') {
    const item = objectById(itemId)
    if (!item || owned(state, userId, item) || minutes < item.hoursRequired * 60 ||
        points - (state.spent[userId] ?? 0) < item.price) return state
    const next = { ...state, spent: { ...state.spent, [userId]: (state.spent[userId] ?? 0) + item.price } }
    if (!isWorldObject(itemId)) {
      const key = metaKey(item)
      const meta = state.ownedMeta[userId] ?? {}
      return { ...next, ownedMeta: { ...state.ownedMeta, [userId]: { ...meta, [key]: [...(meta[key] ?? []), itemId] } } }
    }
    return { ...next, purchased: { ...state.purchased, [userId]: [...(state.purchased[userId] ?? []), itemId] },
      inventory: { ...state.inventory, [userId]: [...(state.inventory[userId] ?? []), itemId] } }
  }
  const plot = PLOTS.find(p => p.id === action.plotId)
  if (!plot) return state
  const list = state.placements[userId] ?? []
  if (list.some(p => p.id !== action.placementId && findPlacementPlot(p)?.id === plot.id)) return state
  if (action.type === 'move') {
    return { ...state, placements: { ...state.placements, [userId]: list.map(p => p.id === action.placementId ? { ...p, plotId: plot.id, x: plot.x, z: plot.z } : p) } }
  }
  const inventory = state.inventory[userId] ?? []
  const item = objectById(itemId)
  if (action.type !== 'place' || !item || !inventory.includes(itemId)) return state
  return { ...state, inventory: { ...state.inventory, [userId]: inventory.filter(id => id !== itemId) },
    placements: { ...state.placements, [userId]: [...list, { id: action.placementId, itemId, type: item.mesh, plotId: plot.id, x: plot.x, z: plot.z }] } }
}

export function WorldProvider({ children }) {
  const { sessions } = useStudy()
  const { profile, members, update } = useAuth()
  const userId = profile.userId
  const [state, dispatch] = useReducer(worldReducer, undefined, load)
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  const api = useMemo(() => {
    const minutes = personalStudyMinutes(sessions, userId)
    const { points } = personalStats(sessions, userId, Date.now())
    const campusFor = id => personalCampusState(sessions, id, members.find(m => m.id === id)?.departmentId)
    return {
      placements: state.placements[userId] ?? [], placementsFor: id => state.placements[id] ?? [],
      inventory: state.inventory[userId] ?? [],
      ownedItemsFor: id => CATALOG.filter(item => owned(state, id, item)),
      isEquipped: item => profile[equipmentSlot[item.category]] === item.id,
      equip: itemId => {
        const item = objectById(itemId)
        const slot = equipmentSlot[item?.category]
        if (!slot || !owned(state, userId, item)) return
        update({ [slot]: profile[slot] === itemId ? '' : itemId })
      },
      balance: Math.max(0, points - (state.spent[userId] ?? 0)),
      owns: item => owned(state, userId, item),
      departmentRankings: departmentRankings(sessions),
      personalCampus: campusFor(userId), personalCampusFor: campusFor,
      purchase: itemId => dispatch({ type: 'purchase', userId, itemId, points, minutes }),
      placeObject: (itemId, plotId) => dispatch({ type: 'place', userId, itemId, plotId, placementId: crypto.randomUUID() }),
      moveObject: (placementId, plotId) => dispatch({ type: 'move', userId, placementId, plotId }),
    }
  }, [state, userId, sessions, members, profile, update])
  return <WorldContext.Provider value={api}>{children}</WorldContext.Provider>
}
export function useWorld() {
  const value = useContext(WorldContext)
  if (!value) throw new Error('useWorld must be used within WorldProvider')
  return value
}
