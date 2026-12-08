import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { draggedMediaIds, MEDIA_DRAG_TYPE } from './drag.mjs';

export function useMediaDrag({ selection, enabled, onDrop }) {
	const session = useRef(null);
	const ghost = useRef(null);
	const pending = useRef(false);
	const [count, setCount] = useState(0);
	const [target, setTarget] = useState('');
	const [busy, setBusy] = useState(false);
	const finish = useCallback(() => {
		session.current = null;
		ghost.current?.remove();
		ghost.current = null;
		setCount(0);
		setTarget('');
	}, []);
	useEffect(() => {
		const cancel = (event) => {
			if (event.key === 'Escape') finish();
		};
		document.addEventListener('keydown', cancel);
		document.addEventListener('dragend', finish);
		document.addEventListener('drop', finish);
		return () => {
			document.removeEventListener('keydown', cancel);
			document.removeEventListener('dragend', finish);
			document.removeEventListener('drop', finish);
			ghost.current?.remove();
		};
	}, [finish]);
	useEffect(() => {
		if (!enabled) finish();
	}, [enabled, finish]);
	const assign = async (operation) => {
		if (pending.current) return;
		pending.current = true;
		setBusy(true);
		try {
			await onDrop(operation);
		} finally {
			pending.current = false;
			setBusy(false);
		}
	};
	const accepts = (event) =>
		enabled &&
		!pending.current &&
		session.current &&
		Array.from(event.dataTransfer?.types || []).includes(MEDIA_DRAG_TYPE);
	return {
		count,
		busy,
		assign,
		sourceProps: (id) => ({
			draggable: enabled && !busy,
			onDragStart: (event) => {
				if (!enabled || pending.current || !event.dataTransfer) {
					event.preventDefault();
					return;
				}
				const ids = draggedMediaIds(id, selection);
				if (!ids.length) {
					event.preventDefault();
					return;
				}
				const key = `${Date.now()}-${Math.random()}`;
				session.current = { key, ids };
				event.dataTransfer.effectAllowed = 'copy';
				event.dataTransfer.setData(MEDIA_DRAG_TYPE, key);
				ghost.current?.remove();
				const preview = document.createElement('div');
				preview.className = 'fbks-media-drag-preview';
				preview.setAttribute('aria-hidden', 'true');
				preview.textContent = sprintf(
					__('%d selected files', 'folioblocks'),
					ids.length
				);
				document.body.appendChild(preview);
				ghost.current = preview;
				event.dataTransfer.setDragImage(preview, 16, 16);
				setCount(ids.length);
			},
			onDragEnd: finish,
		}),
		targetProps: (kind, id) => ({
			'data-drop-active': target === `${kind}:${id}` ? 'true' : undefined,
			onDragOver: (event) => {
				if (!accepts(event)) return;
				event.preventDefault();
				event.dataTransfer.dropEffect = 'copy';
				setTarget(`${kind}:${id}`);
			},
			onDragLeave: (event) => {
				if (
					!(event.relatedTarget instanceof Node) ||
					!event.currentTarget.contains(event.relatedTarget)
				)
					setTarget('');
			},
			onDrop: (event) => {
				if (!accepts(event)) return;
				event.preventDefault();
				event.stopPropagation();
				if (
					event.dataTransfer.getData(MEDIA_DRAG_TYPE) !== session.current.key
				) {
					finish();
					return;
				}
				const ids = [...session.current.ids];
				finish();
				void assign({ kind, termId: id, ids });
			},
		}),
	};
}
