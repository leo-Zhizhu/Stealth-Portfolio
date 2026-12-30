// Both React and the Worker need to recognize direct links, including project IDs.
export const pages = {
  dashboard: '/dashboard',
  education: '/education',
  competitions: '/competitions',
  music: '/music',
  projects: '/projects',
  about: '/about',
};

export const projectIds = ['bev-perception', 'explaining-markets', 'langalpha', 'sunlightcity'] as const;

const routes = new Set(['/', ...Object.values(pages), ...projectIds.map(id => `${pages.projects}/${id}`)]);

export function isPage(pathname: string) {
  // React Router matches decoded paths case-insensitively and ignores trailing slashes.
  try {
    return routes.has(decodeURI(pathname).toLowerCase().replace(/\/+$/, '') || '/');
  } catch {
    return false;
  }
}
