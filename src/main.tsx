import { Capacitor } from '@capacitor/core';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Only register the PWA service worker on web/browser builds.
// On native Capacitor Android, sw.js can race against local asset loading on first cold start.
if ('serviceWorker' in navigator) {
  if (Capacitor.isNativePlatform()) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((r) => r.unregister())))
      .catch((error) => console.error('Failed to unregister native service workers.', error));
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .catch((error) => console.error('Failed to register the web service worker.', error));
    });
  }
}

if (Capacitor.isNativePlatform()) {
  document.documentElement.style.setProperty('--safe-top', '0px');
  document.documentElement.style.setProperty('--safe-bottom', '0px');

  const nativeBridge = (window as Window & {
    CadenceWidgetBridge?: { onWebAppReady: () => void };
  }).CadenceWidgetBridge;
  nativeBridge?.onWebAppReady();
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  React.PropsWithChildren,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Cadence failed to render.', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center"
        >
          <h1 className="font-display text-headline-lg">Cadence could not start</h1>
          <p className="font-body text-body-md">
            Something went wrong while loading the app. Try reloading it.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-gutter-lg py-gutter-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary rounded-sm font-body text-label-lg"
          >
            Reload app
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>
  );
}
