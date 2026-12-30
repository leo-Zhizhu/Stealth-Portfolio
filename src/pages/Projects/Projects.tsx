import type { ReactElement } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import './Projects.css';
import { SunlightCity } from './SunlightCity/SunlightCity';
import { LangAlpha } from './LangAlpha/LangAlpha';
import { NebulaFlow } from './NebulaFlow/NebulaFlow';
import { QuantumVision } from './QuantumVision/QuantumVision';

const projectPages = new Map<string, ReactElement>([
  ['sunlightcity', <SunlightCity />],
  ['langalpha', <LangAlpha />],
  ['nebulaflow', <NebulaFlow />],
  ['quantum-vision', <QuantumVision />],
]);

export function Projects() {
  const { projectId = '' } = useParams();
  return projectPages.get(projectId.toLowerCase()) ?? <Navigate to="/dashboard" replace />;
}
