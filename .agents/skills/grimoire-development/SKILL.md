---
name: grimoire-development
description: Use when planning, implementing, reviewing, or testing Grimoire gameplay, card effects, random rewards, new features, or Dark Fantasy UI.
---

# Grimoire Development

## When to use
Use this skill whenever adding a feature, changing a game rule or card effect, fixing a bug, or creating a new UI screen in Grimoire.

## Rules
1. Read the existing code, GDD, card database, README, master plan (if present), and DESIGN_ISSUES.md (if present) before changing relevant systems. Treat the GDD and card database as the design sources; report contradictions and request approval before changing gameplay rules or card data.
2. Preserve the 260 existing card definitions, stable Card IDs, and the 257-card reward pool (excluding NTR-01 through NTR-03). Do not invent, remove, or rebalance cards without approval.
3. Preserve seeded random rewards: Foundation, Build-weighted, and Open Random; three distinct offers, choose one or skip, and the GDD's rarity and pity rules. Reloading a saved run must not reroll rewards.
4. Keep game logic separate from React UI. Reuse existing TypeScript engine modules; do not replace working systems or add dependencies without a clear need.
5. For UI work, use Dark Fantasy with Skeuomorphic, Modern, and Illustrative elements. Prioritize readable card text, clear enemy Intent, HP, Mana, and accessible controls over decorative effects. Keep the test harness available for debugging.
6. Follow the approved MVP scope. Do not add online accounts, multiplayer, Supabase integration, or deployment unless explicitly requested. Do not hard-code credentials.
7. Before nontrivial changes, present a short plan listing affected files, dependencies, risks, and acceptance criteria. Wait for approval when planning only or proposing a design change.
8. Add regression tests for changed mechanics and edge cases. Run `npm test`, `npm run typecheck`, and `npm run build`. Never claim that every card is verified merely because the resolver registry is complete or the existing tests pass.

## Completion report
Report changed files, completed and pending work, actual test results, known issues, and any decisions needing approval. Do not silently alter source design documents or claim untested features work.
