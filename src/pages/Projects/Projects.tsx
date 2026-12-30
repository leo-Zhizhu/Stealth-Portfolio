import { lazy, Suspense, type ReactElement } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import './Projects.css';
import { SunlightCity } from './SunlightCity/SunlightCity';
import { LangAlpha } from './LangAlpha/LangAlpha';
import { loadBEV, loadMarkets } from './loadProject';

const BEVPerception = lazy(loadBEV);
const ExplainingMarkets = lazy(loadMarkets);

const projectPages = new Map<string, ReactElement>([
  ['bev-perception', <Suspense fallback={null}><BEVPerception /></Suspense>],
  ['explaining-markets', <Suspense fallback={null}><ExplainingMarkets /></Suspense>],
  ['langalpha', <LangAlpha />],
  ['sunlightcity', <SunlightCity />],
]);

export function Projects() {
  const { projectId = '' } = useParams();
  return projectPages.get(projectId.toLowerCase()) ?? <Navigate to="/dashboard" replace />;
}
