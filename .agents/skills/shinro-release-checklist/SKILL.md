---
name: shinro-release-checklist
description: Update RELEASE_CHECKLIST.md for a Shinro feature, fix, or improvement. Use whenever a change alters behavior, configuration, schema, permissions, or UI, and when reorganizing or pruning the checklist.
---

# Shinro release checklist updates

Every feature or improvement updates `RELEASE_CHECKLIST.md` in the same change. The work is not complete until the affected checks are added and validated.

## Where to add items

Match the section to the change: environment (1), build/repo (2), public app and logging (3), registration/roles (4), login/session (5), dashboard (6), movies (7), series (8), music (9), collections (10), settings/account (11), authorization (12), responsive/accessibility (13), failure/scale (14), migration (15).

## Item format

One checkbox per check, written as an action followed by the result:

`- [ ] <Action, including the exact input or procedure>. Expected: <observable result>.`

Rules:

- Be explicit and testable: name routes, procedures, error codes (`NOT_FOUND`, `CONFLICT`, `FORBIDDEN`), and env values.
- Cover the applicable edge cases: empty, boundary, and invalid values; failure states of upstream services; permissions and cross-user access; feature flags on and off; migrations; mobile width and keyboard use.
- Check both the UI and the direct procedure call; client checks never replace server checks.
- Edit or delete items made obsolete by the change instead of adding contradicting ones. Do not leave references to removed features, fixed backlog IDs, or temporary notes.
- Do not store results, tester names, or dates in the checklist body beyond the Release Information block.
- Use ASCII text.

## Validate

Run the new checks manually (or state which could not be run), plus `pnpm lint`, `pnpm fmt`, `pnpm typecheck`.
