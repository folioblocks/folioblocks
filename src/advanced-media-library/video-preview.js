import { FilePreview } from './file-preview';
import { useEffect, useRef, useState } from '@wordpress/element';
import { Button, Modal } from '@wordpress/components';
import { play } from '@wordpress/icons';
import { __ } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';

function VideoPlayer({ item, onPlaybackChange }) {
	const playerRef = useRef(null),
		playRef = useRef(null),
		activeRef = useRef(false),
		pauseTimer = useRef(null),
		interacting = useRef(false),
		restoreFocus = useRef(false);
	const [active, setActive] = useState(false),
		[nearby, setNearby] = useState(false),
		[failed, setFailed] = useState(!item.source_url);
	const title =
		decodeEntities(item.title?.raw || item.title?.rendered || '') ||
		__('Preview video', 'folioblocks');
	// Observe once. Scrolling away must not interrupt playback or repeat a seek.
	useEffect(() => {
		const player = playerRef.current;
		if (!player) return;
		if (typeof IntersectionObserver === 'undefined') {
			setNearby(true);
			return;
		}
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				observer.disconnect();
				setNearby(true);
			}
		}, { rootMargin: '200px 0px' });
		observer.observe(player);
		return () => observer.disconnect();
	}, [failed]);

	// Withhold the URL entirely until we need a frame or the user requests playback.
	useEffect(() => {
		const player = playerRef.current;
		if (nearby && !item.fbks_video_poster && player && !player.src)
			player.src = item.source_url;
	}, [nearby, item.fbks_video_poster, item.source_url]);

	const seekPreview = () => {
		const player = playerRef.current;
		if (!player || player.readyState < 1 || activeRef.current) return;
		const time =
			Number.isFinite(player.duration) && player.duration > 0
				? Math.min(1, player.duration / 10)
				: 0;
		if (Math.abs(player.currentTime - time) > 0.01) {
			player.currentTime = time;
		}
	};
	const reset = () => {
		clearTimeout(pauseTimer.current);
		const player = playerRef.current;
		restoreFocus.current = document.activeElement === player;
		activeRef.current = false;
		setActive(false);
		onPlaybackChange?.(false);
		if (player) {
			if (document.pictureInPictureElement === player)
				document.exitPictureInPicture?.().catch(() => {});
			if (
				document.fullscreenElement === player ||
				document.fullscreenElement?.contains(player)
			)
				document.exitFullscreen?.().catch(() => {});
			player.pause();
			player.controls = false;
			player.muted = true;
			seekPreview();
		}
	};
	const checkPause = () => {
		clearTimeout(pauseTimer.current);
		pauseTimer.current = setTimeout(() => {
			const player = playerRef.current;
			if (!activeRef.current || !player?.paused) return;
			// Native controls may briefly pause while the user scrubs the timeline.
			if (interacting.current || player.seeking) {
				checkPause();
				return;
			}
			reset();
		}, 150);
	};
	useEffect(() => {
		onPlaybackChange?.(false);
		const release = () => {
			interacting.current = false;
		};
		window.addEventListener('pointerup', release);
		window.addEventListener('pointercancel', release);
		return () => {
			clearTimeout(pauseTimer.current);
			window.removeEventListener('pointerup', release);
			window.removeEventListener('pointercancel', release);
		};
	}, [onPlaybackChange]);
	useEffect(() => {
		if (!active && restoreFocus.current) {
			playRef.current?.focus({ preventScroll: true });
			restoreFocus.current = false;
		}
	}, [active]);
	const start = () => {
		const player = playerRef.current;
		if (!player) return;
		clearTimeout(pauseTimer.current);
		activeRef.current = true;
		setActive(true);
		onPlaybackChange?.(true);
		// Assign synchronously so play() stays inside the click or keyboard gesture.
		if (!player.src) player.src = item.source_url;
		player.controls = true;
		player.muted = false;
		player.tabIndex = 0;
		if (player.readyState >= 1) player.currentTime = 0;
		player.focus({ preventScroll: true });
		player.play().catch((error) => {
			if (activeRef.current && error.name !== 'AbortError') {
				reset();
				setFailed(true);
			}
		});
	};
	if (failed)
		return (
			<FilePreview item={item}>
				<a
					href={`post.php?post=${item.id}&action=edit`}
					title={__('Video preview unavailable.', 'folioblocks')}
				>
					{__('Open media details', 'folioblocks')}
				</a>
			</FilePreview>
		);
	return (
		<div className={`fbks-media-video-surface${active ? ' is-playing' : ''}`}>
			<video
				ref={playerRef}
				className="fbks-media-video"
				poster={nearby ? item.fbks_video_poster || undefined : undefined}
				controls={active}
				muted={!active}
				playsInline
				preload="metadata"
				tabIndex={active ? 0 : -1}
				aria-hidden={!active}
				aria-label={title}
				onLoadedMetadata={seekPreview}
				onDurationChange={seekPreview}
				onClick={(event) => event.stopPropagation()}
				onKeyDown={(event) => {
					if (event.key !== 'Escape') event.stopPropagation();
				}}
				onKeyUp={(event) => {
					if (event.key !== 'Escape') event.stopPropagation();
				}}
				onPointerDown={(event) => {
					interacting.current = true;
					event.stopPropagation();
				}}
				onDragStart={(event) => event.stopPropagation()}
				onError={() => {
					reset();
					setFailed(true);
				}}
				onPause={() => {
					if (activeRef.current) checkPause();
				}}
				onEnded={reset}
				onPlay={(event) => {
					clearTimeout(pauseTimer.current);
					if (!activeRef.current) {
						activeRef.current = true;
						setActive(true);
						onPlaybackChange?.(true);
						event.currentTarget.controls = true;
						event.currentTarget.muted = false;
					}
					for (const player of document.querySelectorAll(
						'video.fbks-media-video, .fbks-file-preview audio'
					))
						if (player !== event.currentTarget) player.pause();
				}}
			/>
			{!active && (
				<Button
					ref={playRef}
					className="fbks-media-video-play"
					icon={play}
					label={__('Play video', 'folioblocks')}
					onClick={(event) => {
						event.stopPropagation();
						start();
					}}
				/>
			)}
		</div>
	);
}

export function VideoPreview({ item, compact, onPlaybackChange }) {
	const [expanded, setExpanded] = useState(false);
	if (!compact)
		return (
			<VideoPlayer
				key={item.source_url}
				item={item}
				onPlaybackChange={onPlaybackChange}
			/>
		);
	return (
		<>
			<Button
				icon={play}
				label={__('Preview video', 'folioblocks')}
				onClick={(event) => {
					event.stopPropagation();
					setExpanded(true);
				}}
			/>
			{expanded && (
				<Modal
					title={
						decodeEntities(item.title?.raw || item.title?.rendered || '') ||
						__('Preview video', 'folioblocks')
					}
					onRequestClose={() => setExpanded(false)}
					size="large"
				>
					<div className="fbks-media-video-modal">
						<VideoPlayer item={item} />
					</div>
				</Modal>
			)}
		</>
	);
}
