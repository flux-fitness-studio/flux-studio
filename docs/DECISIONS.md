# Decisions

What we decided, why, and what's still open. Newest first.
Ask the team before changing a decision, then add a new entry instead of editing the old one.

## 2026-12-10: AI assistant setup

### One Supabase database, with pgvector

- **Decision:** one Postgres database in Supabase with the `vector` extension (pgvector) turned on. No separate vector database.
- **Two tables:**
  - **Content pieces:** one row per piece of Sanity content (one FAQ, one class, one coach…). Holds the text, its language, the Sanity ID it came from, and its embedding in a `vector(1536)` column.
  - **Saved questions and answers:** question, answer, language and time. No names or emails.
- **Why:** one place to back up, one set of keys, and the Sanity webhook can update a piece's text and its embedding in one write.

### AI models go through Vercel's AI Gateway

- **Decision:** call both models through Vercel's AI Gateway with the AI SDK (`ai` package), not directly through OpenAI. No OpenAI account or key needed.
- **Why:** one connection for both models, switching models to test them is a one-word change, prices match OpenAI's (no markup), and prepaid credits work as a spending cap.
- **Keys:** `AI_GATEWAY_API_KEY` in `.env.local` for local work; on Vercel the site connects automatically.

### Chat model: GPT-6 Luna (`openai/gpt-6-luna`)

- **Decision:** our first choice for writing answers. We confirm it by running our test questions in EN and ES.
- **Why:** OpenAI's cheapest, fastest GPT-6 model (about $0.10 per million tokens in, $0.50 out).

### Embedding model: text-embedding-3-small (`openai/text-embedding-3-small`)

- **Decision:** turns content pieces and visitor questions into embeddings (1536 numbers each).
- **Why:** cheap ($0.02 per million tokens), handles English and Spanish, and our content is small.
- **Rule:** content and questions must use the same embedding model. Changing it means reloading all content (seconds, under a cent).

### Paying for the AI: AI Gateway credits

- **How it works:** the gateway has its own prepaid balance on the studio's Vercel team, separate from the Pro plan (the Pro plan's included usage doesn't cover it).
- **Plan:** test on the free monthly credit (about $5). Before launch, the studio owner loads a small amount with auto top-up **off**, so the balance is our spending cap.
- **Expected cost:** under a few dollars a month at studio traffic.

### Still open

- Who on the Vercel team buys credits (part of FLU-76)
- Whether embedding models are covered by the free credit
- One Supabase database for dev and the live site, or two
