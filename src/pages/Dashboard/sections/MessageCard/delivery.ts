import { verificationAction } from '../../../../data/contact';

interface Turnstile {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}

let loading: Promise<Turnstile> | undefined;

function loadTurnstile() {
  if (!loading) {
    loading = new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement('script');
      const timer = window.setTimeout(fail, 10000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        loading = undefined;
        reject(new Error('Turnstile unavailable'));
      }
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = () => {
        clearTimeout(timer);
        const api = (window as Window & { turnstile?: Turnstile }).turnstile;
        if (api) resolve(api);
        else fail();
      };
      script.onerror = fail;
      document.head.append(script);
    });
  }
  return loading;
}

async function verify(element: HTMLElement, sitekey: string, signal: AbortSignal) {
  const api = await loadTurnstile();
  signal.throwIfAborted();
  let id: string | undefined;
  let cancel: (() => void) | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      cancel = () => reject(new Error('Verification cancelled'));
      signal.addEventListener('abort', cancel, { once: true });
      id = api.render(element, {
        sitekey, theme: 'dark', action: verificationAction,
        appearance: 'interaction-only', retry: 'never',
        callback: resolve, 'error-callback': cancel, 'timeout-callback': cancel,
      });
      if (!id) cancel();
    });
  } finally {
    if (cancel) signal.removeEventListener('abort', cancel);
    if (id) api.remove(id);
  }
}

export async function deliver(text: string, reply: string, widget: HTMLElement, signal: AbortSignal, onSending: () => void) {
  const endpoint = '/api/message';
  const offline = 'Direct send unavailable.';
  let token: string;
  try {
    const config = await fetch(endpoint, { signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]) });
    if (!config.ok || !config.headers.get('content-type')?.includes('application/json')) return offline;
    const { sitekey } = await config.json();
    if (!sitekey) return offline;
    token = await verify(widget, sitekey, AbortSignal.any([signal, AbortSignal.timeout(90000)]));
  } catch {
    return 'Verification unavailable. Try again.';
  }
  try {
    signal.throwIfAborted();
    onSending();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, reply, token }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    });
    if (response.status === 429) return 'Please wait a minute before retrying.';
    if (response.status === 403) return 'Verification failed. Try again.';
    if (response.status === 400) return 'Check your message and email.';
    if (!response.ok) return offline;
    const result = await response.json();
    if (result.sent === true) return result.local ? 'preview' : 'sent';
  } catch {
    // A lost response can mean the server already accepted the email. Do not auto-retry.
  }
  return 'Delivery unconfirmed. Your draft is here.';
}
