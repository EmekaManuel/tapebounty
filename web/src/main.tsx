import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/tokens.css'
import './design/base.css'
import './design/components.css'
import './app.css'
import App from './App'
import { WalletProvider } from './lib/wallet'
import { TxFlowProvider } from './lib/txflow'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WalletProvider>
      <TxFlowProvider>
        <App />
      </TxFlowProvider>
    </WalletProvider>
  </StrictMode>,
)
