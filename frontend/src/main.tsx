import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { seedCrazyWeek } from './dev/seedCrazyWeek'
import { seedAvailability } from './dev/seedAvailability'

// DEV-ONLY: open the app with ?seed=crazy-week to load a busy demo week
// (see dev/seedCrazyWeek.ts). Runs before the app reads its saved data, then
// drops the flag from the address so a refresh doesn't run it again.
// import.meta.env.DEV is false in production builds, so this never ships.
if (import.meta.env.DEV) {
  const url = new URL(window.location.href)
  const seed = url.searchParams.get('seed')
  if (seed === 'crazy-week' || seed === 'availability') {
    if (seed === 'crazy-week') seedCrazyWeek()
    else seedAvailability() // ?seed=availability: full roster's availability + time off
    url.searchParams.delete('seed')
    window.history.replaceState(null, '', url)
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
