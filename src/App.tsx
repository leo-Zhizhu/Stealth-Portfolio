import { lazy, Suspense, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout/Layout';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { Projects } from './pages/Projects/Projects';
import { About } from './pages/About/About';
import { Education } from './pages/Education/Education';

const Competitions = lazy(() => import('./pages/Competitions/Competitions'));

function App() {
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route 
          path="/dashboard" 
          element={
            <Dashboard 
              isFirstLoad={isFirstLoad} 
              setIsFirstLoad={setIsFirstLoad} 
            />
          } 
        />
        <Route path="/education" element={<Education />} />
        <Route path="/competitions" element={<Suspense fallback={null}><Competitions /></Suspense>} />
        <Route path="/projects" element={<Navigate to="/dashboard#projects" replace />} />
        <Route path="/projects/:projectId" element={<Projects />} />
        <Route path="/about" element={<About />} />
        {/* Fallback to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

export default App;
