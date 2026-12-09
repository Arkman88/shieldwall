import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

import './style.css'

const container = document.getElementById('app')

if (container !== null) {
  const root = createRoot(container)

  root.render(<StrictMode><App /></StrictMode>)
  if (import.meta.hot) {
    import.meta.hot.dispose(() => root.unmount())
  }
}
