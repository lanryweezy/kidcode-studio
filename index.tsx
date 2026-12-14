import React from 'react';
import ReactDOM from 'react-dom/client';
import './src/i18n';
import './src/index.css';
import App from './src/App';
import ErrorBoundary from './src/components/ErrorBoundary';
import { ToastProvider } from './src/components/ui/Toast';
import { initErrorTracker } from './src/services/errorTracker';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

initErrorTracker();
const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
