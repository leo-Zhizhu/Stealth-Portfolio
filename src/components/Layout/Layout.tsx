import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useMatch, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { pages } from '../../data/routes';
import './Layout.css';

export function Layout({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const { key, hash } = useLocation();
  const isDashboard = useMatch(pages.dashboard);
  const navigate = useNavigate();
  const canGoBack = window.history.state?.idx > 0;
  const navigationType = useNavigationType();
  const scrollPositions = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    const previousTop = scrollPositions.current.get(key);
    if (navigationType === 'POP' && previousTop !== undefined) {
      main.current?.scrollTo({ top: previousTop, behavior: 'instant' });
    } else if (target) {
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
    } else {
      main.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [key, hash, navigationType]);

  return (
    <div className="layout-container">
      {!isDashboard && (
        <button
          className="layout-back"
          type="button"
          aria-label="Back"
          title={canGoBack ? 'Back' : 'Back to Dashboard'}
          onClick={() => {
            if (canGoBack) {
              navigate(-1);
            } else {
              navigate(pages.dashboard, { replace: true });
            }
          }}
        >
          <ArrowLeft size={21} aria-hidden="true" />
        </button>
      )}
      <main
        ref={main}
        className="main-content"
        onScroll={event => scrollPositions.current.set(key, event.currentTarget.scrollTop)}
      >
        {children}
      </main>
    </div>
  );
}
