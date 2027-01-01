import {lazy, Suspense} from 'react';
import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Layout} from './components/Layout';
import {RoghaProvider} from './context/RoghaContext';
import {HomePage} from './pages/HomePage';
import {EventsPage} from './pages/EventsPage';
import {EventDetailPage} from './pages/EventDetailPage';
import {GalleryPage} from './pages/GalleryPage';
import {AboutPage} from './pages/AboutPage';
import {RegisterPage} from './pages/RegisterPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({default: m.AdminPage}))
);

export default function App() {
  return (
    <ErrorBoundary>
      <RoghaProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:slug" element={<EventDetailPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route
                path="/admin"
                element={
                  <Suspense
                    fallback={
                      <div className="mx-auto max-w-md px-6 py-24 text-center text-sm text-[#755E4D]">
                        Loading portal...
                      </div>
                    }
                  >
                    <AdminPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </RoghaProvider>
    </ErrorBoundary>
  );
}
