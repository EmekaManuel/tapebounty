import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './design/tokens.css'
import './design/base.css'
import './design/components.css'
import './app.css'
import App from './App'
import { WalletProvider } from './lib/wallet'
import { TxFlowProvider } from './lib/txflow'
import { LanguageProvider } from './i18n/context'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <WalletProvider>
        <TxFlowProvider>
          <App />
        </TxFlowProvider>
      </WalletProvider>
    </LanguageProvider>
  </StrictMode>,
)
