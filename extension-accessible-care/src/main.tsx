import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@ext/App';
import '@ext/styles/tokens.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
