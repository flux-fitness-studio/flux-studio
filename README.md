# Flux Studio Website

Website for Flux Studio, a fitness studio in Puerto Escondido, Mexico.

**Goal:** when someone in or visiting Puerto Escondido, Mexico searches
Google or asks an AI for a fitness studio, Flux Studio shows up first,
in Spanish and English.

- **Local SEO:** ranking in Google and Google Maps for Puerto Escondido searches
- **GEO** (generative engine optimization): showing up in AI answers like ChatGPT

Every tool in the stack was picked to serve that goal.

**Live site:** https://www.fluxstudio.fit (updates once a
week, when `dev` is merged into `main`)

## Getting started (first day)

1. Clone the repo and install everything (this also installs Prettier
   and ESLint, and sets up the hook that lints and formats every commit):
   ```bash
   git clone https://github.com/flux-fitness-studio/flux-studio.git
   cd flux-studio
   npm install
   ```
2. Open the folder in VS Code. When it asks to install the
   **recommended extensions** (Prettier, ESLint, and Tailwind CSS
   IntelliSense), click **Install**.
   Your files now format automatically every time you save.
3. Start the site and open http://localhost:3000:
   ```bash
   npm run dev
   ```
4. Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first branch. It
   covers our Git workflow, formatting, and TDD. Every pull request also
   gets a Vercel preview link, so you can see your branch as a real
   website ([how to find it](CONTRIBUTING.md#preview-links-vercel)).

## Docs

| File                                                           | What it covers                                                                         |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                                         | Rules for AI coding agents (approval first, workflow, TDD)                             |
| [CONTRIBUTING.md](CONTRIBUTING.md)                             | How we work: Git workflow, formatting, TDD, styling, and components                    |
| [docs/NEXTJS_FOR_REACT_DEVS.md](docs/NEXTJS_FOR_REACT_DEVS.md) | **New to Next.js? Start here.** How it differs from React + Express (SkillSync)        |
| [docs/TECH_STACK.md](docs/TECH_STACK.md)                       | Each tool and why it was picked                                                        |
| [docs/SANITY.md](docs/SANITY.md)                               | How content gets from Sanity to components (top box), then how the Studio's forms work |
| [docs/ROADMAP.md](docs/ROADMAP.md)                             | Phases: learn → MVP landing page → AI layer → full feature set                         |
| [docs/BRAND.md](docs/BRAND.md)                                 | Colors and fonts                                                                       |
| [docs/DECISIONS.md](docs/DECISIONS.md)                         | What we decided, why, and what's still open                                            |
| [docs/CHAT_PERSONA.md](docs/CHAT_PERSONA.md)                   | Fluxbot's persona: how the chat talks, and the safety questions it must pass           |
| [docs/SANITY_WEBHOOK.md](docs/SANITY_WEBHOOK.md)               | How publishing in Sanity updates the chat's content, and how to set up the webhook     |
| [docs/EVALS.md](docs/EVALS.md)                                 | How to test Fluxbot's answers with the eval runner, and when                           |

## Stack at a glance

Next.js (TypeScript) · Vercel · Sanity (headless CMS) · Supabase (Postgres, pgvector, scheduled jobs) · Vercel AI Gateway · GitHub Actions · Linear
