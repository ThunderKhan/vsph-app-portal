# Agent Skill Integration Guide

Source: [VSPH Leads pinned commit](https://github.com/vsph-global/vsph-leads/tree/99335d1b76e7858c6a74bdfff9a53316806a286d), .agents tree f66404c50deebf65b03e57dcd7e02bb57eca2713.

The source has 4,450 tracked files and 219 SKILL.md entrypoints. The commercial-workspace import retains **4,364 files, 218 entrypoints**, with 4,362 source files unchanged byte-for-byte (paths, modes and blob hashes). Two metadata files, skills-catalog.md and installation-report.json, remove only the excluded entry. Excluded 86 vendor files: complete .agents/skills/04-motion/motion-web and .agents/sources/feitangyuan/motion-web subtrees. The vendor license, [CC BY-NC 4.0 with explicit commercial software/workspace and commercial client-delivery restrictions](https://github.com/feitangyuan/motion-web/blob/536ef6551530ff0c6b091e2b7786d3ecc21f26fa/LICENSE), requires written commercial permission; none was established. No restricted material from that subtree is published or used. Original Leads source remains unchanged. Don't re-add it absent documented authorization.

Retained vendor notices/licenses are preserved. A targeted review of included LICENSE/NOTICE files found no additional explicit noncommercial-only restriction, not a comprehensive licensing opinion or warranty. Some retained tooling uses non-MIT terms, including copyleft/notice requirements; inspect individual license and source provenance before redistribution or execution. Do not label the entire library MIT. No skill scripts/installers executed.

Start with [catalog](../.agents/skills-catalog.md), [installation report](../.agents/installation-report.json), [AGENTS](../AGENTS.md) and [START](../START.md). Read task-relevant exact entrypoints/references.

Check source/destination/scope/path/content/mode counts, unexpected secret-bearing filenames, catalog and skill routes. Never execute vendored code because it exists; keep nested instructions scoped and exclude library from runtime bundles/test scans. Local [tracker](tickets/README.md) and [parallel rules](tickets/PARALLEL.md) govern workflow.

## Portal-specific addition

The [Better Microcopy](../.agents/skills/21-product/better-microcopy/SKILL.md) skill is imported separately from [rileycx/better-microcopy at f9b2acd00367720aee73ebc77cc2619f1fd75f0e](https://github.com/rileycx/better-microcopy/tree/f9b2acd00367720aee73ebc77cc2619f1fd75f0e). Exact upstream SKILL.md and author LICENSE are retained; the [author license](../.agents/sources/rileycx/better-microcopy/LICENSE) permits use, copy, modification and distribution for any purpose with or without fee. An _upstream.json records provenance; installation-report.json records this separate portal addition. No installer or hook executed. The Leads baseline remains 218 entrypoints; portal total is 219.

## Additional login review skills (follow-up)

Six exact entrypoints from three source repositories are pinned and installed after the initial login review. The source licenses and the OpenDesign checklist/example are preserved. No installers, hooks, HTML examples or external scripts executed; reference files are excluded from runtime bundles. See [login review](07_LOGIN_SKILL_REVIEW.md) for source revisions, use restrictions, decisions and findings. The 218-entrypoint Leads baseline remains distinct from seven portal-specific entrypoints (Better Microcopy + six login skills), for a total of 225. The noncommercial UX Patterns for Developers repository is not copied or used as vendored commercial material.
