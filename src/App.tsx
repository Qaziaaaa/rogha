import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Layout} from './components/Layout';
import {RoghaProvider} from './context/RoghaContext';
import {HomePage} from './pages/HomePage';
import {EventsPage} from './pages/EventsPage';
import {EventDetailPage} from './pages/EventDetailPage';
import {GalleryPage} from './pages/GalleryPage';
import {AboutPage} from './pages/AboutPage';
import {AdminPage} from './pages/AdminPage';
import {RegisterPage} from './pages/RegisterPage';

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
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </RoghaProvider>
    </ErrorBoundary>
  );
}
