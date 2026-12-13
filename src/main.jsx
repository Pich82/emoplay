import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { purgeRetiredEntries } from './data/progressTransfer.js';
import './styles/global.css';
import './styles/love-finale.css';

if (!purgeRetiredEntries()) {
  console.warn('No se pudo completar la limpieza de datos locales. Se reintentará al iniciar.');
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
