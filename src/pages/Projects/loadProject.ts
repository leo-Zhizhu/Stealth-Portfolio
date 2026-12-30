import type { projectIds } from '../../data/routes';

export const projectLoaders = {
  'bev-perception': () => import('./BEVPerception/BEVPerception'),
  'explaining-markets': () => import('./ExplainingMarkets/ExplainingMarkets'),
  langalpha: () => import('./LangAlpha/LangAlpha'),
  sunlightcity: () => import('./SunlightCity/SunlightCity'),
} satisfies Record<typeof projectIds[number], () => Promise<unknown>>;

// Start downloading only the study a visitor points to or focuses.
export function warmProject(id: string) {
  if (Object.hasOwn(projectLoaders, id)) {
    void projectLoaders[id as keyof typeof projectLoaders]().catch(() => undefined);
  }
}
