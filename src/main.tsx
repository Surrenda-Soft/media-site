import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { invalidateClientCachesOnMinorOrMajorChange } from './services/cacheBust.ts'

invalidateClientCachesOnMinorOrMajorChange(__APP_VERSION__)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
