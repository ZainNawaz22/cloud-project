import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { configureAmplifyRuntime } from './config/amplifyConfig';
import App from './App';
import './styles/app.css';

configureAmplifyRuntime();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
