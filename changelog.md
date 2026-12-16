# Changelog
All notable changes to the FolioBlocks project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.7.0] - 2026-12-16

### Added
- File icons, extension labels and audio and video play buttons scale with the preview size. The Documents filter now includes Apple Pages, Numbers and Keynote files.
- Audio cards now show a centered play button above the file extension and support inline playback, pause and seeking. Files without thumbnails display a centered icon with the file extension underneath.
- In Media > Advanced, double-click a thumbnail or choose **Edit Media** from its three-dot menu to open the attachment editor even when titles are hidden.
- Added a bulk deletion action to Media > Advanced with a file-count confirmation. It respects WordPress Trash settings and applies only to the selection.

### Changed
- Clarified the Advanced Media Library settings for the WordPress Media menu, media selection in FolioBlocks blocks and gallery image filtering. Updated the French, Italian, Spanish and Swedish translations.
- Improved loading times for large media libraries by reducing repeated attachment permission checks, optimizing sidebar counts and metadata filters, and sending smaller REST responses.

## [1.7.0] - 2026-12-15

### Added
- Added **Enable Gallery Image Filtering Integration** to Advanced Media Library settings. It is on by default for eligible sites and works independently of the editor picker.
- Grid, Justified and Masonry Gallery can now import categories or tags directly assigned to their images. Each import merges matching names, preserves manual filters and updates the filter bar and individual Image Blocks in one undoable edit. Names containing commas and the reserved name “All” are skipped.
- Added **Default Filter Source** to Global Block Defaults for each of those three galleries. Choose Manual (the default), Image Categories or Image Tags. Automatic imports run once when the first images are added to a new gallery. Filters remain editable, and later library changes require a new import. Video Gallery stays manual.
- Added optional upload destinations in both Media > Advanced and the editor picker. Users with assignment permission can apply the current category, tag or both to new uploads. Failed assignments can be retried without uploading the files again.

### Changed
- The editor picker now uses the same inline uploader as the dashboard. It respects the block’s media type and selection limits, selects successful uploads and keeps the current search, filters and page. The uploader stays open if errors occur.
- The editor picker now shows the total selection count when selected items are outside the current page.
- In both the dashboard and editor picker, Appearance > Properties now lets you hide Title and remembers your choice. Preview stays visible and no longer appears in the list of optional properties.
- Updated Spanish, French, Italian and Swedish translations with 23 new strings per language and removed 60 obsolete strings from each catalog.

### Removed
- **Breaking change** — Removed the Background Video Block, retired in 1.6.0. Before upgrading, rebuild affected sections with the WordPress Cover block and move nested content into it. There is no automatic conversion. The old video background, poster, overlay and responsive positioning will no longer render.
- Removed the block’s editor and front-end assets, Global Block Defaults controls and Page & Post Controls integration. Previously saved defaults remain in the database for sites that roll back to 1.6.x.

## [1.7.0] - 2026-12-11

FolioBlocks requires WordPress 6.5 or later. Advanced Media Library, including its optional editor picker, requires WordPress 7.0 or later. Earlier supported versions use the native WordPress Media Library and picker.

### Added
- Added Undo for the latest category or tag assignment in the Advanced Media Library, including drag-and-drop and bulk changes. Undo reverses only the assignments changed by that action.
- Added optional star ratings and color swatches to media cards. The dashboard and editor picker can filter by Rating and Color Class when enabled in Media Metadata. Color Class filters use the site's configured palette and labels, and filters combine with category, tag, and search.
- Added the native WordPress inline uploader to Media > Advanced. Add Media File opens it on the same page, and successful uploads refresh the results and library totals while preserving the current filters and page.

### Changed
- Moved editor picker assets off the initial load for pages without FolioBlocks. The assets preload in the background when a FolioBlocks block is present or inserted. The picker falls back to WordPress media selection if loading fails.
- Switched the dashboard and editor picker to modular DataViews, reducing the picker JavaScript from about 353 KiB to 219 KiB gzipped and the dashboard JavaScript from about 364 KiB to 230 KiB gzipped.

### Fixed
- Fixed duplicate loading indicators on initial dashboard load. A single Loading media… spinner is centered vertically and horizontally in the media results area.
- Fixed the editor picker footer to count only the items shown on the current page.
- Fixed the missing dashboard stylesheet in release builds and added package checks for dashboard and picker stylesheets in both text directions.

## [1.6.2] - 2026-12-10
### Fixed
- Fixed a bug where certain icons were rendered incorrectly in the editor.

## [1.7.0] - 2026-12-09
### Added
- Added an opt-in Advanced Media Library picker for FolioBlocks in the block editor. Browse categories and tags, search attachments, and select images or videos according to the block. Gallery image selection works across pages and supports adding to existing galleries.
- Added a separate Advanced Media Library settings panel. The library is enabled by default on eligible sites. Turning it off hides Media > Advanced and restores WordPress media selection in the editor.
- Added Format to the Advanced Media Library's filter menu, with readable format names and counts for media the user can access. Select one or more formats within the current file type. Format filtering combines with categories, tags, and search across all pages. Selections survive refresh and browser Back/Forward through the URL.

### Changed
- Alphabetized the panels within General Settings and Global Block Defaults. The Advanced Media Library panel now includes a description and help text beneath each checkbox.
- Standardized the Items per page options to 10, 20, 50, and 100 in the Advanced Media Library dashboard and editor picker.
- Expanded the Advanced Media Library editor picker to use the available screen space with compact thumbnails. Moved Upload Media into the header and pinned pagination, the item count, page selection, and the Select button to the footer.
- Enabled Media > Advanced by default on Business and Agency sites for users with media upload permission. The development preview constant is no longer required.
- Moved active category and tag filters and loading feedback beside Select all in grid view, with wrapping on narrow screens. Search and the filter icon stay at the top, and errors appear on a separate row with Retry. Removed the empty space previously reserved for loading.

### Fixed
- Fixed the editor picker’s Appearance controls so attachment titles can be displayed and categories and tags show their names.
- Replaced the nonfunctional Type filter with Format in the filter menu. Type remains available as a displayed property in grid and table views.

## [1.7.0] - 2026-12-08
### Added
- Added automatic page scrolling while dragging media near the top or bottom of the Advanced Media Library viewport, allowing offscreen categories and tags to be reached on long pages. Scrolling stops when leaving the edge, cancelling, or dropping.
- Added per-user, per-site Advanced Media Library workspace preferences for grid/table layout, thumbnail size and fit, density, visible properties, sorting, page size, and category expansion. Failed saves offer Retry.
- Added URL-based library filters, search, sorting, and pagination, with refresh and browser Back/Forward support. Shared links restore the query, stale category/tag links and unavailable pages recover automatically, and selections remain temporary.
- Added playable video previews to the Advanced Media Library. Grid cards show an early video frame with a Play button and remain draggable until playback starts. Play opens native inline controls; pausing or finishing returns to the draggable preview. Table views open a larger video player in a dialog.
- Added a Library totals card beneath Tags, with a rounded, subtly shaded background, a total file count, and a breakdown of the file types present. Counts respect media permissions, exclude trashed files, and remain independent of active collection filters.

### Changed
- Replaced manual folder HEX entry with the WordPress color palette and custom visual picker. Swatches use the active theme and custom Global Styles colors, with fallback presets when no usable palette is available. Clear restores the default, and existing folder colors remain unchanged when the theme changes.
- Changed colored category folder icons to a solid fill. Folders without an assigned color retain their default outline.
- Added dividers between File Types, Categories, and Tags, and removed the explanatory count text and tooltips from the organization sidebar.

### Fixed
- Kept the current collection page after adding or removing category/tag assignments, including drag-and-drop and retries. Refreshing assignments no longer returns to page one when the current page is still available.

## [1.7.0] - 2026-12-07
### Added
- Added individual media deletion from the Advanced Media Library item menu, with confirmation and WordPress's native Move to Trash or Delete permanently behavior. Collection results, selection, and organization counts refresh after deletion.
- Added drag-and-drop assignment of individual files or the current selection to categories and tags. Drops preserve existing assignments, highlight valid targets, expand collapsed categories on hover, and report failures with retry controls. Explicit assignment controls remain available for keyboard and touch users.

### Fixed
- Prevented the Preview property from being hidden, keeping media previews visible alongside the required Title property.
- Removed duplicate selection counts and category/tag action buttons, using the DataViews selection controls consistently.
- Kept existing collection rows visible during refresh and removed stale selected IDs when refreshed results change.

## [1.7.0] - 2026-12-04
### Added
- Added an opt-in Advanced Media Library preview for Business and Agency plans at Media > Advanced, enabled through `FBKS_ADVANCED_MEDIA_LIBRARY_PREVIEW`. The workspace retains the WordPress administration shell and provides DataViews grid/table layouts, search, title/date sorting, pagination, and file-type filters.
- Added hierarchical media categories and flat tags, with create, rename, delete, category reparenting, and folder color controls. Organization uses native attachment taxonomies without moving files or changing their URLs. Deleting a category preserves media and reparents its children.
- Added category/tag filtering, exact unique category counts including subcategories, and tag counts. Category, tag, file-type, and search filters work together.
- Added current-page multi-selection with additive category/tag assignment and targeted removal, per-file permission checks, and retryable errors. Category and tag columns are available in view properties.
- Added protected media organization endpoints and permission-scoped counts, plus translations for the new interface in Swedish, Italian, Spanish, and French.

### Changed
- Placed the secondary Add Media button beside the Advanced Media Library heading, removed the introductory subtitle, and positioned Media > Advanced between Library and Add Media File.
- Changed image previews to show the entire image by default, with a Fit/Fill view option and sharper responsive thumbnails that preserve the original proportions.
- Updated the local Node version to 22.23.5 and WordPress dependencies: Scripts 37.3.0, API Fetch 8.3.0, Icons 21.1.0, and Interactivity 8.3.0. Added DataViews pinned to 22.2.0 and a separate admin app build while preserving existing block and script-module builds.
- Scoped Advanced Media Library assets to its admin screen and included the generated app in premium-only packaging.

### Fixed
- Fixed Advanced Media Library content and pagination extending beyond the workspace border.
- Replaced the removed `timeToRead` icon with `time` in Image and Filmstrip Gallery EXIF controls, resolving build warnings after the WordPress Icons update.

## [1.6.1] - 2026-12-04
### Fixed
- Fixed a bug in Modular Gallery Block when viewed in the Safari web brwoser. 

## [1.6.0] - 2026-11-23
### Deprecated
- Retired Background Video Block: hidden from the inserter and removed from Dashboard block listings, the Free vs Pro comparison, and Global Block Defaults on the Settings page. Existing blocks remain registered, editable, and functional throughout 1.6.0.
- Added an editor warning announcing complete removal in 1.7.0. Users should rebuild existing sections with the WordPress Cover block and remove the old Background Video blocks before upgrading to 1.7.0.

## [1.6.0] - 2026-11-17
### Fixed
- Fixed Carousel Gallery autoplay previews in the block editor. Each carousel starts independently when autoplay is enabled, including when playback controls are visible. Rows of narrow images continue advancing when several images fit in view.

## [1.6.0] - 2026-11-15
### Fixed
- Bug in Video Gallery Block filtering.

## [1.6.0] - 2026-11-04
### Added
- Added responsive Custom Height to Carousel Gallery on all Pro plans. Set desktop, tablet, and mobile heights in px or vh from the block settings or responsive design mode.
- Added autoplay direction to Carousel Gallery on all Pro plans. Left and Right describe how the images move, as shown in the block settings and Global Block Defaults. Left is the default. Right starts on the last slide when looping is off and wraps backward from the first slide when looping is on.

### Changed
- Renamed Image Orientation (Mobile) to Carousel Height, with Automatic and Vertical Priority on Mobile as presets. Updated Carousel Global Block Defaults with the height presets, device heights, and autoplay direction.
- Moved FolioBlocks Metadata on the Edit Media screen into a WordPress meta box that can be collapsed, reordered, or hidden through Screen Options.

### Fixed
- Fixed social sharing icons and labels on visible Carousel Gallery loop copies so they respond to clicks.
- Fixed Filmstrip Gallery showing the image title in the editor when the social sharing overlay was selected.
- Fixed Filmstrip Gallery showing letter placeholders instead of social sharing icons on the frontend.
- Fixed Carousel Gallery hover overlays becoming unresponsive when looping between the first and last slides in either direction.
- Fixed zero shutter speeds in the Media Library by retrying the EXIF lookup using ExposureTime and ShutterSpeedValue. Previously imported zero values are corrected when read without rescanning the library.

## [1.6.0] - 2026-11-03
### Added
- Added a Customized badge to the Page/Post Defaults card when its settings differ from plugin defaults. The badge updates after autosaving and clears when all settings are restored to their defaults.

### Changed
- Updated Customized badges to muted amber with warm brown text to distinguish changed settings from the settings page's blue tones.

## [1.6.0] - 2026-10-28
### Added
- Added a Refresh button to Image Block to retrieve the latest title, caption, alternative text, and EXIF data from the Media Library without changing the image or its settings.

### Changed
- Placed Sync and Refresh side by side beneath EXIF data, with Sync as the primary action and shared helper text explaining both directions. Buttons appear immediately while Media Library editing permissions are checked and enable once permission is confirmed.

## [1.6.0] - 2026-10-27
### Added
- Added Play Video in Lightbox to Image Block and Carousel, Filmstrip, Grid, Justified, Modular, and Masonry galleries. Images remain the thumbnails, with individual video URLs supporting existing video providers and self-hosted videos.
- Added a Video URL field, an inline self-hosted video media selector, and an Image Block toolbar action for setting video links. Clearing the URL removes the video. Galleries share behavior and appearance while each image retains its own video source and optional overrides.
- Added Icon/Thumbnail targeting, On Hover/Always play icons, and Show Video Play Button overlay content across all image overlay styles. Independent play icons and overlay play buttons can be used together, with icon colors under Click Styles.
- Extended the image lightbox with mixed image/video navigation, video appearance and content controls, gallery counters, and playback cleanup when changing slides, closing the lightbox, or leaving the page. Image zoom is excluded from video slides.

### Changed
- Updated Image Block and photo gallery Global Block Defaults to match the reviewed editor controls, including WooCommerce options, consistent labels and ordering, Icon/Thumbnail targets, icon display selectors, and conditional lightbox controls. Play Video in Lightbox appears immediately before WooCommerce.
- Moved icon colors into conditional Image/Gallery Click Styles sections and overlay colors and gradients into Image/Gallery Hover Styles sections. Empty style headings hide with their controls. Video Block and Video Gallery defaults now have Video Hover Styles and Gallery Hover Styles sections, with corrected hover style labels in both block editors.
- Kept video URLs local to individual images and omitted Image Counter and font family/weight/style controls from Image Block global defaults. Gallery counters remain available, video zoom is disabled, and switching away from video behavior resets play-button overlay defaults.
- Renamed the shared helper folder from pb-helpers to fbks-helpers and removed pb- from block folder names, updating imports, registration paths, premium packaging rules, release checks, tests, and documentation. Existing registered block names and saved-content compatibility are preserved.
- Renamed admin interface CSS classes and related preview variables from pb- to fbks-, updating matching PHP markup and JavaScript across the dashboard, settings, Pro settings, and proofing administration pages.

### Fixed
- Fixed Image Block crashing when enabling a secondary lightbox because LinkTargetControls referenced an undefined props variable.
- Removed the unsupported __next40pxDefaultSize prop from the Image Caption textarea to prevent React DOM warnings.
- Changed YouTube and DailyMotion editor previews to direct provider iframes, avoiding WordPress's same-origin SandBox flags and document rewrites associated with the reported Safari errors. Video dimension metadata lookup is retained.
- Fixed video lightbox width and centering so videos, titles, and captions use the available content width. Native video controls keep the lightbox open, and video slides restore visible lightbox controls after navigating from an image with hidden controls.
- Fixed Filmstrip lightbox proxies to retain individual video sources and per-image zoom/counter overrides, and ensured missing or unsafe video URLs do not create video lightbox triggers.
- Fixed the Image Block toolbar popover remaining above the media modal when selecting a self-hosted video, and corrected dashboard block version lookups after the folder renames.

## [1.6.0] - 2026-10-26
### Added
- Expanded Global Block Defaults to Image, Video, Carousel, Filmstrip, Modular, Video Gallery, Grid, Justified, and Masonry blocks. Cards follow their editor controls, with relevant resolution, responsive layout, playback, click, lightbox, overlay, filtering, and style settings, autosaving, and per-block resets.
- Added Proofing Gallery defaults for Business and Agency plans, including gallery type, feedback options, advanced flag palettes, Save & Submit settings, appearance, and button styles. Client email, password, and nested-gallery settings remain local to each gallery. New galleries retain a copy of their selected advanced flag palette.
- Added persistent Customized badges to card headers, visible when cards are open or closed. Badges clear after resetting or restoring plugin defaults, and equivalent hex/RGB colors do not count as changes.

### Changed
- Expanded System Info and its copyable support report with effective Global Settings and customized Global Block Defaults, including plugin-default comparisons. Client credentials, watermark image URLs, and unknown stored fields are excluded.
- Renamed the section Global Block Defaults, sorted its cards alphabetically, and clarified standalone use in the section description.
- Rebuilt Image and Video defaults around their editor control schemes, with feature section headings, conditional controls, gradient/color pickers, and named shadow styles. Earlier saved defaults are normalized to the updated controls.
- Added matching section headings and separators to Before & After, Background Video, and Loupe cards, aligned helper text with editor controls, and enlarged the Before & After icon for visual consistency.
- Added Resolution to standalone Image defaults and Thumbnail Resolution to standalone Video defaults, including registered custom image sizes.
- Used matching Desktop, Tablet, and Mobile sliders for Justified row-height defaults. Earlier empty tablet/mobile values initialize from desktop; explicit custom values are preserved.
- Apply Image and Video defaults only to newly inserted top-level blocks. Gallery defaults apply to new, empty galleries; existing or populated content and photo galleries nested in Proofing retain their settings. Empty Modular starter rows and stacks remain eligible.
- Kept Lazy Load and Disable Right-Click in Page/Post Settings instead of duplicating them in gallery default cards. Conditional style headings and dividers hide alongside their controls when disabled.

### Fixed
- Registered Carousel autoplay speed so the existing editor control and global default persist correctly, including fractional seconds.
- Fixed Video Block front-end thumbnails always using full size. Thumbnails now honor their selected or inherited resolution and fall back to the full-size image when the requested size is unavailable.

## [1.6.0] - 2026-10-22
### Added
- Added Background Video block defaults for source, playback, mobile visibility, responsive height/focal points, and overlay settings, with a per-block reset. Block default cards display three per row on wide screens.
- Added a Block Defaults section below General Settings for all paid plans, starting with Before & After slider/label defaults and Loupe magnification, shape, and theme defaults. Settings autosave and apply only to newly inserted, unconfigured blocks; existing content retains its saved values.

### Changed
- Added color pickers to block defaults, including opacity for Before & After label backgrounds, with strict server-side color validation.
- Restricted Media Metadata settings, Media Library tools, imports, scanning, and REST exposure to Business and Agency plans. Existing stored metadata is preserved.
- Removed the separate Image ID column from Proofing Sessions reports; the image ID now appears in parentheses beside the image name.
- Proofing Sessions reports omit feedback columns and summary counts disabled in the matching gallery. New sessions retain these options for historical reports.
- Added sortable Heart, Client Rating, Flag, and Comment headings to Proofing Sessions reports. The first click brings matching feedback or the highest ratings to the top; clicking again reverses the order.
- Updated Proofing Sessions reports to display client ratings as five stars with a numeric value and flags as palette-colored swatches with their saved labels, including visible white swatches.

### Fixed
- Adapted FolioBlocks metadata fields to the media chooser sidebar with stacked labels and single-column EXIF controls, preserving the wider Media Library attachment layout.
- Fixed Before & After label placement when switching orientation by mapping Left/Right to Top/Bottom and back while preserving Center.
- Added a fallback to the matching gallery's retained palette for older sessions without saved palette definitions. Flags whose palette is no longer available display a color-class label instead of an internal identifier.

## [1.6.0] - 2026-10-21
### Added
- Added optional Proofing Gallery client star ratings with a compact draggable star picker, drag-to-zero clearing, keyboard controls, and a Done button. Ratings are restored with saved sessions and local drafts and appear in Client Rating reports. Stars remain disabled by default for existing galleries.
- Added a compact, unnumbered star filter for exact one-to-five-star ratings. Clicking or dragging selects a rating; dragging to zero returns to All Images.
- Added Simple and Advanced Proofing Gallery flags. Advanced starts with the global default palette and lets authors select another available palette. Each gallery retains its selected colors and labels independently of later global changes and the Enable Color Classes setting.
- Added extended flag support to editor previews, client pickers, filters, saved selections, and session reports, with palette-label tooltips on flag swatches.
- Added WordPress 7.2 responsive editing integration for Grid Gallery Columns; Masonry Gallery Columns and Gap; Justified Gallery Row Height and Gap; Modular and Carousel Gallery Gap; and Video Gallery Columns and Gap. Nested galleries inside Proofing Gallery expose the same controls.
- Added Background Video responsive Height, Focal Point X, and Focal Point Y controls in a single Sizing & Focal Point panel.

### Changed
- Refined the Proofing Gallery filter bar with feedback-group dividers, tighter flag spacing, filled heart and comment selections, and consistently filled palette-colored flags with an underline marking the selected flag. The selected heart uses the same red as the gallery control.
- Positioned Stars at the bottom left and Comments at the bottom right when all proofing controls are enabled. Galleries without Stars retain their existing control positions.
- Grouped flag settings beneath Enable Flag, using inline Simple/Advanced radio controls and an Advanced palette selector.
- Grouped responsive gallery controls in one Layout panel using a shared inspector helper, with explanatory text for Columns and Gap controls.
- Kept responsive edits synchronized with the original FolioBlocks controls and existing saved attributes, limits, and Pro availability. FolioBlocks continues to use its existing breakpoints; theme-defined breakpoints and native style-state storage are not adopted by this integration.
- Retained the original responsive device controls for normal editing and older WordPress versions.

### Fixed
- Fixed an Interactivity API scope error during Proofing Gallery initialization and saved flag restoration.
- Fixed Proofing Gallery password prompts for logged-in administrators who can edit the protected page, while preserving visitor password protection.
- Fixed flag picker sizing, image-edge insets, and editor positioning so the editor picker opens to the left of the flag icon, matching the front end.
- Added contrasting edges to pale and white flag filters so they remain visible.
- Removed the star picker's focus border on mouse opening while retaining keyboard focus indicators.
- Fixed Background Video previews being hidden in the editor by shared styles that waited for a playback class set only by the front-end player. Preserved front-end fallback poster behavior.

## [1.6.0] - 2026-10-19
### Changed
- Updated all FolioBlocks blocks for Gutenberg's Interactivity API full-page client-side navigation: Background Video, Before & After, Loupe, Image, Video, Grid, Justified, Masonry, Modular, Filmstrip, Carousel, Video Gallery, and Proofing Gallery, including the nested Image Row and Image Stack blocks.
- Scoped frontend initialization, event listeners, timers, observers, and pending requests to mounted blocks so galleries initialize when navigating between pages and clean up when leaving.
- Bumped each updated block's minor version, including Image Row and Image Stack.

### Fixed
- Fixed galleries remaining hidden after client-side navigation and ensured lightboxes, playback, autoplay, filters, and page/post media protection settings follow the active page.
- Fixed header dropdown interactions over Before & After and Background Video blocks, and Carousel loop glitches during rapid navigation.
- Fixed Proofing Gallery control namespaces, filter reflow, draft restoration, presence tracking cleanup, and stale save responses after navigation.

## [1.6.0] - 2026-10-08
### Changed
- Standardized gallery SVG markup for WordPress icon sanitization and synchronized artwork across SVG files, shared icon helpers, and block definitions.
- Normalized gallery icon proportions and artwork coverage, including Carousel, Filmstrip, and Proofing Gallery icons.
- Updated block rendering to output already-escaped wrapper, link, randomization, and watermark attributes without passing bare attribute fragments through `wp_kses()`, in preparation for upcoming WordPress sanitizer changes.
- Moved initial Carousel and Filmstrip play/pause icon visibility into CSS so it survives sanitization when galleries are nested inside Background Video.

### Added
- Registered eight FolioBlocks Pro gallery icons in a FolioBlocks collection for the WordPress core Icon block, excluding Image Stack, Image Row, and the FolioBlocks logo.

### Fixed
- Fixed Filmstrip Gallery initialization when nested inside Background Video by storing gallery data in an escaped HTML data attribute instead of a script element that parent-block sanitization removes. Retained support for the previous script-based data format.

## [1.6.0] - 2026-09-11
### Changed
- Rebuilt the Global Settings page with a responsive two-column layout of collapsed, expandable section cards. Expanded cards span the full settings area and remember their open state for each user and site in the current browser.
- Added per-section Global Settings autosaving with visible save status and sequential requests, while retaining the original form submission as a no-JavaScript fallback.
- Simplified Watermark settings by showing the new-watermark editor immediately for empty libraries and placing it behind an Add New Watermark action when saved watermarks already exist.
- Added an explicit Save Watermark action for new watermark drafts; existing watermark changes continue to autosave.
- Added a manual refresh control to the FolioBlocks dashboard news feed.
- Refreshed the dashboard block grid with smaller neutral cards, compact version and demo metadata, and removed the transient Updated badge system.
- Added a shared media-classification foundation that extracts and stores embedded JPEG/XMP ratings, Photo Mechanic color classes, labels, and supported EXIF data separately from editable Media Library values.
- Added autosaved Media Metadata Global Settings for upload imports, Media Library visibility and editing roles, star ratings, and editable Capture One, Custom, Getty, Lightroom & Bridge, and Photo Mechanic color-class palettes.
- Added automatic metadata importing for new JPEG uploads and a resumable, batched Scan Existing Media action for existing Media Library images without modifying image files or overwriting editable Library values.
- Added Media Library attachment fields for viewing and editing Media Ratings, palette-derived Media Color Classes, and camera EXIF details alongside their read-only embedded originals, with compact section reset actions and Global Settings visibility and role controls.
- Added authenticated, read-only WordPress REST API exposure for stored FolioBlocks attachment metadata.

## [1.5.2] - 2026-10-07
### Updated 
- Minor bug fixes and improvements

## [1.5.1] - 2026-08-31
### Added
- Added Page/Post Settings defaults to Global Settings for lazy loading, right-click protection, and drag-to-save protection. These defaults apply when compatible FolioBlocks content is first added and remain overridable per Page/Post without changing existing published content.
- Added FolioBlocks Pro support for Livid watch and embed URLs in the Video Block and Video Gallery.

### Fixed
- Fixed Global Settings Watermarks rows on mobile so saved watermark Edit buttons stay right-aligned when there is enough horizontal space.
- Fixed Proofing Gallery filtering with Masonry galleries on the front end so visible images reflow into gaps left by hidden filtered images.
- Fixed stale Proofing Gallery statuses in the Posts and Pages admin lists after a proofing gallery is removed or replaced.
- Fixed Proofing Sessions admin reporting so historical sessions detached from the current page content are clearly marked instead of being presented as current page reports.

## [1.5.1] - 2026-08-20
### Added
- New Proofing Gallery admin bar component that displays status of Proofing Galleries in real time.

### Fixed
- Fixed mobile styling on Proofing Sessions page and Proofing Reports.

## [1.5.0] - 2026-08-05
### Fixed
- Fixed bug where EXIF data with Unknown fields hidden was not centered in Lightbox view. 
- Fixed bug in Filmstrip Gallery that caused a fatal error on free version of 1.5.0
- Fixed bug in Video Block that caused undefined variable error on free version of 1.5.0

## [1.5.0] - 2026-08-04
### Changed
- Refinements to the Proofing Session page. 

## [1.5.0] - 2026-07-28
### Added
- Added Proofing Gallery light and dark UI modes for the filter bar, flag popovers, and comment popovers.
- Added Proofing Gallery Save & Continue and Submit button alignment controls.
- Added Proofing Gallery Save & Submit button style controls for text, background, border, radius, padding, font size, and button gap.
- Added a dedicated Proofing Gallery Save & Submit Settings inspector panel.
- Added a Proofing Gallery block-level option to email the site admin when a proofing session is submitted, with its default value inherited from Global Settings.
- Added Global Settings controls for Proofing Gallery saved session retention, submitted session retention, and admin email notifications on proofing submission.
- Added global Social Sharing source settings with a five-source selection limit.
- Added default watermark behavior for new compatible blocks, including support for changing the global default watermark without updating each gallery.
- Added Filmstrip Gallery watermark support for the editor, front-end main image, and lightbox images.
- Added optional Lightbox image counters for gallery blocks, showing the current image position and total image count.
- Added optional Lightbox zoom controls for Image Blocks and gallery lightboxes, including click-to-zoom, double-click zoom, cursor/trackpad panning, and a hand cursor while zoomed.

### Changed
- Split Proofing Gallery inspector controls into clearer Client Settings, Proofing Gallery Settings, Save & Submit Settings, Watermark Overlay, Proofing Appearance, and Save & Submit Button Styles areas.
- Updated the Proofing Gallery front-end password gate to use the same password form structure, wording, and styling as the gallery/Page and Post password component.
- Updated Proofing Gallery setup so client email and gallery password are entered from Client Settings, reducing browser password-save prompts during the setup flow.
- Updated Proofing Gallery so the Page/Post Password Protect Page setting is enforced when a Proofing Gallery block is present, while the password itself is managed by the Proofing Gallery block.
- Updated Proofing Gallery session cleanup to use editable Global Settings instead of fixed retention constants.
- Updated submitted Proofing Gallery email notifications so they are sent only when a session first transitions to submitted.
- Updated watermark sizing to use a shared square-aware formula across editor previews, front-end gallery images, Global Settings previews, and lightbox images.
- Updated Carousel Gallery watermark sizing and inset calculations to use the carousel image height as the baseline for more consistent watermark size and placement across horizontal and vertical images.
- Updated Global Settings so the Watermarks section is one combined panel and the redundant intro panel is removed.
- Simplified Social Sharing controls so sources are managed globally and social sharing can be selected directly in Lightbox Content or Overlay Content controls.
- Moved Pro-only PHP, CSS, and JavaScript files into `includes/pro/` so Free and Pro packaging boundaries are easier to maintain.
- Moved Proofing Gallery-related styles out of the Image Block stylesheet where possible so they are not loaded unnecessarily for non-proofing galleries.

### Fixed
- Fixed Page/Post password protection controls disappearing for regular galleries after Proofing Gallery changes.
- Fixed Proofing Gallery dark mode not applying to the flag popover in the editor.
- Fixed Proofing Gallery front-end password gate wording and layout differences compared with other gallery password gates.
- Fixed Proofing Gallery setup flow triggering browser password-save prompts after entering client email and password.
- Fixed redundant Proofing Gallery setup messages in the placeholder flow.
- Fixed Carousel Gallery images sometimes rendering at `0px` width after transforms or initialization by removing the problematic image container inline-size behavior.
- Fixed Social Sharing settings not persisting after refresh and not reflecting changed global source selections.
- Fixed Social Sharing controls allowing more than five selected services.
- Fixed the default watermark setting not persisting after refresh.
- Fixed newly enabled watermarking so compatible blocks use the current global default watermark by default.
- Fixed square or near-square images rendering visually oversized watermarks compared with other image proportions.
- Fixed Filmstrip Gallery watermarks not appearing in the editor, on the front-end main image, or in the lightbox.
- Fixed watermark overlays rendering safely without broken output when a selected or default watermark is deleted.
- Fixed the Proofing Gallery editor stylesheet warning caused by the nonstandard `text-security` CSS property.

## [1.5.0] - 2026-07-03
### Added
- Added the initial Proofing Gallery setup flow with client email, gallery password, gallery style selection, and image upload/media library steps.
- Added Proofing Gallery nesting support for Grid, Justified, and Masonry galleries with nested Image Blocks.
- Added Proofing Gallery front-end password gating, with site admins able to view locked galleries without entering the password.
- Added Proofing Gallery inspector controls for client email, gallery password, gallery style, proofing options, filter bar alignment, watermark overlay, and image styles inherited by nested images.
- Added proofing-specific thumbnail controls for Heart, Flag, and Comment states in the editor and on the front end.
- Added proofing-specific filtering by hearted images, commented images, and red, orange, or green flags.
- Added front-end Proofing Gallery filter controls, thumbnail proofing controls, comment popover, flag color picker, and Save & Continue and Submit action buttons.
- Added shared Proofing Gallery context detection so nested galleries and Image Blocks can adjust controls when used inside a Proofing Gallery.

### Changed
- Moved Proofing Gallery layout settings such as columns, gaps, row height, and resolution to the nested gallery blocks instead of duplicating them on the Proofing Gallery block.
- Hid unsupported or duplicate nested gallery controls inside Proofing Gallery, including randomize order, gallery click settings, gallery hover settings, gallery filtering settings, social sharing, and duplicate watermark controls.
- Hid Image Block click and hover settings when Image Blocks are nested inside a Proofing Gallery.
- Updated nested gallery defaults inside Proofing Gallery so Grid, Masonry, and Justified galleries retain their own default layout values.
- Moved reusable proofing filter bar and thumbnail icon styles into front-end stylesheets so they can be shared by the editor and front end.
- Refined Proofing Gallery thumbnail icon styling with translucent inactive circles and solid white selected/hover states for clearer heart, flag, and comment visibility.
- Updated Proofing Gallery front-end action buttons to better match the editor primary and secondary button treatment.
- Updated Proofing Gallery watermark handling so the Proofing Gallery block owns watermark settings and syncs configured watermark values to the nested gallery.

### Fixed
- Fixed Proofing Gallery save/refresh behavior so nested gallery content persists instead of returning to the setup state.
- Fixed Proofing Gallery full-width behavior when nested inside Group blocks, including cases where the parent Group has padding.
- Fixed editor crashes caused by missing translation imports in Proofing Gallery work.
- Fixed Proofing Gallery rendering so it no longer displays the temporary light blue placeholder background, border, or radius once a gallery is present.
- Fixed Proofing Gallery drop shadows being clipped at the bottom of the gallery.
- Fixed Proofing Gallery filtering with Justified and Masonry layouts so filtering triggers layout recalculation and avoids uneven rows or masonry gaps.
- Fixed the flag color picker popover so it anchors to the flag icon instead of opening beneath the image.
- Fixed Proofing Gallery watermark previews so gallery-image watermarks render in the editor when configured from the Proofing Gallery block.
- Fixed List View thumbnail refreshes so dragging images into Modular Gallery is less likely to disrupt the editor's List View.
- Fixed the admin review link so an expired review notice no longer shows a WordPress "link expired" error.
- Improved review notice actions so stale Maybe Later and I Already Did links can still dismiss the notice.

## [1.5.0] - 2026-07-02
### Added
- Added full Gradient Overlay support for Image Block, Video Block, image galleries, Video Gallery, and Filmstrip Gallery.
- Added a dedicated Gradient Overlay style for full-cover gradient backgrounds while preserving the existing Bottom Gradient image overlay behavior.
- Added Hover Effect controls with Zoom In, Zoom Out, Lift, Tilt, Pop, Glare, Pan, and Desaturate effects.
- Added pointer-aware Tilt hover behavior so image and video surfaces tilt based on cursor position.
- Added Overlay Entrance controls for supported overlays, including fade and slide directions.
- Added overlay typography controls for Image Block and image gallery overlays, including theme font family plus weight and style.
- Added gradient overlay support to gallery defaults and per-image or per-video hover overrides.
- Added gradient-safe CSS background sanitization for overlay backgrounds.
- Added support for Image Rows inside Modular Gallery Image Stacks.
- Added an Image Stack toolbar button for inserting a nested Image Row.
- Added an initial FolioBlocks Global Settings page with saved watermark management.
- Added multiple named saved watermarks with upload/select image controls, default watermark selection, and compact editable saved watermark rows.
- Added live watermark previews with aspect-ratio preview buttons and a larger modal preview.
- Added Pro Watermark Overlay controls for Image Block and image gallery blocks, with editor previews and frontend rendering on gallery images, lightbox images, or both.
- Added a Pro page-level Disable Drag To Save control for compatible FolioBlocks media.
- Added Pro support for Bunny Stream, Cloudflare Stream, DailyMotion, Loom, VideoPress, and Wistia to Video Block and Video Gallery embeds.
- Added Social Media Sharing controls for Image Block and image gallery lightboxes and hover overlays.
- Added a FolioBlocks blue editor icon cue with tooltip for Image Blocks that have per-image gallery overrides enabled.

### Changed
- Renamed Gradient Bottom to Bottom Gradient in the editor while preserving the existing `gradient-bottom` saved value for backwards compatibility.
- Renamed Hover Style controls to Overlay Style for clearer editor wording.
- Split overlay background controls so Color Overlay uses solid colors and Gradient Overlay uses gradient backgrounds.
- Updated Video Block and Video Gallery overlays to use separate Color Overlay and Gradient Overlay styles.
- Improved Tilt, Pop, Glare, and related hover effects so they apply consistently across image and video blocks.
- Updated Modular Gallery Image Rows and Image Stacks so empty placeholder Image Blocks are removed automatically when a populated Image Block is dragged in.
- Improved Modular Gallery editor layout recalculation after dragging images into large galleries.
- Simplified saved watermark settings to focus on image, opacity, size, inset, position, and repeat controls.
- Updated watermark preview inset handling so the inset is calculated from the preview short edge and applied equally on all sides.
- Updated watermark overlay layering so watermarks sit above images while remaining beneath hover overlays, links, cart, download, and lightbox controls.
- Updated watermark overlay sizing to use one shared short-edge formula across dashboard previews, editor overlays, frontend gallery images, and lightbox images.
- Removed the sidebar and quick links from the initial watermark settings experience to give the content more room.
- Refined Social Media Sharing controls so sharing sources are selected once in a dedicated panel, while Lightbox and Overlay Content controls only manage where sharing appears.
- Improved Social Media Sharing editor controls, overlay icons, and lightbox icons for better spacing, consistent circular icon sizing, and clearer source selection.
- Removed Mastodon from Social Media Sharing sources and normalized selected source order so frontend links follow the editor service order.

### Fixed
- Fixed Modular Gallery layouts sometimes requiring an extra image move before recalculating after newly dragged images finished loading.
- Fixed redundant Image Row editor layout application that could reuse the first row layout across other rows in large Modular Galleries.
- Fixed nested Modular Gallery Image Rows inside Image Stacks so increasing the gallery gap preserves each image's natural aspect ratio.
- Fixed Social Media Sharing overlay and lightbox links so they remain clickable when an image also has lightbox behavior enabled.

## [1.4.5] - 2026-07-15
### Fixed
- Fixed a PHP fatal error in Image Block rendering caused by missing shared CSS value sanitizers in the 1.4.4 package.
- Improved review notice actions so stale Maybe Later and I Already Did links can still dismiss the notice.

## [1.4.4] - 2026-07-15
### Fixed
- Fixed the admin review link so an expired review notice no longer shows a WordPress "link expired" error.

## [1.4.3] - 2026-07-15
### Fixed
- Fixed Grid and Masonry Gallery editor syncing so repeated autosaves cannot duplicate existing gallery images.

## [1.4.2] - 2026-07-13
### Fixed
- Fixed Modular Gallery row alignment when Image Stacks appear beside Image Blocks.

## [1.4.1] - 2026-07-01
### Fixed
- Fixed Image Block lightbox sizing so smaller source images can expand correctly in fullscreen mode while keeping watermark overlays aligned to the rendered image.
- Fixed a bug in Modular Gallery where gallery images could flash on screen before gallery styles had properlly loaded. 

## [1.4.0] - 2026-06-25
### Added
- Added responsive desktop, tablet, and mobile gap controls to Masonry, Justified, Modular, and Video Galleries.
- Added a fullscreen control to Video Block and Video Gallery lightboxes that expands the playing video.
- Added the same drop shadow style presets to Video Block and Video Gallery thumbnails.
- Added Subtle, Soft, Elevated, and Dramatic drop shadow presets for Image Block and photo galleries.
- Added tap-to-hide Lightbox controls and captions for distraction-free image viewing, plus swipe navigation on touch devices.
- Added Dark and Light appearance options for image lightboxes, with per-image overrides able to inherit future gallery appearance changes.
- Added combined Image Title, Image Caption, and EXIF Data display options for image lightboxes.
- Added optional WooCommerce and Page/URL link icons when thumbnail linking is enabled.
- Added a Pro-only fullscreen button to Image Block lightboxes, positioned at the bottom right and available with the `F` keyboard shortcut.
- Added a Pro-only, permission-aware per-image action for syncing Image Block titles, captions, and alternative text to the WordPress Media Library, with loading, success, and error feedback.
- Added Pro-only per-image click and hover overrides for Grid, Justified, Masonry, Carousel, and Modular gallery Image Blocks, including effective-action destination controls for WooCommerce products, custom URLs, and Page/Post links.
- Added shared Gallery Click Settings, Gallery Click Styles, Gallery Hover Settings, and per-image click and hover overrides to Filmstrip Gallery.
- Added Image Block lightbox support to Filmstrip Gallery, including scoped Filmstrip image navigation, inherited and per-image lightbox appearance/content settings, and EXIF display.
- Added Filmstrip Lightbox-to-fullscreen handoff, with the Lightbox fullscreen control hidden when Filmstrip fullscreen is disabled.
- Added optional Pro seamless front-end looping to Carousel Gallery, with the first image centered beside the preceding last image and continuous arrow, keyboard, swipe, and autoplay navigation.
- Added native WordPress password protection controls to the FolioBlocks Page Settings panel for Posts and Pages.
- Added Video Title, Play Button, and Filtering Category combinations to Video Block and Video Gallery Overlay Content controls.
- Added Pro-only per-video Gallery Hover Settings overrides to Video Blocks inside Video Galleries, including per-video hover styles, overlay content, visibility, and Color Overlay colors.

### Changed
- Made responsive image gap controls for Masonry and Justified Galleries a FolioBlocks Pro feature while retaining the free Remove Image Gap option.
- Improved Justified Gallery row balancing so completed rows stay closer to the preferred row height.
- Consolidated image and video border, radius, color, and drop shadow controls into a shared Image Style control with consistent 15px border width and 50px radius limits.
- Moved Pro Lazy Load and Disable Right-Click controls from individual block settings into a conditional FolioBlocks panel in the editor Page & Post settings.
- Moved gallery, Image Block, and Video Block transforms into FolioBlocks Pro.
- Moved per-image gallery filtering categories into the WordPress 7.0 Content inspector while preserving their Settings inspector location on older WordPress versions.
- Renamed the per-image filtering panel to Gallery Filtering Categories.
- Restyled Image Block EXIF metadata as a compact read-only card with clearer spacing and visual separation from editable image metadata.
- Updated WooCommerce Product Info lightbox and hover-overlay content so images without linked products display no fallback caption or title.
- Updated Filmstrip Gallery editor previews and front-end hover overlays to follow the same no-fallback Product Info behavior.
- Reworked Filmstrip Gallery editor and front-end main-image markup to use the shared Image Block media and overlay structure, keeping overlays and action controls aligned to the displayed image.
- Updated Filmstrip Gallery front-end image switching to resolve effective gallery or per-image click actions, destinations, icon styles, hover overlays, and Lightbox settings.
- Updated Filmstrip fullscreen mode to quietly inherit the active image's effective Lightbox Dark or Light appearance when Lightbox is enabled.
- Styled native WordPress password forms with a simple, neutral, responsive layout on password-protected Posts and Pages.
- Split Video Gallery and Video Block click and hover settings into dedicated inspector panels.
- Added Dark and Light appearance modes for Video Gallery and standalone Video Block lightboxes.
- Moved Video Block thumbnail, video URL, title, description, and conditional gallery filtering categories into the WordPress 7.0 Content inspector while preserving their existing Settings inspector locations on older WordPress versions.
- Reworked Video Block and Video Gallery hover controls to use Hover Style, Overlay Content, and Always Display Overlay controls consistent with the photo galleries.
- Moved Video Block and Video Gallery Color Overlay color controls into Gallery Hover Styles tools panels and added neutral default overlay colors.
- Updated Video Block and Video Gallery play buttons with a circular border that inherits the effective overlay text color.
- Added responsive Desktop, Tablet, and Mobile gap controls to Carousel Gallery.
- Renamed Video Block and Video Gallery Lightbox Layout controls to Lightbox Content and reordered Lightbox Appearance choices to list Light before Dark.
- Reworked free-version Pro feature notices across image, video, gallery, Before & After, Loupe, and Background Video blocks with clearer feature summaries and consistent Get FolioBlocks Pro actions.
- Updated the Free vs Pro settings page with FolioBlocks 1.4 features and current control names.

### Fixed
- Fixed Image Block and Video Block transforms disappearing when premium scripts loaded before their block registrations, restoring transforms from core Image, Video, YouTube, and Vimeo blocks.
- Fixed gallery transforms dropping matching responsive column and gap settings.
- Fixed Justified Gallery rows sometimes stopping short of the gallery edge when using larger image gaps.
- Fixed Hide Unknown EXIF Fields failing when missing metadata was stored using a different site locale.
- Fixed image Lightbox navigation arrows overlapping captions on mobile devices.
- Fixed Video Block and Video Gallery lightbox titles retaining dark-mode text colors when using Light appearance.
- Fixed Video Block and Video Gallery lightboxes appearing beneath theme headers and other high-stacking elements by mounting them at the document root.
- Fixed Carousel Galleries occasionally appearing too small when reopening a page in the block editor.
- Fixed Elevated and Dramatic image shadows being clipped by Carousel Gallery containers.
- Improved Safari reliability for large gallery blur overlays and added a direct-filter fallback for Carousel Lightbox backgrounds.
- Fixed an Image Block editor crash when changing gallery overlay content from EXIF Data to Product Info.
- Fixed the Filmstrip Gallery `useSelect` capabilities warning caused by unstable selector return values.
- Fixed Filmstrip Gallery horizontal-image overlays extending beyond the displayed image in the editor and front end.
- Fixed Filmstrip Gallery per-image hover overrides not rendering on the front end.
- Fixed Filmstrip Gallery WooCommerce-linked images rendering at a different size than their overlay wrapper.
- Fixed Filmstrip Gallery action controls and links retaining stale WooCommerce, download, Custom URL, or Page/Post behavior when switching images.
- Fixed stray control syntax text appearing in Gallery Click Settings when Image Downloads were enabled.
- Fixed YouTube videos failing to preview in the Video Block and Video Gallery editor in Chromium browsers by using the WordPress oEmbed preview flow.
- Fixed Color Overlay titles, filtering categories, and play buttons inheriting the text shadow used by image-based hover styles.
- Fixed Video Block, Video Gallery, Background Video, and custom image URL fields accepting arbitrary text instead of requiring valid URLs.
- Fixed Pro gallery transforms sometimes being unavailable when premium scripts loaded before their gallery block registrations.

## [1.3.1] - 2026-06-03
### Added
- Added shared premium control helpers for repeated Image Click Styles, simple gallery toggles, List View thumbnails, and gallery filtering editor controls.
- Added shared editor-side filtering support for Grid, Justified, Masonry, and Video Gallery blocks, including active-filter reset behavior when selected child items are hidden by the current filter.

### Changed
- Refactored Grid, Justified, Masonry, Modular, Carousel, Filmstrip, Image Block, and Video Gallery premium controls to reduce duplicated inspector and editor enhancement code.
- Updated gallery List View thumbnail registration to use a shared helper for gallery containers while preserving Image Block and Video Block thumbnail-producing behavior.
- Updated randomize order editor behavior so gallery transforms do not immediately reshuffle copied media on mount.
- Replaced deprecated WordPress `getMedia` selector usage with `getEntityRecord( 'postType', 'attachment', id )`.
- Cleaned up redundant legacy lightbox style filter registrations now handled by the shared Image Click Styles helper.

### Fixed
- Fixed randomized gallery order on the front end so randomized galleries reshuffle on refresh instead of preserving the editor order.
- Fixed block transform nested update errors caused by randomize-order effects firing during transformed block mount.
- Fixed Carousel Gallery randomize markup so front-end randomization is enabled consistently with the other galleries.
- Fixed duplicate Grid Gallery editor enhancement registration that could mount incomplete premium enhancement props.
- Fixed import casing and removed leftover debug/dead premium control code.

## [1.3.0] - 2026-06-01
### Added
- Added a Pro-only image metadata sync action plan for syncing Image Block and gallery image metadata back to the WordPress Media Library.
- Added a Hide Unknown EXIF Fields toggle when Show EXIF Data is selected for Lightbox Content or Overlay Content in shared gallery controls.
- Added gallery context support for hiding unknown EXIF fields in Grid, Carousel, Justified, Masonry, and Modular galleries.
- Added a FolioBlocks REST metadata fallback for attachment shutter speed values so Image Blocks can read shutter speed data when WordPress core stores it as `0`.
- Added dedicated PHP include files for EXIF metadata helpers and SVG allowed HTML helpers.

### Changed
- Updated Image Block front-end rendering so EXIF lightbox captions and hover overlays omit unknown fields when the new Hide Unknown EXIF Fields option is enabled.
- Updated Image Block editor previews so EXIF hover overlays do not fall back to title text when all EXIF fields are hidden.
- Improved EXIF hover overlay sizing with container-query based padding, icon, gap, ISO, and value sizing.
- Added a Grid Gallery-specific EXIF overlay sizing floor so vertical images display metadata at a more readable size without changing Masonry or Justified gallery sizing.
- Moved SVG sanitization helper functions out of `folioblocks.php` and into `includes/php/svg-allowed-html.php`.

### Fixed
- Fixed 30-second shutter speed values being displayed as Unknown by reading both `ExposureTime` and `ShutterSpeedValue` EXIF fields.
- Fixed stored Unknown EXIF attributes preventing Image Blocks from refreshing metadata when the attachment has updated values available.
- Fixed Carousel Gallery controls disappearing after resetting icon and background colors by normalizing empty saved color values to front-end defaults.
- Fixed Carousel Gallery control button sizing so play and chevron icons remain visible and centered after style resets.
- Fixed EXIF hover overlays rendering empty overlay containers when all fields are hidden.

## [1.3.0] - 2026-05-29
### Added
- Added a WooCommerce product toolbar shortcut to Image Blocks when WooCommerce linking is active, including standalone Image Blocks and Image Blocks inside galleries.

### Changed
- Renamed gallery click and hover control panels to Gallery Click Settings and Gallery Hover Settings, with matching Gallery Click Styles and Gallery Hover Styles labels.
- Renamed Image Block hover controls to Image Hover Settings and Image Hover Styles.
- Moved per-image gallery filtering categories into the Image Block settings inspector below Image Click Settings, and renamed the panel to Image Filtering Settings.

### Fixed
- Fixed Masonry Gallery front-end column handling so desktop, tablet, and mobile column settings respect saved user values instead of falling back to defaults.
- Fixed gradient hover overlays remaining visible when macOS Reduce Motion is enabled.
- Fixed Image Block filtering category controls disappearing when gallery filtering is enabled.

## [1.3.0] - 2026-05-27
### Added
- Added WordPress 7.0 List View inspector support to all FolioBlocks gallery container blocks.
- Added List View thumbnail previews for standalone FolioBlocks Image Blocks and Video Blocks.

### Changed
- Improved List View thumbnail previews so image and video gallery children display stable thumbnails in both the editor List View and the List View inspector tab.

### Fixed
- Fixed bug in Masonry Gallery that prevented correct column count from being used. 
- Fixed Masonry Gallery front-end layouts so multiple Masonry galleries on the same page initialize independently instead of only laying out the first gallery.
- Fixed Justified Gallery front-end layouts so multiple Justified galleries on the same page initialize independently instead of leaving later galleries hidden or unloaded.
- Fixed Justified Gallery front-end filtering so each gallery filter bar only updates its own gallery instance.
- Fixed the FolioBlocks WordPress admin menu icon so it displays at the correct size and color when the FolioBlocks menu item is not selected.

## [1.3.0] - 2026-05-26
### Added
- Added a new Image Click Behavior control model for Image Block and all photo galleries.
- Added premium image linking support for Image Block and all photo galleries, including Media File, Custom URL, and Page/Post link actions.
- Added per-image Custom URL and Page/Post link controls for Image Blocks used inside galleries.
- Added toolbar shortcuts for editing Custom URL and Page/Post links on Image Blocks when those click behaviors are active.
- Added a shared premium helper for repeated Image Click Behavior controls used by multiple gallery blocks.
- Added a shared premium helper for repeated Image Hover Style controls.
- Added WordPress 7.0 Content inspector support for Image Block metadata controls.
- Added EXIF metadata capture for Image Blocks, including camera model, focal length, shutter speed, aperture, and ISO.
- Added Show EXIF Data as a premium Lightbox Content option for Image Block and photo galleries.
- Added Show EXIF Data as a premium Overlay Content option for Image Block and photo galleries, including Filmstrip Gallery.
- Added compact EXIF icon/value displays for lightbox captions and hover overlays.
- Added separate Chip Overlay color controls in the Image Hover Style tools panel.
- Added documentation for future premium control refactor candidates.

### Changed
- Replaced separate Lightbox, Image Download, and WooCommerce toggles with a single Image Click Behavior select control.
- Replaced the Image Hover Settings toggle flow with a single Hover Style select control for Image Block and Grid Gallery.
- Added Image Title, Image Caption, and conditional WooCommerce Product Info choices to Image Hover Settings overlay content.
- Moved custom Color Overlay colors into an Image Overlay Styles tools panel for Image Block and Grid Gallery.
- Renamed E-Commerce style panels to Image Click Styles.
- Updated Filmstrip Gallery to use Image Click Behavior without a Lightbox option, preserving its fullscreen-focused behavior.
- Updated Filmstrip Gallery front-end rendering to support Media File, Custom URL, and Page/Post links while avoiding empty image links.
- Updated Filmstrip Gallery hover overlays to support Image Title, Image Caption, Product Info, and EXIF Data from the same Overlay Content model.
- Reordered Image Download and WooCommerce secondary controls so the selected click behavior settings appear before optional Lightbox settings.
- Repositioned standalone Image Block WooCommerce product linking controls and added contextual Image Click Behavior help text.
- Improved Page/Post link control styling with a compact selected-link preview, inline remove control, and better spacing around new-tab toggles.
- Moved Image Block caption, title, and alternative text controls into the WordPress 7.0 Content inspector while preserving the existing layout for older WordPress versions.
- Updated Carousel Gallery to use the same Image Click Settings and Image Hover Settings panel structure as the other photo galleries.
- Updated Grid Gallery to use the shared premium Image Click controls used by the other photo galleries.
- Replaced the Lightbox caption toggle with a premium Lightbox Content select control for title, caption, product info, and EXIF display options.
- Kept the base Lightbox action available to free users while moving Lightbox Content display options into premium controls.
- Moved Image Block EXIF data display behind premium controls so free users see a Pro notice instead of the metadata panel.
- Refined the FolioBlocks admin Dashboard with a more premium branded header, constrained layout, and softer panel treatment.
- Updated Available Blocks cards with dark premium styling, FolioBlocks blue icon buttons, and improved icon alignment.
- Improved Dashboard Quick Links with SVG icon panels, unified button styling, and branded Feedback coloring.
- Limited the Dashboard changelog panel height with an internal scroll area for a cleaner right column.

### Fixed
- Fixed a typo in the Filmstrip Gallery Image Hover Settings panel title.
- Fixed Image Block inspector panel regressions where Image Hover Settings disappeared and Lazy Load appeared inside Image Click Settings.
- Fixed gallery Image Click Settings so WooCommerce, Download, Custom URL, and Page/Post secondary controls display when selected.
- Fixed WordPress 7.0 Image Block Content inspector layout by wrapping metadata controls in an Image Content panel.
- Fixed Fade Overlay inheriting custom Color Overlay background colors when switching hover styles.
- Fixed Gradient Overlay EXIF text and icons to render in white for better contrast.
- Fixed EXIF Lightbox output so missing metadata displays Unknown values instead of hiding the EXIF panel.
- Fixed FolioBlocks admin Dashboard stylesheet cache busting so updated dashboard styling loads correctly after plugin updates.

## [1.2.9] - 2026-05-18
### Added 
- Added Block Transforms support to convert WordPress Video, YouTube Embed, and Vimeo Embed blocks into a FolioBlocks Video Block.  

### Fixed
- Added attribute parity in Block Transforms feature
- Fixed Vimeo private link support in Video Block and Video Gallery lightboxes by preserving Vimeo privacy hashes in embed URLs.
- Fixed Video Block and Video Gallery lightbox sizing so 16:9 videos are not clipped in Chromium-based browsers.
- Improved Video Block and Video Gallery split lightbox sizing so videos with descriptions use more of the available viewport.

## [1.2.8] - 2026-05-14
### Added
- Support to transform a WordPress gallery into a FolioBlocks gallery. 

### Changed
- Updated existing block transforms so all galleries, except Modular, can transform into one another. 

### Fixed
- General secuirty improvements based on code audit. 
- Fixed a bug that prevented custom image sizes from registered by galleries. 

## [1.2.7] - 2026-04-27
### Fixed
- Fixed a bug in Video Gallery that cause the block to crash in WordPress 7.0 
- Fixed deprecation warnings raised by WordPress 7.0 in our CompactTwoColorControl component. 

### Changed
- Updated Swedish translations. 
- Changed Dashboard icon to better follow WordPress standards. 

## [1.2.6] - 2026-04-24
### Fixed
- Fixed a bug in Modular Gallery that prevented the correct image resolution from being used in the front-end. 

## [1.2.5] - 2026-04-16
### Removed 
- Removes support for coverting legacy (Portfolio Blocks) blocks into FolioBlocks blocks. 

### Changed
- Improves Swedish translations 

## [1.2.4] - 2026-03-25
### Changed 
- Server configuration information is no longer wrapped for translation. 

### Added
- Added initial translation support for the admin screens and block settings. 
- Added Swedish, Italian, Spanish, and French langauge traslations. 
- Added support for block transform on Image Block to allow conversion into core/image block when used outside of galleries. 
- Added support to core/image blocks to allow them to transform into FolioBlocks Image Blocks. 

### Fixed
- Fixed a bug on the settings page that prevent fetching images from FolioBlocks website. 

## [1.2.3] - 2026-03-17

### Fixed
- Fixed bug that caused undefined variable warning in Grid Gallery

## [1.2.2] - 2026-03-11

### Added
- Added responsive settings to Row Height slider in Justified Gallery Block.

### Changed  
- Updated Lightbox on Image Block to fill more of the viewport when exapnded. 
- Increased maximum row height value on Justifed gallery block. 

## [1.2.1] - 2026-02-24

### Added
- Added support for videos from Bunny Stream to the Video Block and Video Gallery. 

### Changed 
- Moved video parsing logic from block into seperate helper file. 

## [1.2.0] - 2026-02-18

### Released
- Public release of Filmstrip Gallery & Background Video Block. 
- Public release of Block Transforms. 
- Public release of new Custom Color Overlay in all galeries. 
- Public release of Overlay Styles on Video Block and Video Gallery. 
- Public release of multi-category filtering in all galleries.

### Fixed
- Layout bugs in Background Video Block. 

### Changed 
- Updated Free Vs Pro Page.

## [1.1.8] - 2026-02-18

### Fixed 
- Bug that prevented Play/Pause and Full Screen from being accessed when overlay was enabled on Filmstrip Gallery.

## [1.1.7] - 2026-02-17

### Changed
- Prevent Filmstirp Gallery coming into focus when autoplay is enabled in the editor.

### Added 
- Added support for setting Add To Cart icon behavior when using WooCommerce integration on Video Block & Video Gallery. 
- Added Randomize Image Order feature to Filmstrip Gallery. 

### Fixed
- Fixed a bug in Add To Cart icon on Video Block and Video Gallery that prevent Hover display. 
- Fixed a bug in Image Block that prevent drop shadow from being applied when used individually. 

## [1.1.6] - 2026-02-16

### Fixed
- Layout related bugs on Background Video Block. 
- Fixed a bug on Video Block and Video Gallery Block that threw up warning on the free verion of FolioBlocks. 
- Fixed a bug on Video Block that displayed an empty PanelBody. 
- Fixed bugs on Carousel, Grid, Justified, Masonry, and Video Gallery blocks that displayed a Notice out of alignment.   

## [1.1.5] - 2026-02-14

### Added
- Added support for setting multiple categories per image when filtering in Grid, Justified, and Masonry Galleries. 
- Added support for setting multiple categories per video when filtering in Video Gallery. 
- MediaPlaceholder for initial state on Background Video Block. 

### Fixed
- Moved Enable Full Screen into premium.js 
- Fixed visual layout bugs in Filmstrip Gallery. 

### Changed
- Updated Filmstrip Gallery to set image ID and srcset size. 
- Updated Carousel Gallery to use custom CompactTwoColorControl. 

## [1.1.4] - 2026-02-11

### Added
- Build initial render.php file for Filmstrip Gallery.
- Added support for Block Transforms for Carousel Gallery and Filmstrip Gallery. 
- Filmstrip Gallery block now supports setting image resolution. 
- Filmstrip Gallery now supports showing title on hover. 

## [1.1.3] - 2026-02-09

### Added
- Added new Filmstrip Gallery block. 
- Added Overlay styles (Default, Blur, & Color) to Video Block & Video Gallery.

### Fixed
- Bug in Color and Fade Overlay that affected image title rendering. 
- Moved wooCartIcon into new icons helper file. 

### Changed
- Merged Title and Play button visibility into one control on Video Block & Video Gallery. 
- Replaced Play button icon on Video Block with SVG variant. 
- Combined all icon helper files into one file. 

## [1.1.2] - 2026-02-06

### Added 
- Added keyboard full-screen support (F) for the Video Lightbox. 
- Added support for Disable Right Click to Background Video Block. 
- Added block transforms on Grid Gallery, Justified Gallery, and Masonry Gallery. 

### Changed
- Updated the Free Vs Pro page to include new blocks and new features.
- Prevent all blocks from transforming into Groups, Columns, or Details blocks. 

## [1.1.1] - 2026-02-05

### Added 
- Added a new Background Video Block. 
- Added a new Color Overlay where you can select the Color of the Overlay & Text

## [1.1.0] - 2026-01-21

### Added
- Added style controls to set icon color and background color on Add To Cart and Download icons. 
- Added Drop Shadow control to Image Block. 
- Added new compact Border color component.
- WooCommerce Add To Cart Links now uses Ajax. 
- Images linked with WooCommerce can now select if the Add To Cart button Adds Product to Shopping Cart or leads to Product Page. 

### Fixed
- Visual bug in Modular gallery where margin bottom in stacked images created gap between image and the selection outline. 

### Changed
- Gallery Image Styles now all inside of a single filter. 

## [1.0.10] - 2025-12-23
### Fixed
- Bug in Modular Gallery border controls.
- Bug in playback controls on Carousel Gallery Block.

## [1.0.9] - 2025-12-18
### Fixed 
- Bug in Masonry Gallery Image Filtering 

## [1.0.8] - 2025-12-17
### Fixed 
- Bug in Grid Gallery layout logic
- Bug in Image block when using border-radius. 

### Changed
- Reduced availble border-width in all galleries to a maximum of 15px. 
- Reduced available border-radius on all galleries to a maximum of 50px. 
- Changed label names on all Gallery blocks to ensure matching language.
- Changed default setting for Image Downloads to "On Hover" to match default in WooCommerce Integration.

## [1.0.7] - 2025-12-15
### Fixed 
- Fixed bug in Grid Gallery that clipped images when set to content width.

## [1.0.6] - 2025-12-07
### Fixed 
- Fixed bug in Before & After block where slider could hide block outline.
- Fixed bug in Safari with Blur Overlay.
- Fixed layout issue with Justified Gallery when using Gallery Filtering.
- Fixed block previews on Image Block and Video Block.
- Fixed escaping issue on Loupe block.
- Fixed a layout issue with the final row on Justified Gallery.

### Added
- Add controls to access new Hover styles to Carousel, Grid, Justified, Masonery, and Modular galleries.
- Additional Hover Styles built into Image Block. 
- Adds Image Block and Video Block as standalone blocks. 
- Adds Lightbox, WooCommerce, Lazy Load, and Disable Right-click options to Video Block when used individually. 
- Adds Resolution, Lightbox, Hover, WooCommerce, Image Download, Lazy Load, Disable Right-Click options to Image Block when used individually.
- Added API Version to migration script in deprecated.js to prevent false warnings in WordPress 6.9. 

### Changed
- Updated Grid Gallery layout logic. 
- Removed pb-image-block-wrapper from Image Block except for on Masonry Gallery to improve dragability. 
- Updates the organization of controls on all bblocks. 

## [1.0.5] - 2025-11-27
### Added
- New Loupe Block introduced.

### Fixed 
- Fixed bug that prevented Disable Right-Click on Carousel Gallery.
- Fixed issue where Beofre & After Block placeholder would inherit color from parent.

### Changed
- Changed variable prefixes to comply with WordPress standards.

## [1.0.4] - 2025-11-25
### Changed
- Changed variable prefixes to comply with WordPress standards.

### Fixed
- Fixed escaping issues on dashboard pages.

## [1.0.3] - 2025-11-23
### Changed
- Improved loading method for premium scripts.
- Upgrade page now redirects to the FolioBlocks website pricing page.

## [1.0.2] - 2025-11-21
### Fixed
- Minor bugs in Grid, Justified, and Masonry galleries.

## [1.0.1] - 2025-11-20
### Added
- `is-loading` spinner added to Carousel, Grid, Justified, and Masonry galleries.

### Fixed
- Carousel height calculation bug.
- Issues related to FolioBlocks domain name switch.
- Confirmed WordPress 6.9 compatibility.

## [1.0.0] - 2025-11-18
### Added
- Public release.

### Changed
- Admin Dashboard rebuilt.

## [0.9.9] - 2025-11-16
### Changed
- Modular Gallery Block is now Pro only.
- Lightbox Caption and Show Title on Hover moved to Pro features.

## [0.9.8] - 2025-11-13
### Fixed
- Compliance fixes for WordPress.org requirements.

## [0.9.7] - 2025-11-11
### Changed
- Updated all block slugs; Portfolio Blocks renamed to FolioBlocks.

## [0.9.6] - 2025-11-09
### Changed
- Removed premium code from all free-version blocks.
- Updated PB Image Block and PB Video Block to remove premium code.

### Fixed
- Rebuilt PB Video Block Lightbox to match PB Image Block.

## [0.9.5] - 2025-10-28
### Changed
- Updated plugin slug for WordPress.org compliance.
- Added `deprecated.js` to all blocks to help beta testers transition to new slug.

## [0.9.4] - 2025-10-26
### Added
- Improved icon adjustment with border & border radius.

### Fixed
- TypeError issues across all blocks.
- Removed title tag from PB Image Block.
- Safari hover blur bug in Carousel Gallery.
- Grid Gallery filtering bug.
- Additional WordPress.org compliance fixes.

## [0.9.3] - 2025-XX-XX
### Added
- WooCommerce toggle now only appears when WooCommerce is active.

### Fixed
- Carousel icon sizing bug.
- Modular Gallery Add To Cart icon sizing bug.
- PB Image Block Add To Cart icon border bug.

## [0.9.2] - 2025-10-21
### Added
- WooCommerce integration to PB Video Block.
- WooCommerce integration to Video Gallery Block.

## [0.9.1] - 2025-10-20
### Changed
- Replaced front-end icons with PNG files for consistent sizing.

### Fixed
- Grid Gallery layout issue when icons were present.

## [0.9.0] - 2025-10-20
### Added
- WooCommerce integration to Carousel, Justified, Masonry, and Modular galleries.

## [0.8.9] - 2025-10-19
### Added
- WooCommerce integration to Grid Gallery.
- WooCommerce integration to PB Image Block.

## [0.8.8] - 2025-10-19
### Changed
- Rebuilt premium filters for consistency across blocks.

## [0.8.7] - 2025-10-19
### Fixed
- Bugs introduced in 0.8.6.
- Image Overlay coverage issue.

## [0.8.6] - 2025-10-18
### Added
- Improved entrance animations for all galleries.

### Fixed
- Video Block rendering bug when thumbnail missing.

## [0.8.5] - 2025-10-17
### Fixed
- Script loading bug.

## [0.8.4] - 2025-10-13
### Added
- Lazy Load & Disable Right Click for Video Gallery.
- Lazy Load & Disable Right Click for Before & After Block.

### Fixed
- Focus state bug in Carousel Gallery.

## [0.8.3] - 2025-10-10
### Added
- Title & Description in Lightbox for Video Gallery.

### Changed
- Improved accessibility of lightboxes with keyboard navigation.
- Disabled Image Gallery Lightbox inside editor.

### Fixed
- Carousel navigation sync bug.

## [0.8.2] - 2025-10-09
### Added
- FAQ section to readme.txt.
- 15 image/video limit to free version galleries.
- Alternate admin screen for premium users.
- Carousel Gallery icon update.

### Fixed
- Carousel centering issue.
- Carousel vertical orientation bug.

## [0.8.1] - 2025-XX-XX
### Fixed
- Additional WordPress Plugin Check issues.
- Premium script loading.

## [0.8.0] - 2025-XX-XX
### Added
- Required WordPress.org repository assets.

### Fixed
- Additional Plugin Check issues.

## [0.7.9] - 2025-XX-XX
### Added
- Lazy Load to all galleries.

### Changed
- Improved Modular Gallery layout performance.

## [0.7.8] - 2025-XX-XX
### Added
- Upgrade links for all locked free-version features.
- Auto-loading changelog from readme.txt in admin.

## [0.7.7] - 2025-XX-XX
### Added
- Lazy Load hooks to all galleries.

### Fixed
- Freemius bugs.

## [0.7.6] - 2025-XX-XX
### Fixed
- Freemius bugs.

## [0.7.5] - 2025-XX-XX
### Fixed
- Freemius bugs.

## [0.7.4] - 2025-XX-XX
### Added
- Freemius premium feature logic to Video Gallery Block.

## [0.7.3] - 2025-XX-XX
### Added
- Freemius premium feature logic to Carousel and Before & After blocks.

## [0.7.2] - 2025-XX-XX
### Added
- Freemius premium feature logic to Masonry & Modular galleries.

## [0.7.1] - 2025-XX-XX
### Added
- Freemius SDK.
- Freemius premium feature logic to Grid & Justified galleries.

## [0.7.0] - 2025-XX-XX
### Changed
- Moved Modular Gallery layout logic to parent block for performance.
- Updated preliminary screens for Modular & Video Gallery blocks.

## [0.6.9] - 2025-XX-XX
### Added
- Before & After comparison block.

### Fixed
- Block previews.
- Carousel resizing bug before saving.

## [0.6.8] - 2025-XX-XX
### Improved
- Stability when injecting thumbnails into List View.

## [0.6.7] - 2025-XX-XX
### Added
- Completed Carousel `render.php`.

### Fixed
- Container-type bug in PB Image Block.

## [0.6.6] - 2025-XX-XX
### Added
- Began building Carousel Gallery Block.

## [0.6.5] - 2025-XX-XX
### Added
- Custom icons to all blocks.

## [0.6.4] - 2025-XX-XX
### Fixed
- Download icon in Lightbox across galleries.
- Mobile arrow placement in Lightbox.

### Changed
- Adjusted download icon styles.

## [0.6.3] - 2025-XX-XX
### Changed
- Organized gallery settings.

## [0.6.2] - 2025-XX-XX
### Added
- Right-Click Prevention to Grid, Justified, Masonry, Modular Galleries.

## [0.6.1] - 2025-XX-XX
### Fixed
- Masonry border-related layout bug.
- Justified gallery mobile margin bug.

## [0.6.0] - 2025-XX-XX
### Added
- Image Download support to all image galleries.
- Updated hover behavior: titles shown instead of captions.

## [0.5.5] - 2025-XX-XX
### Added
- Border & border-radius support to PB Image Block and all galleries.

### Changed
- Moved Grid Gallery layout logic out of PB Image Block.

## [0.5.4] - 2025-XX-XX
### Added
- Responsive column control component.

### Fixed
- Masonry column count bug.

## [0.5.3] - 2025-XX-XX
### Added
- Began scaffolding Modular Gallery and Image Row blocks.
- Moved Filter Bar color settings into Styles panel.

## [0.5.2] - 2025-XX-XX
### Added
- License management UI.
