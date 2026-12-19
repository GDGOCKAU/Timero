import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DEPARTMENTS, departmentById } from '../data/config'
import { CURRENT_USER_ID, MEMBERS } from '../data/mockData'

const KEY = 'gdg-study-local-profiles'
const AuthContext = createContext(null)
const defaults = Object.fromEntries(MEMBERS.map(member => [member.id, {
  userId: member.id, displayName: member.name, departmentId: member.departmentId,
  avatarId: { maya: 'avatar-night', omar: 'avatar-focus' }[member.id],
  titleId: { maya: 'title-owl', omar: 'title-builder' }[member.id],
}]))
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.profiles) return { ...saved, profiles: { ...defaults, ...saved.profiles } }
    const prior = JSON.parse(localStorage.getItem('gdg-study-auth-prototype'))
    if (prior?.displayName && departmentById(prior.departmentId)) {
      return { selected: CURRENT_USER_ID, profiles: { ...defaults, [CURRENT_USER_ID]: {
        ...defaults[CURRENT_USER_ID], displayName: prior.displayName, departmentId: prior.departmentId,
      } } }
    }
  } catch { /* Use the fictional roster. */ }
  return { selected: null, profiles: defaults }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(load)
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])
  const api = useMemo(() => {
    const profile = state.profiles[state.selected] ?? state.profiles[CURRENT_USER_ID]
    return {
      profile, loggedIn: Boolean(state.selected), departments: DEPARTMENTS,
      members: Object.values(state.profiles).map(p => ({
        ...p, id: p.userId, name: p.displayName,
      })),
      login: (identifier) => {
        const match = Object.values(state.profiles).find(p =>
          p.userId === identifier || (p.email && p.email === identifier.trim().toLowerCase()))
        if (!match) return false
        setState(s => ({ ...s, selected: match.userId }))
        return true
      },
      register: ({ name, email, departmentId }) => {
        const address = email.trim().toLowerCase()
        if (!name.trim() || !departmentById(departmentId) ||
            Object.values(state.profiles).some(p => p.email === address)) return false
        const userId = crypto.randomUUID()
        setState(s => ({ selected: userId, profiles: { ...s.profiles, [userId]: {
          userId, displayName: name.trim(), email: address, departmentId,
        } } }))
        return true
      },
      update: (changes) => setState(s => ({ ...s, profiles: {
        ...s.profiles, [profile.userId]: { ...s.profiles[profile.userId], ...changes },
      } })),
      logout: () => setState(s => ({ ...s, selected: null })),
    }
  }, [state])
  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
