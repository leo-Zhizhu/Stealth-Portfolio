import { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { NotFound } from '../NotFound/NotFound';
import { projectLoaders } from './loadProject';
import './Projects.css';

const projectPages = Object.fromEntries(
  Object.entries(projectLoaders).map(([id, load]) => [id, lazy(load)]),
);

export function Projects() {
  const { projectId = '' } = useParams();
  const id = projectId.toLowerCase();
  if (!Object.hasOwn(projectPages, id)) return <NotFound />;
  const Study = projectPages[id];
  return <Suspense fallback={<p className="study-loading" role="status">Loading project…</p>}><Study /></Suspense>;
}
