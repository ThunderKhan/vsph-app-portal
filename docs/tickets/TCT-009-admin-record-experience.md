# TCT-009 — Admin record experience and verified filters

- Status: IN_REVIEW
- Base: reviewed local Compose branch `a3fa4c273d21e2e8535e48cbed0016bb88f7cbd4` (identity marks).
- Scope: owner-directed administration-only refinement; actual account/app/org management, no deployment or upstream merge.

## Outcome

Three compact, real management lists with a single Edit action, stable identities, native row/select-all checkboxes, truthful result counts and searchable field/operator/value facets. Every record has a dedicated inline edit page, genuine saved metadata and existing status/access controls. Creation forms adapt the supplied references using local VSPH components; no fictitious records or credentials.

## Write boundary

Administration frontend and route/DTO seam, shared BounceCheckbox (unchanged login visuals), additive nullable timestamp persistence and built-in app display metadata edit policy, relevant tests/docs. No downstream CRM/LMS data or authentication, new public endpoints, bulk mutation, paid dependency or production change.

## Acceptance

- [x] All three lists retain actual data columns, stable local avatar/organization/app marks, text-only status and aligned Edit-only action; no page subtitles or plus icons. Genuine empty states have original connected-node architectural art and one actual creation CTA. Filtered zero results have separate recovery.
- [x] Dedicated organization/application/user editors support validated inline save/cancel, protected immutable keys/entry paths/email, confirmed enable/disable and preserved organization membership/availability/direct/scoped access. Every sibling route checks the current actor and lease before presenting records.
- [x] Nullable UTC record creation/update metadata from actual entity writes; unknown legacy history remains null. Built-in app display name/description editable only by authorized superadmins; key/fixed product destination protected.
- [x] User-supplied TagsSelector role chip pattern and PrequelUI Animate multi-step pattern with directional progress, validation, Back, and verified final server submit; one compact organization form, two steps for apps/users, secure temporary credential shown only after real successful create.
- [x] User-supplied Filters searchable field/operator/value pattern and SmartFilterBuilder/table reference adapted to native VSPH/Phosphor: actual snapshot search/facets, AND/OR and date before/after null exclusion, editable/removable tokens, count, responsive stable columns, matching-only native checkboxes with mixed state. Reset selection on filter/search/logic/route/data changes; no bulk writes or storage.
- [x] Final frozen integrated local browser regression on actual MariaDB/Chromium (full durable script EXIT 0, independent exact filter/actor/mobile EXIT 0).
- [ ] Hosted Docker workflow for exact published review revision.

## Verification evidence

- Backend independently tested 33/33 real MariaDB checks, including exact built-in metadata policy and populated five→six schema migration, prior credential/session/role/grant/history preservation, actual date writes, legacy unknown dates, bootstrap-existing no-op and zero schema drift; 29/29 backend files byte-match reviewed backend `ccfc1bb`.
- Independent filter logic audit: 41 model assertions passed, including actual status/role/organization/app relationships, multi-condition AND/OR, exact/unknown/date ranges, Unicode search, duplicate labels and namespaced legacy-app vs no-availability sentinel.
- Final frozen TypeScript/Vite build passed (index-B-NGomkZ.js, index-BOMdDWpK.css). Full actual local `frontend/tests/admin_browser.py` EXIT 0: forms, inline editors, built-in path protection, true dated records, selection/filters, user role/disable/enable, protected grant/revoke, required password change, stale actor sibling navigation, mobile and no credential leak. Independent final actual browser EXIT 0 for all route filters, matching-only/identical-result selection reset, before/after/unknown dates, 320px popup and changed-cookie actor with prior snapshot withheld; zero mutations or external requests from filters. Hosted acceptance will follow review publication; do not infer production readiness from local evidence.
- No production data, credentials, deployed service, main merge or external mail changes. Existing local installations upgrade via the same ignored .env and volume using `docker compose up --build -d` after selecting the verified review branch; never recreate the volume.

See [contract](../15_MANAGEMENT_CONTRACT.md), [local Compose](../16_LOCAL_COMPOSE.md), [workflow](README.md), and [parallel rules](PARALLEL.md).
