import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {
  checkForAppUpdateAndReload,
  installAutoUpdateOnVisibility,
  invalidateClientCachesOnVersionChange,
} from './services/cacheBust.ts'

invalidateClientCachesOnVersionChange(__APP_VERSION__)
void checkForAppUpdateAndReload(__APP_VERSION__)
installAutoUpdateOnVisibility(__APP_VERSION__)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
