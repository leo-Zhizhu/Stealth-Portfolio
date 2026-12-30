import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout/Layout';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { Projects } from './pages/Projects/Projects';
import { About } from './pages/About/About';
import { loadMusic } from './pages/Music/loadMusic';
import { Education } from './pages/Education/Education';
import { NotFound } from './pages/NotFound/NotFound';
import { pages } from './data/routes';

const Competitions = lazy(() => import('./pages/Competitions/Competitions'));
const Music = lazy(loadMusic);

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to={pages.dashboard} replace />} />
        <Route path={pages.dashboard} element={<Dashboard />} />
        <Route path={pages.education} element={<Education />} />
        <Route path={pages.competitions} element={<Suspense fallback={null}><Competitions /></Suspense>} />
        <Route path={pages.music} element={<Suspense fallback={null}><Music /></Suspense>} />
        <Route path={pages.projects} element={<Navigate to="/dashboard#projects" replace />} />
        <Route path={`${pages.projects}/:projectId`} element={<Projects />} />
        <Route path={pages.about} element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

export default App;
