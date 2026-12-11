(function () {
	const assets = window.fbksMediaPickerAssets;
	let loaded = false;
	let opening = false;
	let assetLoad;

	function loadPicker() {
		const script = document.createElement('script');
		script.src = assets.script;
		const styles = assets.styles.map((href) => {
			const link = document.createElement('link');
			link.rel = 'stylesheet';
			link.href = href;
			return link;
		});
		const nodes = [...styles, script];

		return new Promise((resolve, reject) => {
			let remaining = nodes.length;
			const fail = () => {
				clearTimeout(timeout);
				for (const node of nodes) {
					node.onload = null;
					node.onerror = null;
					node.remove();
				}
				reject();
			};
			const timeout = setTimeout(fail, 15000);
			for (const node of nodes) {
				node.onerror = fail;
				node.onload = () => {
					if (--remaining !== 0) return;
					clearTimeout(timeout);
					if (typeof window.fbksOpenAdvancedMedia !== 'function') {
						fail();
						return;
					}
					loaded = true;
					resolve();
				};
				document.head.appendChild(node);
			}
		});
	}

	function ensurePicker() {
		if (!assetLoad) {
			assetLoad = loadPicker().catch((error) => {
				assetLoad = undefined;
				throw error;
			});
		}
		return assetLoad;
	}

	function preloadWhenBlockIsPresent() {
		const store = 'core/block-editor';
		const editor = wp.data.select(store);
		let previousIds;
		const checkBlocks = () => {
			const ids = editor.getClientIdsWithDescendants();
			if (ids === previousIds) return;
			previousIds = ids;
			if (!ids.some((id) => editor.getBlockName(id)?.startsWith('folioblocks/'))) return;
			unsubscribe();

			const preload = () => {
				// Preloading is silent. If it fails, a later click can retry.
				void ensurePicker().catch(() => {});
			};
			if (window.requestIdleCallback) {
				window.requestIdleCallback(preload, { timeout: 1000 });
			} else {
				setTimeout(preload, 0);
			}
		};
		const unsubscribe = wp.data.subscribe(checkBlocks, store);
		checkBlocks();
	}

	window.fbksRequestAdvancedMedia = (options, fallback) => {
		const types = options.allowedTypes || [];
		const [group] = (types[0] || '').split('/');
		if (
			!['image', 'video', 'audio'].includes(group) ||
			!types.every((type) => type === group || type.startsWith(group + '/'))
		) {
			fallback();
			return;
		}
		if (loaded) {
			if (!window.fbksOpenAdvancedMedia(options)) fallback();
			return;
		}
		if (opening) return;
		opening = true;
		const notices = wp.data.dispatch('core/notices');
		const noticeId = 'fbks-media-picker-loading';
		notices?.createInfoNotice(wp.i18n.__('Loading media…', 'folioblocks'), {
			id: noticeId,
			type: 'snackbar',
			isDismissible: false,
		});
		ensurePicker().then(
			() => {
				opening = false;
				notices?.removeNotice(noticeId);
				if (!window.fbksOpenAdvancedMedia(options)) fallback();
			},
			() => {
				opening = false;
				notices?.removeNotice(noticeId);
				fallback();
			}
		);
	};
	preloadWhenBlockIsPresent();
})();
