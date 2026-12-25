# Phase 3 discovery feature boundary

This feature contains public, optional clue progression and a client-side constellation puzzle. The two clue fragments are defined in `clues.ts`; the puzzle path is derived from their fragments in `puzzle.ts`, joining at the shared zenith. `progress.ts` owns the versioned browser-local progress format and storage-event subscription. `resetDiscoveryProgressForTests()` clears only the discovery key.

The Star Collector mark and Memory Lane crescent-pair milestone call the progress API but do not depend on successful persistence. The `/discover` route is intentionally absent from the public navigation and does not manufacture progress for direct visits. The portal leads to `/our-little-world`, where independent authentication and membership checks apply. Discovery never provides authentication, authorization, or private-data protection.
