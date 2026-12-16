# Advanced Media Library • FolioBlocks 1.7.0

Updated 16 December 2026 on develop/1.7.0. Core functionality is implemented. Performance validation and release hardening remain open. See [compatibility notes](advanced-media-library-compatibility.md).

## Resume here • 16 December 2026

### Video preview loading

Dashboard cards defer video and poster requests until within 200 px vertically of the viewport. A poster keeps the video URL unset until Play. Without a poster, the card seeks a preview frame when nearby. The observer disconnects after entry, so scrolling away keeps playback intact. Browsers without IntersectionObserver load previews immediately. The picker already uses lazy poster images.

Isolated headless Chrome check with the React preview component, stubbed WordPress controls and local media. At 800 × 500, 100 vertically stacked cards (250 px each, alternating with and without posters) initially fetched two distinct MP4s and one poster. Keyboard playback fetched the poster card's video. Jumping to card 97 loaded nearby previews, skipped intervening files and kept playback active. Pause restored Play. Confirm native editor and dashboard interactions, including drag-and-drop, in the full browser audit.

### REST response sizes

[Payload measurements](advanced-media-library-payload-2026-12-16.csv) cover 64 local REST dispatches. Both clients request a fixed representation. Callers omitting it keep the original response. The dashboard keeps responsive preview data, actions and card metadata. The picker retains original size details, EXIF, alt text and raw captions for insertion. Native media routes are unchanged.

Median of three repeats after one warm-up. Gzip sizes are estimates using level 6 on the JSON body. Dispatch timings exclude JSON encoding, HTTP and rendering. Every comparison matched page IDs, totals and fields used by that client. The synthetic fixture lacks generated thumbnails and is more compressible than actual media.

| Library / page | Client | JSON bytes before → after | Gzip bytes before → after | Server ms before → after |
|---|---|---|---|---|
| Local 87 / 20 | Dashboard | 126331 → 36663 | 8662 → 2857 | 226 → 85 |
| Local 87 / 20 | Picker | 126331 → 62367 | 8662 → 5115 | 220 → 103 |
| Local 87 / 100 (87 returned) | Dashboard | 604099 → 189479 | 34988 → 10942 | 951 → 372 |
| Local 87 / 100 (87 returned) | Picker | 604099 → 317961 | 34988 → 21632 | 947 → 434 |
| Synthetic 50k / 20 | Dashboard | 64650 → 8588 | 2838 → 665 | 323 → 201 |
| Synthetic 50k / 20 | Picker | 64650 → 15608 | 2838 → 870 | 311 → 174 |
| Synthetic 50k / 100 | Dashboard | 323073 → 42763 | 8779 → 1757 | 1040 → 380 |
| Synthetic 50k / 100 | Picker | 323073 → 77863 | 8779 → 2205 | 1024 → 497 |

Next, trace real dashboard and picker loads, gallery insertion and offscreen video requests in the browser. Use representation=dashboard or representation=picker for subsequent item benchmarks.

### Star rating and color class filters

[177 local REST samples](advanced-media-library-metadata-2026-12-16.csv) using the baseline administrator and synthetic JPEGs. Page 1, 20 results, rating 5, class 4 or their intersection. First-page ID digests and totals matched across runs. Median milliseconds before → after, one warm-up and three repeats per case.

| Attachments | Rating | Color | Both |
|---|---|---|---|
| 3,834 | 338 → 250 | 331 → 248 | 329 → 249 |
| 10,000 | 547 → 324 | 545 → 327 | 523 → 319 |
| 50,000 | 1,904 → 732 | 1,884 → 715 | 1,843 → 693 |

At 50k, query count fell from 135 to 60. The long series used one warm-up and 30 repeats per case. Nearest-rank p95 was 834 / 801 / 784 ms respectively. The CSV scenario named “real” uses synthetic 958-byte records with EXIF and embedded values. Short-series medians were 982 / 941 / 915 ms, with a slowest rating request of 1,000.38 ms. Test actual large records and restricted accounts separately.

The filter scans visible IDs in batches of 2,000, deserializes existing records and normalizes only active filters. Explicit clears override embedded data. No schema change or backfill. Integration coverage includes manual edits, non-images, multiple values, disabled settings, combined filters and excluded media.

### Sidebar counts

[Sidebar measurements](advanced-media-library-sidebar-2026-12-16.csv) cover the organization endpoint alone on the same local single-site administrator setup. The original pass 2 median was 1,752 ms. Fresh before/after runs at 50,000 files measured 1,572 → 344 ms and 313 → 62 queries. At 3,834 files the same comparison was 67 → 23 ms. Each short series excludes its first sample and takes the median of three repeats. Digests of categories, tags and totals matched at all six sizes.

Separate 50,000-file runs, one warm-up followed by 30 repetitions each, nearest-rank p95. WordPress runtime cache cleared between calls, database caches may be warm.

| Scenario | Median | p95 | Slowest |
|---|---:|---:|---:|
| Standard, half assigned to one category | 349 ms | 364 ms | 380 ms |
| Dense, two categories and one tag per file | 769 ms | 782 ms | 796 ms |

MIME and membership queries use up to 2,000 visible IDs at a time. Both taxonomies share one ID-pair query per batch. Ancestor deduplication is batch-local. No persisted counts or invalidation required. Sites with custom term filters retain native lookups in groups of 500. The dense fixture matched the forced native result, which took 3.71 s in a single check. Restricted users and large term trees need independent timing. The 50k incremental peak remains around 28 MiB.

### Visibility pass 2

Compare [baseline](advanced-media-library-baseline-2026-12-16.csv), [pass 1](advanced-media-library-visibility-2026-12-16.csv) and [pass 2](advanced-media-library-permissions-2026-12-16.csv). Each contains 236 comparable samples. Matched result counts across all three. Times below are local server medians in ms, pass 1 → pass 2, using the same single-site administrator and fixtures. See the baseline protocol below.

| Attachments | Visibility | AML 20 | AML 100 | Organization | Five stars |
|---|---|---|---|---|---|
| 100 | 9 → 4 | 191 → 185 | 885 → 884 | 17 → 11 | 199 → 189 |
| 1,000 | 73 → 7 | 265 → 191 | 974 → 900 | 101 → 32 | 286 → 220 |
| 3,834 | 282 → 14 | 507 → 212 | 1,211 → 912 | 381 → 124 | 610 → 334 |
| 10,000 | 943 → 29 | 1,233 → 239 | 1,940 → 938 | 1,265 → 315 | 1,377 → 557 |
| 50,000 | 3,447 → 121 | 3,883 → 319 | 4,640 → 1,026 | 4,994 → 1,752 | 5,354 → 1,707 |

Ordinary collections now use native REST pagination when the user has both owner and other-author edit capabilities and the site's hooks are compatible. Sidebar counts and metadata filters can query IDs without loading every post. Selected-object writes keep native permission checks. No shared permission cache.

Restricted authors, multisite, unfamiliar permission or collection hooks and custom capability mappings retain the full per-file path. Revalidate the recognized callbacks when core, Jetpack or WooCommerce changes. Test deployments with site-specific plugins before extrapolating these timings. Coverage includes injected map_meta_cap and user_has_cap denials, native exclusions, mixed ownership, trash and deletion.

**Next investigation** — measure dashboard and picker opens in the browser after the request timing change. Compare restricted accounts independently. The warm p95 target still needs more runs.

### Visibility pass 1

The standard 500-post scan now continues after the last examined ID, including denied posts. The query keeps native filters and per-object edit checks. Assignment and deletion narrow their visibility checks to requested IDs. No shared cross-request permission cache. Bulk deletion still makes one request per item.

Median server milliseconds, original → rerun. The rerun interleaved visibility and category cases with the other endpoints. The final grouping safeguard for third-party OR predicates was added after the timed process started and checked separately.

| Attachments | Visibility | AML 20 | AML 100 | Organization | Five stars |
|---|---|---|---|---|---|
| 100 | 10 → 9 | 194 → 191 | 912 → 885 | 18 → 17 | 199 → 199 |
| 1,000 | 73 → 73 | 276 → 265 | 999 → 974 | 104 → 101 | 297 → 286 |
| 3,834 | 322 → 282 | 530 → 507 | 1,256 → 1,211 | 407 → 381 | 631 → 610 |
| 10,000 | 979 → 943 | 1,151 → 1,233 | 1,891 → 1,940 | 1,033 → 1,265 | 1,351 → 1,377 |
| 50,000 | 8,826 → 3,447 | 8,918 → 3,883 | 9,829 → 4,640 | 9,694 → 4,994 | 10,284 → 5,354 |

A separate 50,000-file diagnostic with SQL timing enabled measured 5,113 → 291 ms in database work during visibility enumeration. Rechecking edit permissions over warmed objects alone took about 2.2 s. The full scan still loads posts and consumes memory proportional to library size. Check the 10,000-file variation with paired runs and query plans before generalizing.

On pass 1, separate 50,000-file checks took a median 2.77 ms for a single ID, 11.49 ms for 100 and 3,469 ms for the full scan. These measure visibility only. A fully denied first batch still allowed later eligible results. Organization and deletion integration suites passed.

Still open are browser and picker profiling, expanded filters, serial bulk deletion and timings of actual writes on disposable fixtures. See the benchmark protocol and release checks below.

## Implemented and worth preserving

- Business and Agency, WordPress 7.0+ without Gutenberg. FolioBlocks retains its 6.5 minimum. Separate Advanced Media Library settings enable Media → Advanced by default, with an optional block picker and separate gallery filter integration. No preview constant. Preserve native WordPress workflows.
- DataViews cards, file groups and exact Format filtering, combined search, nested colored categories, flat tags, editable parents, distinct descendant counts and library totals scoped to visible media. Multiple memberships leave file paths unchanged.
- Dashboard and picker share appearance options, optional title, permanent preview, 10/20/50/100 page sizes and optional metadata cards and filters using configured star ratings and color classes. Dashboard preferences persist per site/user. URL navigation restores filters and page.
- Full-image previews, inline video/audio, responsive file icons and extension labels, dashboard attachment editing via title or thumbnail double-click. Drag-and-drop and explicit assignment/removal, Undo and confirmed deletion with Trash policy.
- Dashboard actions stay on the visible page. Clear selection on page, page size, search, sort or filter changes. Keep editor selections across pages. No global bulk selection.
- Supported FolioBlocks callers can open the picker for new or existing content. Background loading for relevant blocks, modular DataViews bundles, centered loading feedback and current-page item count in the picker.
- Grid, Justified and Masonry galleries support filter integration and Global Block Defaults.

### Gallery Filter Import — 15 December 2026

- Enable Gallery Image Filtering Integration defaults on with Advanced Media Library access, independently of the editor picker. Video Gallery stays manual.
- Categories and Tags buttons merge directly assigned labels into the existing filter input and corresponding Image Blocks in a single undoable edit. Skip reserved “All” and comma-containing labels. Matching names share one filter.
- Review public labels before publishing. Users can remove or add filters manually. Imports are snapshots, so later library changes require another import and never remove existing filters or change gallery membership.

### Upload Directly to Categories and Tags — 15 December 2026

- The shared dashboard and editor inline uploader offers independent, unchecked choices for the active category (full path) and tag. Only users with assignment permission see these options.
- Capture choices per file when queued. Assign only successful uploads, preserving existing terms and the current workspace. Retry failed assignments independently of the upload.
- In the editor, restrict uploads to the block’s supported types and selection mode. Select successful uploads without clearing the current search, filters, or page. Collapse the panel after a successful batch and leave it open on errors.

## Performance audit and work queue

Static review, 16 December. Measure before optimizing. Paths below are relative to includes/pro/php or src/advanced-media-library. The baseline puts visibility first. Reassess the remaining priorities after measuring that change.

1. **Visibility • original audit, two passes implemented.** fbks_media_library_visible_ids loads posts with increasing offsets in batches of 500, checks edit permissions per attachment and caches only within one request. Items passes the resulting ID list to core before pagination. Organization repeats the scan independently. For N matching attachments, both requests together run 2 × (floor(N / 500) + 1) visibility batches, including the final empty batch at exact multiples. For 1,000 / 3,834 / 10k / 50k / 100k this means 6 / 16 / 42 / 202 batches. Page changes repeat the items scan. Profile query-level restrictions with a conservative fallback for custom roles and third-party filters.
2. **Writes • original audit, targeted lookup now implemented.** media-library-organization.php assignment and media-library-rest.php deletion both enumerate all visible files. bulk-deletion.mjs sends serial requests per file. A 100-file deletion from 3,834 could approach 380,000 visibility checks. Evaluate the requested-ID path already used for gallery imports, then bounded batches. Preserve per-item authorization, partial failures, Trash mode and Undo.
3. **Request delay • implemented.** Dashboard and picker start requests immediately for initial load, paging, sorting, filters, refreshes and clearing Search. Back/Forward restores immediately. Only changed, nonempty search text waits 250 ms. Cancellation and timing tests live in scripts/tests/advanced-media-items-request.mjs.
4. **Payload • implemented.** See REST response sizes and field parity tests in scripts/tests/advanced-media-library.php.
5. **Sidebar • optimized.** See sidebar measurements above. Upload, assignment, Undo and deletion trigger refreshes. Test targeted invalidation, keeping stable permission-scoped counts exact. Avoid recounting formats on membership edits. Ordinary paging already retains organization.
6. **Metadata • optimized.** Revisit dedicated searchable fields if larger real libraries miss the target. Plan backfill, synchronization and permission tests before changing storage.
7. **Previews • implemented.** See Video preview loading above. Verify real traffic in the full browser audit.
8. **Bundles • lower priority.** Local index.js and editor-picker.js are 1,060,879 and 1,024,610 bytes respectively, approximately 232 and 221 KiB gzipped. Measure actual editor preload and first open separately before further splitting.

## Server baseline • 16 December 2026

[Individual runs and counters](advanced-media-library-baseline-2026-12-16.csv). Local working tree based on 61b30c8, Apple Silicon MAMP, WordPress 7.2, PHP CLI 8.3.30 with 768 MiB limit, MySQL 8.0.44, administrator, no persistent object cache. Both endpoints include the site's active plugins. WordPress here means the core REST media endpoint in edit context.

**How to repeat**

1. Bootstrap the same local site once and initialize the REST server. Run read-only GETs against the 87 real attachments first. Use isolated connection-local copies of the posts, postmeta and relationship schemas for simulated libraries, retaining term definitions. Keep fixture creation outside timings.
2. Number synthetic JPEGs from 1, ID 9,000,000 + number, identical dates, no parent, local admin author, status inherit. Use sports in every tenth title and photo otherwise, one attached path and one serialized library rating/color record per file (1 + number modulo 5 and 8 respectively). Assign odd numbers to the first category. No image binaries or generated sizes. The 3,834 dataset matches the historical site size only.
3. Clear the runtime object cache and request-local visible IDs before each sample. Measure rest_do_request with a monotonic timer. Capture the WordPress query counter delta, incremental PHP peak above starting usage, and uncompressed JSON body bytes after timing. Visibility measures the helper in isolation, including its own initialization costs. Zero bytes there means no response body. Core and items use page 1, date descending. Deep uses floor(N / 20) at 20 per page. Search sports, five stars and category each use 20 per page.
4. Keep run 1 separate and report the median of runs 2–4. This is a short comparison in a reused PHP process. Database caches may be warm. The visibility and category series ran separately with some overlap, so allow for machine contention. MySQL cannot reuse one temporary table for the core category self-join. Discard failed category attempts and point only the p2 alias at an identical second temporary copy for the rerun.
5. Exclude WordPress boot, final JSON encoding, HTTP, browser delay, thumbnails and rendering. Items and organization can overlap in the UI. Do not add their durations or interpret these numbers as production page loads.

### Median elapsed milliseconds

| Attachments | Core 20 | AML 20 | Core 100 | AML 100 | Organization | Visibility | Deep | Search | Five stars | Category |
|---|---|---|---|---|---|---|---|---|---|---|
| 87 | 191 | 208 | 823 | 865 | 17 | — | 217 | 14 | 16 | 223 |
| 100 | 178 | 194 | 871 | 912 | 18 | 10 | 193 | 104 | 199 | 199 |
| 1,000 | 183 | 276 | 879 | 999 | 104 | 73 | 278 | 279 | 297 | 271 |
| 3,834 | 183 | 530 | 887 | 1,256 | 407 | 322 | 532 | 534 | 631 | 537 |
| 10,000 | 189 | 1,151 | 888 | 1,891 | 1,033 | 979 | 1,152 | 1,145 | 1,351 | 1,155 |
| 50,000 | 193 | 8,918 | 912 | 9,829 | 9,694 | 8,826 | 8,981 | 8,929 | 10,284 | 9,291 |

Local 100-item requests returned all 87 files. Local search and rating returned zero matches. The isolated visibility series covered synthetic data only. At 100 synthetic files, search returned 10 matches.

### Median queries and incremental peak memory

| Attachments | Core 20 queries | AML 20 queries | Organization queries | Core 20 MiB | AML 20 MiB | Organization MiB |
|---|---|---|---|---|---|---|
| 87 | 34 | 35 | 15 | 2.06 | 2.16 | 0.58 |
| 100 | 33 | 34 | 16 | 1.87 | 1.95 | 0.54 |
| 1,000 | 33 | 36 | 21 | 1.86 | 2.85 | 2.47 |
| 3,834 | 33 | 41 | 44 | 1.84 | 5.68 | 5.61 |
| 10,000 | 33 | 54 | 93 | 1.79 | 12.45 | 13.79 |
| 50,000 | 33 | 134 | 413 | 1.49 | 58.96 | 64.23 |

### Interpretation and next steps

- Start with visibility. Compare the helper with the gap between core and AML at 20 items. Profile increasing SQL offsets, post hydration, capability checks and the final ID list separately. Keep the existing behavior as a reference for restricted accounts.
- Check payloads against real media. At 87 local records the full-page AML response was about 604 KB, versus 594 KB for core. Synthetic JPEGs omit actual image-size metadata. Investigate shared per-item work in core and plugin callbacks as well as AML overhead.
- Recheck organization after visibility changes. Exercise nested, overlapping and high-cardinality terms before committing to a count cache. Scope by site, permissions and taxonomy state and invalidate on external changes too.
- Gather enough independent cold and warm runs to assess the original provisional targets (warm first page and counts each under 1 s at p95, interaction feedback within 100 ms excluding network). Three repeats cannot establish p95.

## Benchmark protocol

- [x] Compare native REST media and AML items with matching context, page size, role and dataset. Measure organization separately. Keep first runs distinct from repeat medians, record query count, peak memory, payload and returned counts. Separate server time from browser/network time.
- [x] Test local media and isolated synthetic libraries at 100, 1,000, 3,834, 10,000 and 50,000. Include deep pages, search, category and populated rating filters.
- [ ] Extend to alternate sorts, format, color classes, combined filters, 1,000+ terms, nested and overlapping memberships, restricted users and a 100,000-file stress test. Never modify production data.
- [ ] Exercise assignment, Undo, uploads and deletion on disposable fixtures only. Measure refreshes separately. Trace dashboard and picker cold/warm opens, preview traffic and interaction latency.
- [ ] Set budgets from the baseline. Repeat identical cases after each change and compare correctness as well as speed.

## Release checks

- [ ] Check WordPress 6.5–6.9 fallback and 7.0+ with and without Gutenberg, PHP 7.4 compatibility, multisite isolation, offload and permission plugins, object caches, taxonomy conflicts and RTL assets.
- [ ] Execute the compatibility/security/accessibility/performance matrix and resolve release blockers.
- [ ] Verify free, Pro, Business, Agency, expired/downgraded, and renewed access states.
- [ ] Validate release ZIPs, scoped assets, translation extraction, upgrade/deactivation recovery, and no gallery regressions.
- [ ] Publish feature help, limitations, count semantics, release notes, and support diagnostics without sensitive media data.
- [ ] Run a controlled Business/Agency beta using real large libraries and review measured results.

## Acceptance And Testing Matrix

| Scenario | Required result |
| --- | --- |
| Open Advanced | Outer WordPress sidebar/toolbar remain; File Types, Categories, Tags appear in order. |
| Select Images + Portfolio + Featured | Server returns the intersection, including descendants, once per attachment. |
| Parent/direct/child overlap | Fixture Portfolio count is 5, not the sum of overlapping child/direct counts. |
| Grandchild/unattached upload | Included under each ancestor if visible and non-trashed. |
| Add same assignment twice | Second operation is a no-op; other category/tag memberships persist. |
| Drag selected files to Sports | Only explicit selection is added to Sports; files stay at original URLs/paths. |
| Undo an add | Removes only new relationships introduced by that operation. |
| Remove direct Portfolio from A | A remains visible under Portfolio through Sports. |
| Rename/color/reparent/delete | UI and counts reconcile; files survive; documented child reparenting policy holds. |
| Trash/restore/delete externally | Counts/results update correctly after invalidation/refresh. |
| Page/filter/view changes | Explicit selection rules apply; server totals and pagination remain accurate. |
| Restricted author or role | Results, totals, term counts, and mutations respect object permissions. |
| Unauthorized/core-route request | No bypass of taxonomy writes, private data, or entitlement restrictions. |
| Partial batch/concurrent edit | Accurate per-file outcomes; no wholesale replacement of unrelated relationships. |
| Entitlement downgrade/renewal | No data deletion; management gates correctly; organization returns after renewal. |
| Keyboard/touch/RTL | Navigation, details, assignment, dialogs, and focus are usable without pointer dragging. |
| Native Media Library/editor/gallery | Upload, wp.media selection, metadata editing, and existing gallery output regressions absent. |

Automated coverage should include PHP query/count/capability integration tests with real attachment fixtures, REST schema/nonce/permission tests, JS query/selection/mutation state tests, and end-to-end browsing/assignment/details flows. Add adversarial IDs, invalid parent cycles, unsupported MIME values, HTML names, huge batches, stale terms, out-of-order responses, and color sanitization cases.

Manual QA should cover visible focus, screen-reader announcements, touch assignment, small screens, zoom, high contrast, reduced motion, translations, long names/deep trees, broken thumbnails, network failures, uploads while filtered, and performance traces.

## Later work

Revisit the three-column attachment view alongside maintenance. Defer category dragging, shared views, background indexing, external migrations and [Dynamic Galleries](dynamic-galleries-action-plan.md).

## Possible Future Features — Media Library Maintenance

Recorded 8 December 2026 after testing on campanella.se exposed missing upload folders and stale thumbnail metadata. These are candidates for a separate maintenance milestone after the editor picker, not approved implementation or release commitments.

Priority clarification, 9 December 2026: review the deferred three-column single-media view at the same time as these maintenance candidates. Its organization sidebar, central preview, and editable details sidebar remain the intended concept, but implementation scope and sequencing will be decided in that later review. The management workspace continues to link to native attachment editing until then.

- **Read-only media health scan:** distinguish attachment records with missing originals from missing generated thumbnails, including sizes still recorded in attachment metadata but no longer registered by the current theme/plugins. Report affected attachment IDs, paths, and sizes; offer upload-date, category, and tag filters. Missing originals need restoration from backup rather than thumbnail regeneration.
- **Targeted thumbnail repair:** regenerate selected attachments or affected groups using current registered sizes and refresh attachment metadata. Distinguish missing-size repair from full regeneration and from recreating an obsolete historical size. Show progress, failures, retry controls, and a final report.
- **Large-library jobs:** use bounded, resumable server-side batches with persisted progress, pause/resume, and cancellation between batches. Jobs should survive closing the browser and avoid overlapping writes to the same attachment. Account for limited disk space and scope work before starting rather than defaulting to whole-library regeneration.
- **Potentially orphaned-file review:** identify files in uploads with no matching attachment record or size metadata. Keep this distinct from missing-file detection. Uploads can contain directly referenced historical thumbnails, plugin-generated images, WebP/AVIF copies, PDFs, exports, and generated CSS/cache assets. Lack of registration does not establish that a file is unused.
- **Optional cleanup, later:** review obsolete thumbnail sizes and suspected orphan files separately from repair. Show estimated space savings and usage evidence, state the limits of reference scans, and require explicit selection/confirmation before deleting files. Consider a recoverable quarantine where disk space permits. Never automatically delete originals, unregistered sizes, or plugin-managed files merely because they lack an attachment/metadata reference.

Suggested sequence: read-only health reporting first, targeted thumbnail repair second, and reviewed cleanup only after reference detection and recovery behavior are proven. Decide the UI entry point within a future media maintenance area, permissions, background-job mechanism, and offloaded-media support before implementation.
