
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Use direct relative path to avoid URL construction errors in some environments
    navigator.serviceWorker.register('./service-worker.js')
      .then((registration) => {
        console.log('Sryun AI: SW registered with scope:', registration.scope);
      })
      .catch((error) => {
        // Log gracefully; SW failure shouldn't crash the app
        console.log('Sryun AI: SW registration skipped/failed:', error);
      });
  });
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
