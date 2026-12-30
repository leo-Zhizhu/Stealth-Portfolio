import { inbox, messageLimit, verificationAction } from '../src/data/contact.ts';
import { isPage } from '../src/data/routes.ts';

interface Env {
  ASSETS: Fetcher;
  SITE_ORIGIN: string;
  CONTACT_FROM: string;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  CONTACT_LIMIT: RateLimit;
  EMAIL: SendEmail;
}

const maxBytes = 12 * 1024;
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;

function respond(status: number, data: object, headers = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

// Enforce the limit even for requests without a Content-Length header.
async function readMessage(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
  const input = JSON.parse(body + decoder.decode());
  if (!input || Object.keys(input).some(key => !['text', 'reply', 'token'].includes(key))) return null;
  const { text, reply = '', token } = input;
  if (typeof text !== 'string' || !text.trim() || text.length > messageLimit ||
      /[\p{Cc}]/u.test(text.replace(/[\n\r\t]/g, '')) ||
      typeof reply !== 'string' || reply.length > 254 || (reply && !emailPattern.test(reply)) ||
      typeof token !== 'string' || !token.trim() || token.length > 2048) return null;
  return { text: text.trim(), reply, token };
}

async function handle(request: Request, env: Env) {
  const url = new URL(request.url);
  // Serve one HTTPS origin for bookmarks and the Turnstile-protected form.
  if (url.hostname === 'www.ez4hal.com' || (url.hostname === 'ez4hal.com' && url.protocol === 'http:')) {
    url.protocol = 'https:';
    url.host = 'ez4hal.com';
    return Response.redirect(url.href, 308);
  }
  // Existing files are served before this handler. Serve the React shell for deep
  // links, preserving a real 404 for unknown pages and the JSON contract for APIs.
  if (!url.pathname.startsWith('/api/') && ['GET', 'HEAD'].includes(request.method)) {
    const known = isPage(url.pathname);
    if (!known && !request.headers.get('Accept')?.includes('text/html') &&
        request.headers.get('Sec-Fetch-Mode') !== 'navigate') return new Response(null, { status: 404 });
    const shell = await env.ASSETS.fetch(new URL('/', url), { method: request.method });
    if (known || !shell.ok) return shell;
    return new Response(shell.body, { status: 404, headers: shell.headers });
  }
  if (url.pathname !== '/api/message') return respond(404, { error: 'missing' });
  if (!['GET', 'POST'].includes(request.method)) {
    return respond(405, { error: 'method' }, { Allow: 'GET, POST' });
  }

  const local = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
  if (url.origin !== env.SITE_ORIGIN || !env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY ||
      !emailPattern.test(env.CONTACT_FROM) || !env.EMAIL || !env.CONTACT_LIMIT ||
      (!local && (url.protocol !== 'https:' || /^[123]x0+/.test(env.TURNSTILE_SECRET_KEY)))) {
    return respond(503, { error: 'unavailable' });
  }
  if (request.method === 'GET') return respond(200, { sitekey: env.TURNSTILE_SITE_KEY, local });
  if (request.headers.get('Origin') !== env.SITE_ORIGIN) return respond(403, { error: 'origin' });
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
    return respond(415, { error: 'format' });
  }
  if (Number(request.headers.get('Content-Length')) > maxBytes) return respond(413, { error: 'size' });

  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip && !local) return respond(403, { error: 'origin' });
  const limit = await env.CONTACT_LIMIT.limit({ key: ip || 'localhost' });
  if (!limit.success) return respond(429, { error: 'limit' }, { 'Retry-After': '60' });

  const message = await readMessage(request).catch(() => null);
  if (!message) return respond(400, { error: 'invalid' });

  const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: message.token }),
    signal: AbortSignal.timeout(7000),
  });
  if (!verification.ok) return respond(503, { error: 'verification' });
  const result = await verification.json<{
    success: boolean; hostname: string; action: string; metadata?: { result_with_testing_key?: boolean };
  }>();
  // Turnstile's published test keys return example.com and no action.
  const test = result.metadata?.result_with_testing_key === true;
  if (result.success !== true || (test ? !local :
      result.hostname !== url.hostname || result.action !== verificationAction)) {
    return respond(403, { error: 'verification' });
  }

  // Visitor input is plain text only. Never use it to set routing or email headers.
  const contact = message.reply ? `Reply address (unverified) — ${message.reply}` : 'No reply address supplied';
  await env.EMAIL.send({
    to: inbox,
    from: env.CONTACT_FROM,
    subject: 'New message from your portfolio',
    text: `${contact}\n\nVisitor message\n\n${message.text}`,
  });
  return respond(200, { sent: true, local });
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch {
      // Do not log drafts, tokens, addresses or provider errors.
      return respond(503, { error: 'service' });
    }
  },
} satisfies ExportedHandler<Env>;
