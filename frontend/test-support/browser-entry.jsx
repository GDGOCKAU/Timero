import { createRoot } from 'react-dom/client'
import { TimeroRoot } from '../src/TimeroRoot'
import { MemberProvider } from '../src/state/AuthProvider'

const token = document.querySelector('meta[name="timero-isolated-session"]')?.content
if (!token) throw new Error('Open Timero through npm run test:isolated.')
const getToken = async () => token

function FixtureAccess({ children }) {
  return <MemberProvider getToken={getToken} base="">{children}</MemberProvider>
}

createRoot(document.getElementById('root')).render(<TimeroRoot AccessProvider={FixtureAccess} />)
