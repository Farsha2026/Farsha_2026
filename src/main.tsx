import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import './index.css'
import App from './App.tsx'
import LanguageRouter from './lang-router.tsx'
import { TRPCProvider } from './providers/trpc'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TRPCProvider>
      <LanguageRouter>
        <App />
      </LanguageRouter>
    </TRPCProvider>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}
