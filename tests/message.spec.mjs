import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';

async function received(text) {
  const dir = '.wrangler/tmp/email';
  const files = await readdir(dir, { recursive: true });
  const messages = await Promise.all(files.filter(name => name.endsWith('.txt'))
    .map(name => readFile(dir + '/' + name, 'utf8')));
  return messages.filter(body => body.includes(text));
}

test.beforeEach(async ({page, request}) => {
  const config = await request.get('/api/message');
  expect(await config.json()).toEqual({ local: true, sitekey: '1x00000000000000000000AA' });
  await page.goto('/dashboard#message', { waitUntil: 'domcontentloaded' });
});

test('typed note passes Turnstile and appears once in the local email spool', async ({page}) => {
  const id = randomUUID();
  const text = '你好 👋\nHello Leo ' + id;
  const field = page.getByLabel('Message for Leo');
  await field.fill(text);
  await page.getByLabel('Your email for a reply (optional)').fill('test@example.org');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Preview only. Email simulated.')).toBeVisible({timeout: 20000});
  await expect(field).toHaveValue('');
  await expect.poll(() => received(id)).toEqual(['Reply address (unverified) — test@example.org\n\nVisitor message\n\n' + text]);
});

test('mobile voice revisions replace partial words, stop the track and send only reviewed text', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  // Keep the browser's Web Audio graph, substituting a stream and deterministic speech events.
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const source = ctx.createOscillator();
      const destination = ctx.createMediaStreamDestination();
      source.connect(destination);
      source.start();
      return destination.stream;
    };
    window.SpeechRecognition = class {
      start(track) {
        window.track = track;
        window.speak = transcript => this.onresult({ results: [[{ transcript }]] });
      }
      stop() { this.onend(); }
      abort() {}
    };
  });
  const send = page.getByRole('button', { name: 'Send message' });
  const field = page.getByLabel('Message for Leo');
  const id = randomUUID();
  await page.getByRole('button', {name: 'Message', exact: true}).click();
  await field.fill('Leo,');
  await page.getByRole('button', { name: 'Dictate a message' }).click();
  await page.getByLabel('Dictation language').selectOption('en-US');
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await page.waitForFunction(() => window.track?.readyState === 'live');
  await page.evaluate(() => window.speak('can we met'));
  await expect(page.locator('.voice-text')).toHaveText('Leo, can we met');
  await page.getByRole('button', { name: 'Use ASCII wave' }).click();
  await page.evaluate(() => window.speak('can we meet'));
  await expect(page.locator('.voice-text')).toHaveText('Leo, can we meet');
  await expect(send).toHaveCount(0);
  await page.getByRole('button', { name: 'Stop dictation' }).click();
  await expect(field).toHaveValue('Leo, can we meet');
  expect(await page.evaluate(() => window.track.readyState)).toBe('ended');
  const reviewed = 'Leo, can we meet? ' + id;
  await field.fill(reviewed);
  await send.click();
  await expect(page.getByText('Preview only. Email simulated.')).toBeVisible({timeout: 20000});
  await expect.poll(() => received(id)).toEqual(['No reply address supplied\n\nVisitor message\n\n' + reviewed]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('mic denial, blocked mail and throttling preserve the draft and provide a fallback', async ({page}) => {
  const field = page.getByLabel('Message for Leo');
  const draft = 'Keep me & this + that';
  await field.fill(draft);
  await page.evaluate(() => {
    window.SpeechRecognition = class {};
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  await page.getByRole('button', { name: 'Dictate a message' }).click();
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await expect(page.getByText('Allow microphone access or type instead.')).toBeVisible();
  await expect(field).toHaveValue(draft);
  await page.route('**/api/message', route => route.fulfill({status: 503}));
  const send = page.getByRole('button', { name: 'Send message' });
  await send.click();
  const link = page.getByRole('link', { name: 'Open email app' });
  await expect(link).toBeVisible();
  expect(new URL(await link.getAttribute('href')).searchParams.get('body')).toBe(draft);
  await page.route('**/api/message', route => route.request().method() === 'POST'
    ? route.fulfill({status: 429}) : route.continue());
  await send.click();
  await expect(page.getByText(/wait a minute/)).toBeVisible({timeout: 20000});
  await expect(field).toHaveValue(draft);
});

test('the footer stays one row across breakpoints and SPA links still work', async ({page}) => {
  for (const width of [320, 390, 700, 768, 1024, 1280, 1440, 1600]) {
    await page.setViewportSize({width, height: 850});
    const music = await page.locator('.music-card').boundingBox();
    const card = await page.locator('#message').boundingBox();
    expect(card.y).toBe(music.y);
    expect(card.height).toBe(music.height);
    expect(card.x).toBeGreaterThan(music.x + music.width);
    expect(card.x + card.width).toBeLessThanOrEqual(width);
  }
  await page.locator('.music-card').click();
  await expect(page).toHaveURL(/\/music$/);
  await page.reload();
  await expect(page).toHaveURL(/\/music$/);
  await page.goBack();
  await expect(page.getByLabel('Message for Leo')).toBeVisible();
});

test('cancelling a pending check keeps the text and makes no POST', async ({page}) => {
  const posts = [];
  await page.route('**/api/message', async route => {
    if (route.request().method() === 'POST') posts.push(route.request().url());
    await new Promise(resolve => setTimeout(resolve, 600));
    await route.continue();
  });
  const field = page.getByLabel('Message for Leo');
  await field.fill('Still editing');
  await page.getByRole('button', {name: 'Send message'}).click();
  await page.getByRole('button', {name: 'Cancel verification'}).click();
  await expect(field).toBeEditable();
  await expect(field).toHaveValue('Still editing');
  expect(posts).toHaveLength(0);
});

test('late permission after cancellation releases the microphone', async ({page}) => {
  await page.evaluate(() => {
    window.SpeechRecognition = class {};
    navigator.mediaDevices.getUserMedia = () => new Promise(resolve => {
      window.grantMic = () => {
        const stream = new AudioContext().createMediaStreamDestination().stream;
        window.track = stream.getAudioTracks()[0];
        resolve(stream);
      };
    });
  });
  await page.getByRole('button', { name: 'Dictate a message' }).click();
  await page.getByRole('button', { name: 'Start dictation' }).click();
  await page.getByRole('button', { name: 'Stop dictation' }).click();
  await page.evaluate(() => window.grantMic());
  await expect.poll(() => page.evaluate(() => window.track.readyState)).toBe('ended');
  await expect(page.getByLabel('Message for Leo')).toBeEditable();
});
