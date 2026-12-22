// POST /api/sanity-webhook: Sanity calls this when content is published,
// edited or deleted in the Studio, and the chat's content in Supabase is
// brought up to date right away (FLU-88). No more running load-content.ts by
// hand after every change.
// - It reloads everything with loadContent() (FLU-85), not just the entry that
//   changed: chunks depend on each other (a class's row lists its coaches, the
//   Classes section row lists every class), so editing a coach changes class
//   rows too. About 46 rows in one embedding call: a few seconds, a fraction of
//   a cent. loadContent also removes deleted or unpublished entries.
// - Only Sanity can trigger it: every call must carry a signature made with
//   SANITY_WEBHOOK_SECRET (Sanity's own @sanity/webhook checks it). Anything
//   else gets 401 and nothing is loaded, so nobody can run up AI costs.
// - It writes to whichever Supabase project this deployment's SUPABASE_URL
//   points at: the dev branch's preview → flux-dev; the live site → flux-live.
// - Errors give 500, so Sanity tries again later. It never says why.
// Setting up the webhook in Sanity and Vercel: docs/SANITY_WEBHOOK.md
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { createClient } from "@supabase/supabase-js";
import { loadContent } from "@/lib/loadContent";

export async function POST(request: Request) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  // Not set up on this deployment: refuse, so nothing loads unchecked.
  if (!secret || !url || !secretKey) {
    console.error("Sanity webhook: SANITY_WEBHOOK_SECRET or Supabase not set");
    return Response.json({ ok: false }, { status: 500 });
  }

  // The signature is made from the exact text Sanity sent, so read the body
  // as text (not JSON) before checking it. The body itself isn't needed:
  // whatever changed, everything is reloaded.
  const body = await request.text();
  const signature = request.headers.get(SIGNATURE_HEADER_NAME) ?? "";
  if (!(await isValidSignature(body, signature, secret))) {
    return Response.json({ ok: false }, { status: 401 });
  }

  try {
    const supabase = createClient(url, secretKey, {
      auth: { persistSession: false },
    });
    // tries: 1 unless Sanity changed while loading (see loadContent.ts).
    const { rows, tries } = await loadContent(supabase);
    return Response.json({ ok: true, rows, tries });
  } catch (error) {
    console.error("Sanity webhook: reloading the content failed", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
