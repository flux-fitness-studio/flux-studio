# Sanity webhook: keeping the chat's content up to date

When someone publishes, edits or deletes content in the Studio, Sanity calls `POST /api/sanity-webhook` on our site, and the chat's content in Supabase (`content_embeddings`) is reloaded within seconds (FLU-88). Nobody has to run `scripts/load-content.ts` by hand anymore.

Like a webhook in Express: Sanity sends a POST to a URL we give it. The difference is the signature check below.

## How it works

1. Someone publishes in the Studio.
2. Sanity sends a POST to our webhook URL, signed with a secret only Sanity and our site know.
3. The route checks the signature (Sanity's `@sanity/webhook` package). A missing or wrong signature gets **401**, and nothing is loaded, so nobody else can trigger it or run up AI costs.
4. It runs `loadContent()` (FLU-85): it reads everything from Sanity, embeds it and saves it in Supabase. Deleted or unpublished entries are removed.
5. It answers **200** with how many rows were saved (`rows`) and how many loads it took (`tries`), or **500** if something failed. On 500, Sanity tries again later.

**Why it reloads everything, not just the entry that changed:** chunks depend on each other. A class's row lists its coaches, and the Classes section row lists every class, so editing one coach changes class rows too. A full reload is about 50 rows in one embedding call: a few seconds and a fraction of a cent.

**Two publishes close together:** each starts a reload. If an older one finished last, it would save its older copy over the newer one. So the loader checks Sanity's fingerprint (each entry's ID and revision) before and after loading, and loads again if anything changed in between, up to 3 times. The response's `tries` says how many loads it took (usually 1). More in `docs/DECISIONS.md` (2026-12-22).

**Which database:** the route writes to whichever Supabase project that deployment's `SUPABASE_URL` points at. So each webhook URL decides the database:

| Webhook URL                       | Supabase project | When                     |
| --------------------------------- | ---------------- | ------------------------ |
| The `dev` branch's Vercel preview | flux-dev         | Now                      |
| `https://www.fluxstudio.fit`      | flux-live        | At launch (after FLU-96) |

## Setting it up

You need: Admin on the Sanity project, and access to the Vercel project's settings.

### 1. Make a secret

A long random value, for example:

```bash
openssl rand -hex 32
```

Never commit it or paste it in chat. Use a different secret for each webhook (dev and live).

### 2. Add it to Vercel

Vercel → the project → **Settings → Environment Variables** → add `SANITY_WEBHOOK_SECRET` with the secret, for the environment the webhook calls (**Preview** for the dev webhook, **Production** for the live one). Then redeploy that branch, because variables only apply to new deployments.

The deployment also needs `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (Preview has them already).

### 3. Check Deployment Protection

Preview links may be protected (Vercel → **Settings → Deployment Protection**). If they are, Sanity gets blocked before it reaches our route. Use Vercel's **Protection Bypass for Automation**: create a bypass secret there, then add it to the webhook URL as `?x-vercel-protection-bypass=<bypass secret>`. If previews are public, skip this.

### 4. Create the webhook in Sanity

[sanity.io/manage](https://www.sanity.io/manage) → the project → **API → Webhooks → Create webhook**:

| Field       | Value                                                                                                                                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name        | `Chat content (dev)` (or `(live)`)                                                                                                                                                                                      |
| URL         | the deployment's address + `/api/sanity-webhook`. For dev: the `dev` branch's preview address (Vercel → **Deployments** → the latest `dev` deployment → its branch domain, the one that stays the same between deploys) |
| Dataset     | `production`                                                                                                                                                                                                            |
| Trigger on  | Create, Update, Delete                                                                                                                                                                                                  |
| Filter      | `_type in ["faq", "class", "coach"] \|\| _id in ["studioDetails", "aboutSection", "classesSection", "coachesSection"]`                                                                                                  |
| Drafts      | off (only published changes)                                                                                                                                                                                            |
| HTTP method | POST                                                                                                                                                                                                                    |
| Secret      | the secret from step 1                                                                                                                                                                                                  |

The filter lists only what the loader reads: `CHAT_CONTENT` in `src/lib/sanity/contentForSearch.ts`. If that list changes, change this filter too.

### 5. Try it

Publish a small change in the Studio (for example, a word in an FAQ). Then:

- Sanity → the webhook → **Attempts**: the latest call should be **200**.
- Supabase → `content_embeddings`: that FAQ's rows have a new `updated_at`.
- Ask Fluxbot about it.

## Trying it on your laptop

Sanity can't reach `localhost`, so send a signed call yourself:

1. Add `SANITY_WEBHOOK_SECRET=<any random value>` to `.env.local` and restart `npm run dev`.
2. Sign and send a request with `encodeSignatureHeader` from `@sanity/webhook` (the route tests show how). An unsigned call should get 401; a signed one 200 with the row count.

This writes to whatever `SUPABASE_URL` in `.env.local` points at (flux-dev).

## Tests

`src/app/api/sanity-webhook/route.test.ts`: missing, wrong, tampered and badly formatted signatures are refused and nothing loads; a signed call reloads and reports the rows; a loader failure gives 500 without details; a deployment missing its variables refuses. `src/lib/loadContent.test.ts`: the fingerprint is checked before and after, and the loader loads again when Sanity changed meanwhile (an edit or a delete), giving up after 3 loads.
