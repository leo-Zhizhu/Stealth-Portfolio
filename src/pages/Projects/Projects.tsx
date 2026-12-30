import { lazy, Suspense, type ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { NotFound } from '../NotFound/NotFound';
import type { projectIds } from '../../data/routes';
import './Projects.css';
import { SunlightCity } from './SunlightCity/SunlightCity';
import { LangAlpha } from './LangAlpha/LangAlpha';
import { loadBEV, loadMarkets } from './loadProject';

const BEVPerception = lazy(loadBEV);
const ExplainingMarkets = lazy(loadMarkets);

const projectPages: Record<string, ReactElement> = {
  'bev-perception': <Suspense fallback={null}><BEVPerception /></Suspense>,
  'explaining-markets': <Suspense fallback={null}><ExplainingMarkets /></Suspense>,
  langalpha: <LangAlpha />,
  sunlightcity: <SunlightCity />,
} satisfies Record<typeof projectIds[number], ReactElement>;

export function Projects() {
  const { projectId = '' } = useParams();
  const id = projectId.toLowerCase();
  return Object.hasOwn(projectPages, id) ? projectPages[id] : <NotFound />;
}
