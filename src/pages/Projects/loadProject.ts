export const loadBEV = () => import('./BEVPerception/BEVPerception');
export const loadMarkets = () => import('./ExplainingMarkets/ExplainingMarkets');

// Keep the two interactive studies out of the dashboard bundle.
export function warmProject(id: string) {
  const load = id === 'explaining-markets' ? loadMarkets : id === 'bev-perception' ? loadBEV : null;
  if (load) void load().catch(() => undefined);
}
