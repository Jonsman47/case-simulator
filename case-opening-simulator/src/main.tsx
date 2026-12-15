import { activate, preferredLanguage } from './i18n/language'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './game.css'
import './polish.css'
import App from './App.tsx'

void activate(preferredLanguage(), false).catch(()=>activate('en',false)).then(()=>createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
))
