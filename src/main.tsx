import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/playfair/opsz.css'
import '@fontsource-variable/playfair/opsz-italic.css'
import '@fontsource-variable/geist/wght.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/mynerve/400.css'
import './styles/base.css'
import './styles/chrome.css'
import './styles/scenes.css'
import './styles/works.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
