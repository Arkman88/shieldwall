import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const App = lazy(() => import('./App').then(({ App }) => ({ default: App })))

const container = document.getElementById('app')

if (container !== null) {
  const root = createRoot(container)

  root.render(<StrictMode><Suspense fallback={<p role="status">Загрузка поля боя…</p>}><App /></Suspense></StrictMode>)
  if (import.meta.hot) {
    import.meta.hot.dispose(() => root.unmount())
  }
}
