# Dashboard messages

Readers can type or dictate a message at `/dashboard#message`, edit it, add an optional return email, and press the up arrow. The only destination is **zhizhu0730@gmail.com**. The Worker sends a plain-text email with the subject **New message from your portfolio**. Copy the optional address from the body to answer the reader. Treat it as unverified.

## Production

[Open the live form](https://ez4hal.com/dashboard#message). The sender is `portfolio@ez4hal.com`. The destination is verified with Cloudflare Email Service. The Turnstile secret lives in the Worker, outside Git. The public widget key and allowed origin live in [wrangler.jsonc](wrangler.jsonc). Check `https://ez4hal.com/api/message` for the public key and `local: false`. A successful GET alone does not confirm delivery.

A live check requires a real browser. Submit a unique phrase and confirm that same phrase in Gmail. Automated tests use Cloudflare's testing keys solely on localhost. Never replace the production keys for testing. The message endpoint only accepts the canonical origin. HTTP and www page requests redirect to HTTPS on the apex domain.

## Setup for a new account or domain

The local preview cannot deliver real mail. Cloudflare needs your domain, your confirmation in Gmail, and a Turnstile key pair. You never need to give the website access to your Gmail account.

1. **Verify Gmail.** In Cloudflare, open **Compute → Email Service → Email Routing → Destination Addresses**. Add `zhizhu0730@gmail.com` and click the verification link in that inbox. [Cloudflare’s destination address instructions](https://developers.cloudflare.com/email-service/configuration/destination-addresses/) cover the process. [Workers Free supports verified recipients](https://developers.cloudflare.com/email-service/platform/pricing/).
2. **Set up the sender.** Use a domain on the same Cloudflare account, for example one bought through Registrar. Open **Compute → Email Service → Email Sending → Onboard Domain**. Review the proposed DNS records, especially if the domain already handles mail. Wait for Cloudflare to confirm the domain is active. Choose a sender such as `portfolio@yourdomain.com`. Use the [sending domain setup guide](https://developers.cloudflare.com/email-service/get-started/send-emails/).
3. **Create a [Managed Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)** for the exact public hostname readers will visit. Keep the secret key private. Configure a single canonical HTTPS hostname and redirect other public aliases there.
4. **Set three public values** under `vars` in [wrangler.jsonc](wrangler.jsonc). Replace the examples below with your values. Leave the email binding restricted to your verified Gmail address.

   | Variable | Example or source |
   | --- | --- |
   | `SITE_ORIGIN` | `https://yourdomain.com` with no path or trailing slash |
   | `CONTACT_FROM` | `portfolio@yourdomain.com` on the active sending domain |
   | `TURNSTILE_SITE_KEY` | The widget's public site key |

5. **Publish through GitHub and Workers Static Assets.** Push the reviewed project to the portfolio repo when ready. Connect its root directory to **Workers & Pages** as `stealth-portfolio`, with production branch `main`, Node 22.19 or newer, build command `npm run lint && npm test && npm run build` and deploy command `npx wrangler deploy`. Attach the public hostname under **Settings → Domains & Routes**. Keep the [asset binding](wrangler.jsonc) and `/api/*` rules so page links and the message endpoint both work.
6. **Save the private key** in the deployed Worker under **Settings → Variables and Secrets → Add → Secret**. Name it `TURNSTILE_SECRET_KEY`, paste the widget secret and deploy the update. Use the [Worker secret settings](https://developers.cloudflare.com/workers/configuration/secrets/). Keep this out of Git, browser code, build output, and any variable starting with `VITE_`.
7. **Confirm receipt.** Open the public dashboard in a private window. Send a short typed note with a unique phrase, then dictate a second note and edit one word before sending. Look for both emails in Gmail, including Spam. Verify the optional address, subject and edited wording. The success indicator means Cloudflare accepted the email. Checking Gmail confirms inbox delivery.

The production configuration disables `workers.dev` and version preview URLs. When moving to another domain, update both custom domains in `wrangler.jsonc`, the redirects in `worker/index.ts`, and the production test URL in `playwright.config.mjs`. The form offers a mail app link when direct delivery is unavailable.

## Local checks

Run these commands in the portfolio repository with Node 22.19 or newer and Google Chrome installed.

```sh
npm ci
npm run lint
npm test
npm run test:e2e
npx wrangler deploy --dry-run
npm run preview:worker
```

- Open [the simulated dashboard](http://127.0.0.1:8787/dashboard#message) using the exact IP and port shown. The preview command uses [Cloudflare’s public Turnstile test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) and [Wrangler's local mail simulator](https://developers.cloudflare.com/email-service/observability/local-development/sending/). It never sends a real email. Use synthetic text. Wrangler prints the recipient and the path to the local copy in the ignored `.wrangler/` directory.
- `npm run test:e2e` builds the app, starts the local Worker if needed, and uses Chrome. It needs internet access for Turnstile. It checks the simulated email files for both typed and edited dictated text. Automated speech events use a generated stream and deterministic words so tests never need a personal microphone.
- `npm run dev` and `npm run preview` run Vite alone. Use those for styling, dictation, and the mail app fallback. Rebuild and run `npm run preview:worker` for the complete send flow.

## Behavior and troubleshooting

- Speech uses [browser speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) and requires microphone permission on HTTPS or localhost. The browser may send audio to its speech service. The portfolio receives only submitted text, the optional address and the verification token. There are no audio files, transcripts in site storage, or R2 dependencies. If recognition fails, type or use keyboard dictation.
- Dictation lasts up to 60 seconds per take. Switching away stops capture. The text limit is 1,500 UTF-16 code units. Failed sends keep the draft in the current form until you navigate away or reload. A network timeout can leave delivery uncertain. Check before retrying to avoid duplicates.
- The Worker checks the exact origin, request format and size, [Turnstile result, action and hostname](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). It [rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) submission attempts per IP to five per minute per Cloudflare location. This is a best-effort limit. Users cannot set any email headers or change the recipient.
- If direct send fails, check the origin, widget hostname, secret, sender domain and Gmail verification. A GET to `/api/message` on the configured host should return the public site key and `local: false`. A 503 can indicate missing configuration. A 403 can indicate a failed challenge. A 429 means to wait one minute. Allow `challenges.cloudflare.com` if a content blocker prevents verification.
