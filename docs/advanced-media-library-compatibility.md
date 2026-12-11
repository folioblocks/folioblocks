# Advanced Media Library compatibility preview

Started 4 December 2026 on `develop/1.7.0`. The [action plan](advanced-media-library-action-plan.md) now has a browsing preview plus an initial native categories/tags implementation. This is not the complete Advanced Media Library or a release sign-off.

## Modular DataViews and WordPress Core

Both media interfaces use the modular DataViews package. Chromium fixtures loaded the official WordPress 7.0 and 7.1 assets without Gutenberg, rendered the dashboard, applied a Format filter, and confirmed a selection in the editor picker. A separate local WordPress 7.2 core fixture opened the modular picker. The fixtures mock media REST responses.

WordPress 6.9 lacks the required `wp-theme` script and rejects a private API opt-in used by the modular dependency. The Advanced Media Library is therefore available from WordPress 7.0. Older versions supported by the plugin retain native WordPress media selection. The plugin-wide minimum is still WordPress 6.5.

## Test locally

Run `nvm use` and `npm run build`, then visit **Media > Advanced** with an account that can upload files on a Business/Agency installation. No configuration is required. The feature registers native attachment taxonomies without converting existing media. Organization is stored only when users explicitly create terms or assign files; native media and metadata workflows remain available, and no physical files move.

## Implemented slice

- An independent non-block app entry preserves the existing block and script-module builds.
- DataViews grid/table, title/date sorting, search, server pagination (40 by default, maximum 100), generated thumbnails, and explicit file-type navigation.
- Image previews default to fitting the whole image. View options > Original aspect ratio switches between Fit (on) and Fill (off). Responsive `srcset` candidates exclude derivatives whose proportions differ from the attachment, and measured card widths let the browser select sharper previews on high-density screens. Existing generated sizes are reused; the full image is a fallback only when no proportional derivative is available. Videos have native playback previews; other non-image files use a generated thumbnail when available, otherwise a file icon.
- Titles link to the native attachment edit screen; Add Media links to native upload.
- Individual media menus offer Move to Trash or Delete permanently according to WordPress's media trash policy (including the native REST trashability filter). A named-file confirmation precedes deletion. The protected endpoint rechecks visibility, entitlement, and `delete_post`, rejects mismatched confirmation modes, and delegates to the native media REST deletion route. Results, selection, and category/tag counts refresh afterward. Permanent deletion removes the actual media through WordPress and cannot be undone.
- Business/Agency entitlement plus `upload_files` checks on the page, assets, and read endpoint. Native `/wp/v2/media` edit-context validation, permissions, filters, and pagination remain authoritative through internal REST dispatch. No arbitrary client core parameters are forwarded.
- Hierarchical categories, flat tags, folder colors, independent category/tag filters, and exact recursive unique category counts. Category/tag filters intersect with MIME and search. Counts are stable editable-library totals, independent of active filters.
- Create, rename, delete, reparent, and edit folder colors through protected dialogs. Deletion removes the term's direct assignments and reparents children to its parent without deleting attachments.
- Folder colors use WordPress ColorPalette: active theme and Global Styles colors (with eight named fallback presets when none are usable), a custom visual picker with precise color entry, and Clear to restore the default. Opaque CSS colors are normalized to hex; contextual and translucent colors are omitted. Existing saved folder colors remain unchanged when the theme changes. Alpha is disabled to match the server's hex-color validation. A local SlotFillProvider/Popover slot keeps the custom picker inside the term modal. Browser checks cover preset/custom save and reopen, Clear producing an empty/default value, and modal focus behavior.
- Explicit current-page selection and additive category/tag assignment or targeted removal, with 100-ID request batches, per-item permission results, no-op detection, and retryable errors. Selection clears on page/query changes; switching presentation preserves it. This first iteration deliberately uses page-scoped selection; the proposed cross-page policy remains future work.
- Category/tag columns are available in DataViews properties. The screen uses the existing shared translation loader; all four bundled locales include the new UI and server messages.
- Premium packaging strips the generated app directory. CSS is enqueued only on the Advanced screen, with `wp-components` as a dependency and RTL output.

Documents currently means PDF, plain text, CSV, RTF, Word, Excel, PowerPoint, and OpenDocument text/spreadsheet/presentation MIME types; archives and executable application formats are excluded. This is a proposed M0 default, not a finalized release policy.

## Package and compatibility findings

| Component | Version / result |
| --- | --- |
| Node / npm | 22.23.5 / 12.2.3 |
| `@wordpress/scripts` | 37.3.0 |
| `@wordpress/dataviews` | Exactly pinned to 22.2.0 |
| Local WordPress | 7.2-RC4; not a stable-version certification |
| PHP syntax | New PHP files and plugin bootstrap pass PHP 7.4 syntax checks |
| Advanced Media Library minimum | WordPress 7.0 with core assets, without Gutenberg |

The modular `@wordpress/dataviews` entry is bundled by Webpack. Core React and the handles listed in each generated asset manifest remain external. DataViews CSS is imported through Sass and generated for both text directions.

The production JavaScript is about 219 KiB gzipped for the picker and 230 KiB for the dashboard. Webpack still reports size warnings against the uncompressed assets.

## Validation and outstanding work

Run the read-only local integration checks with a working local PHP/database connection:

```sh
/Applications/MAMP/bin/php/php8.3.30/bin/php scripts/tests/advanced-media-library.php
```

Checks cover anonymous denial, all five MIME filters, result bounds, native REST result parity, invalid query rejection, the forwarded-parameter allowlist, and registered script dependencies. They require a premium Business/Agency installation and an existing administrator; the script switches the in-process user only and makes no media/settings writes.

Standalone PHP 7.4 access checks cover default availability:

```sh
/Applications/MAMP/bin/php/php7.4.33/bin/php scripts/tests/advanced-media-library-access.php
```

These cover premium entitlement, free/lower-tier/Business/Agency plans and `upload_files`. A headless browser harness using the local site's registered assets (including active Gutenberg replacements) and synthetic media rendered the grid, switched to table through the accessible layout menu, and rendered at 390 px without horizontal page overflow or JavaScript runtime errors. This is a package rendering smoke test, not a certification of the live administration screen or minimum-core compatibility.

`node --test scripts/tests/advanced-media-previews.mjs` covers proportional preview selection for landscape/portrait/panoramic images, cropped-image rejection, responsive candidates, missing derivatives, and non-image fallbacks. Browser checks confirm the Original aspect ratio toggle changes CSS from contain to cover.

## Organization implementation and checks

Taxonomies `fbks_media_category` and `fbks_media_tag` have no public archive, native admin editing surface, or core REST exposure. Category color uses `fbks_folder_color` term metadata. A namespace collision fails closed. The custom routes require the feature flag, Business/Agency entitlement, and upload access. Term management additionally requires the mapped `fbks_manage_media_terms` capability (administrators/editors through `manage_categories`). Assignment uses `fbks_assign_media_terms` (mapped to `upload_files`) plus attachment-specific edit permission and the shared visible-media index.

The visibility service applies native attachment REST query restrictions and per-attachment edit capability checks. Results and sidebar counts use that same set of editable, `inherit`-status attachments, including unattached uploads and excluding trash. A category count is a set union over all descendants. Newest/title ordering includes attachment ID as a deterministic tie break. Public core media responses do not gain category/tag fields; direct memberships are added only to the protected custom response.

The index is request-local and uncached across requests/users. It scans attachments in 500-record chunks and batches relationship reads; there is no query per term. This prioritizes correct permission-scoped counts for the first iteration. It is not yet a 100k-file performance solution: visibility scans, large ID constraints, unpaginated term loading, and ancestor set memory require profiling and optimization before large-library release.

Local integration checks create temporary attachment records without uploaded files, a temporary author, and isolated terms, and clean them up in `finally`:

```sh
/Applications/MAMP/bin/php/php8.3.30/bin/php scripts/tests/advanced-media-organization.php
node --test scripts/tests/advanced-media-organization.mjs scripts/tests/advanced-media-previews.mjs
```

Passed: native term CRUD/color validation, hierarchy cycle rejection, nested and overlapping unique counts, combined MIME/category/tag filtering, native REST restrictions, additive/idempotent updates, repeated targeted removal, batch bounds, trash/restore, restricted-author result/count visibility, partial permission failures, hidden core taxonomy routes, and deletion with child reparenting. Tree tests cover duplicate folder names, descendant exclusion, orphan handling, and malformed cycles.

A synthetic browser workspace also passed nested category creation, category/tag assignment, recursive counter refresh, intersecting filter requests, tag creation/rename/confirmed deletion, and mobile overflow checks, with no JavaScript runtime errors. Native-site integration tests cover the storage/API separately. Minimum WordPress compatibility, every custom permission plugin, and the complete license lifecycle are not certified by these tests.

Still deferred: compensating undo, cross-page selection, automatic upload refresh, attachment-edit dialogs, term-list pagination, and broader performance/accessibility/security hardening. Before release, complete minimum/latest-stable core tests with/without Gutenberg, package validation, large-library profiling, and the remaining M0/M1/M4 acceptance criteria. The initial count, term permission, page-selection and deletion defaults remain subject to product review.

## Media deletion checks (7 December 2026)

`scripts/tests/advanced-media-delete.php` verifies native trash and permanent deletion, anonymous and object-capability denial, item action metadata, confirmation-mode mismatch rejection, and refreshed result/count visibility. It creates only temporary attachment records without uploaded files plus an isolated category, and cleans these fixtures up. No real media files are used by the tests.

A synthetic browser workspace also passed the per-item three-dot action, named-file confirmation, cancel-without-request, correct force flags for both modes, list/count refresh, hidden deletion for unauthorized items, and error handling with the dialog remaining usable. No JavaScript runtime errors were observed. Deletion is intentionally excluded from bulk actions in this iteration. New messages are included in all four bundled language catalogs.

## Drag assignment (7 December 2026)

Drag a media preview onto an existing category or tag button. A selected file carries the current explicit page selection; an unselected file carries only itself. A count badge shows the payload, valid targets highlight, and a collapsed category expands after 650 ms of hovering. Expansion does not assign. Escape or ending a drag outside a target cancels it. File Type buttons, headings, and organization-wide All buttons are not assignment targets. This feature assigns files; it does not drag/reorder category terms.

Drops use the same permission-protected additive assignment endpoint as the keyboard/touch bulk controls, preserving all prior memberships and file URLs. Duplicate drops are idempotent. Only a live drag session started inside this app is accepted; external payloads are ignored. Concurrent submissions are blocked while a drop is pending. Partial failures retain a retry action for only the failed IDs; connection failures refresh the workspace and allow safely retrying the same explicit IDs. These controls do not yet offer compensating undo.

The preview renderer has a stable component identity so React drag-state updates do not replace the source DOM node during native dragging. The workspace retains rows during refresh and intersects selection with the returned page; loading/error states disable assignment. Retry uses Notice's `actions` API rather than rendering a hook-based Button as part of its spoken message, avoiding a runtime failure with the installed Gutenberg components.

## Video previews (8 December 2026)

Grid video cards begin with a decoded, paused reference frame and a centered Play button, without native controls or autoplay. The whole resting preview is draggable, matching other media; there is no separate drag handle. A short browser-side seek loads an early frame without generating thumbnail files or requiring a server-side video processor. A readable featured image remains available as the native poster while media loads.

Play activates native inline controls and starts from the beginning. Dragging is disabled for that card while its player is active. Pausing or reaching the end returns to the draggable frame preview, with keyboard focus returning to Play where appropriate. Native timeline interactions are allowed to finish before treating a paused state as Stop. Starting another video pauses the previous one and returns it to preview. Stopping exits standard fullscreen/picture-in-picture modes when applicable. Keyboard playback events do not trigger DataViews selection.

Table cells offer a Preview video button opening a larger native player in a modal. DataViews' decorative thumbnail border no longer intercepts clicks inside this app. Unsupported/missing video sources show a centered video-specific error and a link to the native media details screen. Other unpreviewable file cards have not been redesigned; their visual treatment remains a product discussion.

Headless browser checks passed initial paused state, native controls, contained playback and time progression for a generated MP4 and the existing library video. They also passed the table player open/close flow and invalid-video fallback, with no JavaScript runtime errors. The real-video test used the site's own origin to respect browser local-network restrictions. No uploaded files or attachment data were modified. PHP 7.4 syntax, production build and four language catalog checks pass; the existing bundle-size warnings remain.

The two-state refinement additionally passed decoded non-black frame checks before Play, actual drag assignment from the resting frame without starting playback, removal of the drag icon, control activation, keyboard pause/reset, seeking, natural completion/reset, and table modal playback. Both the generated clip and existing library video passed. Assignment tests use a synthetic category endpoint and do not write real attachment relationships.

`node --test scripts/tests/advanced-media-drag.mjs` verifies selected/unselected scope, deduplication, invalid IDs, and the 100-ID page bound. Native headless browser checks passed selected and unselected drags onto category/tag targets, target highlighting, delayed expansion, Escape cleanup, foreign-drop rejection, partial-failure retry, and connection-failure retry. Twelve drag/tree/preview unit tests, the production build, and all four language catalog checks pass. Browser checks use synthetic files and do not assign real media. Safari/touch-specific QA and broader accessibility checks remain release work; touch and keyboard users retain the explicit assignment controls.

- Sidebar totals card beneath Tags shows the visible, non-trashed library total and nonempty Images, Video, Audio, Documents and Other files groups. Counts remain independent of current filters and use the same permission-scoped IDs as organization counts. Document MIME types are shared with the collection filter. Integration checks cover empty/mixed totals and native visibility restrictions; browser checks cover populated rows and stable totals during filtering.

## Workspace persistence (8 December 2026)

View preferences now persist in versioned user metadata scoped to the current site: grid/table, separate layout settings (thumbnail size/fit/aspect ratio and density), visible optional fields, sort, page size, and collapsed category IDs. The Advanced screen bootstraps the current user's validated preferences; a protected save endpoint only writes that user's site-specific key. Unknown fields/versions and oversized or invalid values are rejected. There is no shared site-wide view setting or local-storage dependency. Saves are debounced and serialized, with a visible Retry action on failure.

File type, category, tag, search, pagination, sorting and page size use namespaced URL parameters while preserving WordPress's `page` routing parameter and unrelated URL data. Direct links override saved query defaults. Back/Forward restores queries and clears selection; refresh retains the active query. Search updates the URL immediately and coalesces consecutive keystrokes into one history entry. Selected IDs and dialog state are never persisted. Deleted category/tag links and out-of-range pages are repaired without creating a Back-button loop.

Validation: `node --test scripts/tests/advanced-media-workspace.mjs` covers normalization, query round-trips, routing preservation and URL precedence. `scripts/tests/advanced-media-workspace.php` uses temporary users to verify storage round-trips, user/site isolation, malformed-state rejection and access checks, then removes all fixtures. Browser fixtures exercise real DataViews controls against synthetic media and preference storage; no real media or personal workspace settings are changed.

Assignment refreshes preserve the current collection page and URL after category/tag additions and removals, including drag-and-drop and retry results. Existing unavailable-page recovery remains in effect when the result set shrinks. Browser regression checks exercise page-three dialog assignment, native drag-to-tag assignment, removal, and refresh.

## Drag edge scrolling (8 December 2026)

Internal media drags scroll the page when held near the top or bottom of the viewport, with progressive, frame-rate-independent speed and allowance for the WordPress admin toolbar. The animation continues between dragover events and stops at document boundaries, outside the app's horizontal bounds, in the viewport center, or on drop, drag end, Escape, window blur, hidden document, loss of drag eligibility, or unmount. External file drags do not start this behavior. Existing additive assignment and selection scope remain unchanged.

Standalone tests cover direction, speed bounds, sustained movement, cancellation, and scroll limits. Browser regression uses a synthetic 100-image page and actual native dragging; Safari-specific manual validation remains part of release QA.

User testing on campanella.se covered a 3,834-image library (3,467 Blog posts, 283 Portfolio, 84 Website). The user reported the organization workflow worked well, identifying assignment page resets and inability to reach offscreen categories while dragging from low rows as issues. This is practical workflow feedback, not a measured large-library performance certification.

## File formats (9 December 2026)

The native DataViews Format option in the filter menu offers readable format names/extensions and counts for MIME types present in the permission-scoped library, narrowed by the sidebar group. Multiple formats are ORed, then intersected with media group, category, tag, and text search. Format counts are stable library/group counts rather than contextual category/search counts. Current direct-link selections remain removable with a zero count if their last file has disappeared. Switching groups retains only compatible format choices.

Format queries use exact validated MIME values, bounded to 50 choices. An additional request-scoped SQL condition applies after core prepares MIME arguments, avoiding version-specific broadening by the native media-type preparation. Results and totals share that condition; no client-only filtering of the current page is used. Choices and pagination live in the URL, not user preference storage. The former generic Type text filter is disabled while the Type property remains visible; Format can also be displayed as an optional readable property. Other existing generic filter controls are outside this change. Extension text search shortcuts such as `type:png` remain unimplemented.

Tests cover exact PNG and PDF results, multiple formats with pagination, category/tag intersections, incompatible groups, wildcard rejection, and native visibility restrictions using temporary attachments/terms with cleanup. Browser fixtures cover the missing Type filter option, actual multi-format selection, page reset, pagination, category/tag combinations, reload, Back/Forward, group-specific choices and Reset. Four-locale translations include the Format label.
