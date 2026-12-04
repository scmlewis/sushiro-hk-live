import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const StorePage = lazy(() => import('./pages/StorePage.tsx'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/store/:id"
          element={
            <ErrorBoundary>
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center pattern-kikkou">
                    <div className="text-center">
                      <div className="w-8 h-8 border-4 border-[#aa151b] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    </div>
                  </div>
                }
              >
                <StorePage />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route path="*" element={<App />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch((err) => {
        if (import.meta.env.PROD) {
          console.warn('[ServiceWorker] Registration failed:', err);
        }
      });
  });
}
