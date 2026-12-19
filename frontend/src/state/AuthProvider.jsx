import { ClerkProvider, useAuth as useClerkAuth } from '@clerk/react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DEPARTMENTS } from '../data/config'
import { createStudySpaceApi, departmentIdFor } from './studySpaceApi'

const AuthContext = createContext(null)
const cookieSession = async () => null
const emptyProfile = { userId: null, displayName: '', departmentId: 'tech' }
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone

export function AuthProvider({ children }) {
  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  if (!publishableKey) return <MemberProvider getToken={cookieSession}>{children}</MemberProvider>
  const satellite = import.meta.env.VITE_CLERK_IS_SATELLITE === 'true'
  return <ClerkProvider publishableKey={publishableKey} isSatellite={satellite} satelliteAutoSync={satellite}
    domain={import.meta.env.VITE_CLERK_DOMAIN || undefined} signInUrl={import.meta.env.VITE_CLERK_SIGN_IN_URL || undefined}>
    <ClerkSession>{children}</ClerkSession>
  </ClerkProvider>
}

function ClerkSession({ children }) {
  const { getToken, isLoaded, sessionId } = useClerkAuth()
  return <MemberProvider key={sessionId ?? 'guest'} ready={isLoaded} getToken={getToken}>{children}</MemberProvider>
}

export function MemberProvider({ getToken, ready = true, base = import.meta.env.VITE_TIMERO_API_URL, children }) {
  const tokenProvider = useRef(getToken)
  tokenProvider.current = getToken
  const api = useMemo(() => createStudySpaceApi(() => tokenProvider.current(), base), [base])
  const [overview, setOverview] = useState(null)
  const [error, setError] = useState(null)
  const sequence = useRef(0)

  const refresh = useCallback(async signal => {
    const id = ++sequence.current
    try {
      const data = await api(`?zone=${encodeURIComponent(zone)}`, { signal })
      if (id === sequence.current && !signal?.aborted) {
        setOverview({ ...data, receivedAt: performance.now() })
        setError(null)
      }
      return data
    } catch (failure) {
      if (id === sequence.current && !signal?.aborted) {
        if ([401, 403].includes(failure.status)) setOverview(null)
        setError(failure)
      }
      throw failure
    }
  }, [api])

  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    const sync = () => { if (!document.hidden) void refresh(controller.signal).catch(() => {}) }
    void refresh(controller.signal).catch(() => {})
    document.addEventListener('visibilitychange', sync)
    return () => {
      controller.abort()
      sequence.current += 1
      document.removeEventListener('visibilitychange', sync)
    }
  }, [ready, refresh])

  const members = useMemo(() => {
    const totals = new Map(overview?.standings.overall.members.map(row => [row.publicId, row.elapsedMs / 60000]))
    return (overview?.members ?? []).map(row => ({
      id: row.publicId, userId: row.publicId, name: row.name, displayName: row.name,
      departmentId: departmentIdFor(row.departmentCode), titleId: row.titleId,
      totalMinutes: totals.get(row.publicId) ?? 0,
    }))
  }, [overview])
  const profile = members.find(member => member.id === overview?.currentMemberId) ?? emptyProfile
  return <AuthContext.Provider value={{ profile, members, departments: DEPARTMENTS, api, overview, refresh, error }}>
    {children}
  </AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
