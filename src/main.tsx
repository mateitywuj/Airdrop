import { createRoot } from 'react-dom/client';
import { initAppKit } from './config/appkit';
import App from './App.tsx';
import './index.css';

// Initialize Reown AppKit (WalletConnect v2) before React renders when configured.
initAppKit();

createRoot(document.getElementById('root')!).render(<App />);
