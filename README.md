# Aurora Arcade — Phase 4

Phase 1 established the public arcade shell and React foundation. Phase 2A added Star Collector, Phase 2B made Memory Lane playable, and Phase 3 adds an optional, browser-side constellation discovery. The original birthday experience remains preserved at `/birthday.html`.

## Run locally

Requires Node.js 20.19+ (or 22.12+) and npm.

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

Vite builds the arcade at `/` and preserves the original birthday experience at `/birthday.html`. When deploying the React app to a static host, configure unknown application paths such as `/games/star-collector` to fall back to `index.html`; keep `birthday.html` directly available. No deployment provider or production deployment is configured in this repository.

## Routes and current behavior

- `/` — responsive arcade homepage, featured entries, and the link to the future private-world preview.
- `/games` — catalog generated from the typed catalog data.
- `/games/star-collector` — playable, keyboard- and touch-friendly 60-second collection game. Gather 12 stars while avoiding comets; the local best score is saved in versioned browser storage.
- `/games/memory-lane` — playable memory-matching game with Easy (6 pairs), Medium (8), and Hard (12), elapsed time, moves, pair count, explained score, and local personal records per difficulty.
- `/discover` — unlisted constellation puzzle. It remains incomplete until both optional clues have been found; direct visits do not grant progress.
- `/our-little-world-preview` — atmospheric, non-sensitive teaser preserved from Phase 3.
- `/our-little-world` — invitation-only route with a Supabase session and active database-membership check; fails closed without configuration. The Phase 4 shell contains no private couple content.
- `/sign-in`, `/invite#token=…`, `/auth/callback` — invitation-only magic-link flow. Legacy query-token invitations are accepted and cleaned from the address bar.
- Unknown paths — friendly not-found page.
- `/birthday.html` — preserved static birthday experience with gift-opening, memory forest, scrapbook, wish garden, JSON content, original styling, and generated forest artwork.

The arcade and birthday experience use separate style sheets and entry points. Arcade routes are code-split and show a small loading state while a page chunk loads. A skip link, labelled navigation, visible focus states, responsive layouts, and reduced-motion handling are included.

## Completed earlier phases

- **Phase 1:** React/Vite/TypeScript foundation, responsive Aurora Arcade shell and catalog, route boundaries, tests, and the original birthday experience retained at `/birthday.html`.
- **Phase 2A:** Star Collector is a complete keyboard- and touch-playable arcade game with its isolated engine and local personal-best score.
- **Phase 2B:** Memory Lane is a complete matching game with three difficulties, accessible controls, elapsed time, moves, score, mismatch cleanup, and per-difficulty local records.

## Structure

```text
src/
  app/                 Routes, loading, and not-found states
  features/arcade/     Catalog, homepage, layout, and game-card component
  features/games/      Individual game route boundary
  features/discovery/  Clue definitions, progress storage, puzzle, and portal reveal
  features/auth/       Supabase session, invitation UI, and protected route boundary
  features/couple-world/ Separate future private-world visual boundary
  styles/              Arcade tokens and global styles
  test/                Test environment setup
assets/                Existing birthday artwork and media folders
css/, js/, data/       Existing birthday experience, retained in place
```

Each game is isolated under `src/features/games/`: Star Collector's rules and canvas renderer are separate from React controls, and Memory Lane's typed board rules and versioned record helper are separate from its presentation. Discovery clue definitions, progress storage, puzzle validation, and the portal view are separated under `src/features/discovery/`. Add catalog entries in `src/features/arcade/gameCatalog.ts`.

## Phase 3 discovery

The Star Collector clue is a faint three-star line near the upper sky. Touching its central star records `star-path` without affecting score, hazards, timer, or victory conditions. Memory Lane's Crescent moon pair records `memory-reflection` when matched; the pair exists at all three difficulty levels. A small, non-navigation whisper link appears in the games after at least one clue is found.

Progress is stored under the versioned `aurora.discovery.progress.v1` local-storage key as clue IDs and a solved flag. Values are validated, duplicate clues are ignored, and storage errors fall back to tab-memory progress so the games remain playable. A storage-event subscription keeps open tabs in sync and is removed when its final subscriber unmounts. Automated tests can call `resetDiscoveryProgressForTests()`; it removes only the discovery key and does not clear game records.

Puzzle logic is configured in `src/features/discovery/clues.ts`: the star clue contributes the west-horizon → rising-light → zenith fragment, and the Memory Lane clue continues from the shared zenith → falling-light → east-horizon. `puzzle.ts` derives the single accepted path from those fragments, deduplicating their shared zenith. The player-facing instructions describe the shape without presenting an answer key. Wrong taps are retryable; completion enables an animated, reduced-motion-safe portal reveal.

The puzzle and portal are client-side discovery UX only, not security controls. The teaser is now `/our-little-world-preview`; the puzzle's portal still points to `/our-little-world`, which performs independent server-backed authentication and membership checks. Browser storage, puzzle completion, and React state never grant access.

## Original-project audit

The workspace contained a static, dependency-free HTML/CSS/JavaScript birthday experience. There was no React app, package manifest, build system, test runner, router, or deployment configuration. Git is initialized on `main` but had no commits; all existing files were untracked. The original root page and its related files were preserved before the root entry was migrated.

Existing features include the welcome and gift-opening transition, the JSON-driven Memory Forest and scrapbook, an interactive Wish Garden, optional synthesized tones, and a placeholder for a later birthday phase. `js/cake.js` remains in place as legacy code, but the current birthday page has no cake scene and does not load that module. The existing `data/memories.json` entries reference sample photo paths; no personal photos, audio tracks, or sound files were present. The only image asset was the generated `assets/textures/memory-world-backdrop.png`. Asset folders for photos, music, sounds, fonts, icons, SVGs, videos, and Lottie data were empty apart from `.gitkeep` markers.

## Current limits

- Star Collector best score is local to the current browser and is not an account-backed leaderboard.
- Memory Lane personal records are local to the current browser and are not global leaderboards.
- Discovery progress is local to the browser profile and can be changed by the user; it does not secure routes or data.
- Multiplayer, private couple-world content, and cloud persistence are not implemented. Supabase itself is not configured in this repository.
- The birthday site's referenced sample photos have not been supplied, so browser image slots may show empty placeholders until personal files are added under `assets/photos/`.
- This project has no deployment host configuration. Configure SPA path fallback at the chosen host before publishing.

## Phase 4: Supabase setup

No real Supabase project credentials are stored here. Until configured, the private route fails closed and the public arcade, games, discovery, and birthday site continue to work.

1. Create a Supabase project. Copy `.env.example` to `.env.local` and fill `VITE_SUPABASE_URL`, the browser-safe anon/publishable key in `VITE_SUPABASE_ANON_KEY`, `VITE_PRIVATE_SPACE_ID` (`00000000-0000-4000-8000-000000000001` from the migration), and the exact deployed origin in `VITE_APP_URL`. Never put a service-role/secret key in a `VITE_` variable.
2. Apply both migrations in order (`202610180001_private_world.sql`, then `202610180002_atomic_invitation_issuance.sql`) using the Supabase SQL editor or `supabase db push` after linking a project. They create isolated tables, default-deny RLS, a non-public media bucket (10 MiB; declared image MIME types), a service-role-only atomic invitation finalizer, and a transactional rolling-hour issuance limit. No rollback drops data; plan a reviewed reverse migration and export data first.
3. **Pre-deployment gate — public Auth signups must be disabled in Supabase Auth settings.** The frontend's `shouldCreateUser: false` only constrains this UI; it cannot enforce project-wide signup policy or block direct Auth API calls. After changing the project setting, test the direct Auth endpoint using the public anon key and a disposable test email: `curl -i "$SUPABASE_URL/auth/v1/signup" -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" --data "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}"`. Deployment is blocked unless the endpoint rejects signup and the test user is absent from Auth users. Then configure the email provider and allow the exact `VITE_APP_URL/auth/callback` redirect URL (plus local development URL as needed). Test provider deliverability separately.
4. Install/link the Supabase CLI and deploy `issue-invitation`, `redeem-invitation`, and `complete-invitation`. The checked-in `supabase/config.toml` disables platform JWT pre-validation so each function applies its intentional auth rule: issuance and completion validate the user JWT in code, while redemption is anonymous but requires a 256-bit random one-time token, intended email, and expiry. Set `APP_ORIGIN` to the canonical app origin only (for example `https://arcade.example`, no path/query); production must use HTTPS. Explicit loopback HTTP origins are accepted for local development. Functions reject missing/malformed values and do not derive redirect URLs from request headers. Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to functions; the service key must remain server-side. New invitation URLs put the token in the fragment, which is removed from the address bar on load; it is held only in per-tab session storage until successful redemption so a refresh can resume. Legacy query-token links are accepted once and immediately cleaned for compatibility. The raw token is still sent only in the request to the trusted redemption Edge Function; do not add analytics or token logging.
5. Create the owner in Supabase Auth, then bootstrap one owner membership in the SQL editor, replacing the UUID: `insert into public.private_space_memberships(space_id,user_id,role,status) values ('00000000-0000-4000-8000-000000000001','<AUTH_USER_UUID>','owner','active');`. Browser roles have no membership mutation grants. The owner may call `issue-invitation` with a valid JWT and JSON `{ "email": "recipient@example.com", "spaceId": "00000000-0000-4000-8000-000000000001", "expiresInDays": 3 }`. Share the returned link privately; it expires in at most seven days. Accepting it asks Supabase Auth to send its confirmation email; delivery is not claimed unless the provider is configured.
   To revoke an unredeemed invitation, use the SQL editor to set its row to `status='revoked'`. To revoke a member, set that user's membership `status='revoked'`; the route rechecks on focus/visibility and subsequent database/storage requests are denied by RLS. Do not re-enable revoked membership by reusing an invite; issue a new one.
6. Set the same four browser variables in production. Vercel/Netlify must rewrite app routes to `/index.html` while leaving `/birthday.html`, `/data/*`, and `/assets/*` untouched. Do not cache authenticated HTML/API responses in a shared cache. Future Storage signed URLs should have short expiry; already-issued URLs remain usable until expiry even if membership is revoked.

### Private media prerequisite

The private bucket is intentionally empty; no upload UI or personal media is included. Supabase's `allowed_mime_types` checks declared MIME metadata, not the actual file signature. Before future uploads or inline display, add trusted server-side content-signature validation and safe content-serving behavior (including restrictive content types/disposition); keep the bucket private and continue to enforce membership on every Storage request.

### Verification status

- `npm test` and `npm run build` are repository-local checks; they do not prove live Supabase configuration.
- With Supabase CLI and local Docker installed, run `supabase start`, `supabase db reset`, and `supabase test db`. `supabase/tests/private_world_rls.sql` checks anonymous denial, member scope, membership/invitation read isolation, and revoked access. `supabase/tests/invitation_issuance_limit.sql` checks the ten-invitation rolling-hour limit in one transaction.
- The SQL test is not a concurrent integration test. Before production, use a dedicated local project and issue at least 12 simultaneous owner-authorized `issue-invitation` requests inside one hour; verify exactly ten succeed and the rest receive a rate-limit response. Do not reuse production invitations for this test.
- Invitation delivery, concurrent redemption against Postgres, Auth callback behavior, and Storage API access still require a configured local or dedicated Supabase project and email provider. They have not been exercised in this workspace. Do not describe the live integration as verified until those checks pass.
- If a service key is exposed, rotate it in Supabase immediately, update Edge Function secrets, inspect logs/access, and remove it from published history. Browser publishable keys are not privileged; RLS is the data boundary.
#   A u r o r a  
 