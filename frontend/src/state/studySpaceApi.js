export function createStudySpaceApi(getToken, base = '') {
  return async (path = '', options = {}) => {
    const token = await getToken()
    const response = await fetch(`${base.replace(/\/$/, '')}/api/study-space${path}`, {
      method: options.method,
      credentials: 'same-origin',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
    if (!response.ok) {
      const detail = await response.json().catch(() => null)
      const error = new Error(detail?.error?.message || 'The study service could not complete the request.')
      error.status = response.status
      throw error
    }
    return response.status === 204 ? undefined : response.json()
  }
}

export const departmentIdFor = code => code === 'cme' ? 'cm' : code
