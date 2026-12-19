export function AccessMessage({ error, ready, retry, t }) {
  if (!error) return !ready && <p className="timer-message" role="status">{t.connecting}</p>
  const status = error.status
  const message = status === 401 ? t.authError : status === 403 ? t.restricted : t.connectionError
  const signIn = status === 401 && import.meta.env.VITE_CLERK_SIGN_IN_URL
  return <div className="timer-message" role="status">
    <p>{message}</p>
    {signIn ? <a href={signIn}>{t.signIn}</a> :
      <button className="text-button" type="button" onClick={retry}>{t.retry}</button>}
  </div>
}
