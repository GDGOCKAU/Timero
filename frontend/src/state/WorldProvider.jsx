import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { CATALOG, isWorldObject, objectById } from '../data/worldObjects'
import { useAuth } from './AuthProvider'
import { useStudy } from './StudyProvider'
import { personalCampusFromMinutes } from './worldLogic'
import { PLOTS } from '../components/campus2d/campus2dLayout'

const WorldContext = createContext(null)

function mapPlacements(items = []) {
  return items.flatMap(row => {
    const plot = PLOTS.find(candidate => candidate.id === row.plotId)
    const catalog = objectById(row.itemId)
    return plot && catalog ? [{ id: row.itemId, itemId: row.itemId, type: catalog.mesh, plotId: plot.id, x: plot.x, z: plot.z }] : []
  })
}

export function WorldProvider({ children }) {
  const { api, overview, profile, members, refresh } = useAuth()
  const study = useStudy()
  const [visits, setVisits] = useState({})
  const busy = useRef(false)
  const items = overview?.items ?? []
  const loadWorld = useCallback((id, signal) => {
    api(`/worlds/${encodeURIComponent(id)}`, { signal }).then(data => {
      if (!signal.aborted) setVisits(previous => ({ ...previous, [id]: data.items }))
    }).catch(() => {
      if (!signal.aborted) setVisits(previous => ({ ...previous, [id]: null }))
    })
  }, [api])

  async function mutate(path, method, body) {
    if (busy.current || !overview) return false
    busy.current = true
    try {
      await api(path, { method, body })
      return true
    } catch {
      return false
    } finally {
      await refresh().catch(() => {})
      busy.current = false
    }
  }

  const itemsFor = id => id === profile.id ? items : visits[id] ?? []
  const campusFor = id => {
    const member = members.find(candidate => candidate.id === id)
    return personalCampusFromMinutes(member?.totalMinutes ?? 0, id, member?.departmentId)
  }
  const place = (itemId, plotId) => mutate(`/placements/${encodeURIComponent(itemId)}`, 'PUT', { plotId })
  return <WorldContext.Provider value={{
    placements: mapPlacements(items), placementsFor: id => mapPlacements(itemsFor(id)),
    inventory: items.filter(row => row.kind === 'decoration' && !row.plotId).map(row => row.itemId),
    ownedItemsFor: id => CATALOG.filter(item => itemsFor(id).some(row => row.itemId === item.id)),
    isEquipped: item => items.some(row => row.itemId === item.id && row.equipped),
    equip: itemId => {
      if (!isWorldObject(itemId)) {
        const equipped = items.some(row => row.itemId === itemId && row.equipped)
        return mutate('/title', 'PUT', { itemId: equipped ? null : itemId })
      }
    },
    balance: overview?.stats.balance ?? 0,
    owns: item => items.some(row => row.itemId === item.id),
    departmentRankings: study.departmentRankings(),
    personalCampus: campusFor(profile.id), personalCampusFor: campusFor,
    purchase: itemId => mutate('/purchases', 'POST', { itemId }),
    placeObject: place, moveObject: place,
    loadWorld, worldUnavailable: id => visits[id] === null,
  }}>{children}</WorldContext.Provider>
}

export function useWorld() {
  const value = useContext(WorldContext)
  if (!value) throw new Error('useWorld must be used within WorldProvider')
  return value
}
