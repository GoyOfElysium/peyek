import { StoreProvider, useStore } from './lib/store'
import { ToastHost } from './components/ui'
import Auth from './pages/Auth'
import Home from './pages/Home'
import ClassShell from './pages/ClassShell'

function Router() {
  const { state } = useStore()
  const { page, classId } = state.nav
  const exists = classId && state.classes.some((k) => k.id === classId)
  return (
    <div className="min-h-screen bg-canvas">
      {page === 'auth' || !state.currentUserId ? <Auth /> : page === 'class' && exists ? <ClassShell /> : <Home />}
      <ToastHost />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Router />
    </StoreProvider>
  )
}
