import { useEffect, useRef, useState } from '@wordpress/element';
import { Icon, file, pause, play } from '@wordpress/icons';
import { __ } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import { fileExtension } from './formats.mjs';

export function FilePreview({ item, onPlaybackChange, children }) {
	const isAudio = item.mime_type?.startsWith('audio/');
	const player = useRef(null);
	const [playing, setPlaying] = useState(false);
	const [failed, setFailed] = useState(false);
	const [duration, setDuration] = useState(0);
	const [position, setPosition] = useState(0);
	const title = decodeEntities(item.title?.raw || item.title?.rendered || '');
	const playable = isAudio && item.source_url && !failed;

	useEffect(() => {
		const element = player.current;
		if (!element) return;
		return () => {
			element.pause();
			onPlaybackChange?.(false);
		};
	}, [onPlaybackChange]);

	function playback(active) {
		setPlaying(active);
		onPlaybackChange?.(active);
	}

	function fail() {
		playback(false);
		setFailed(true);
	}

	function toggle(event) {
		event.stopPropagation();
		const element = player.current;
		if (!element.paused) {
			element.pause();
			return;
		}
		// Avoid overlapping previews, including other cards in the same grid.
		for (const other of element.closest('.dataviews-wrapper')?.querySelectorAll('audio, video') || []) {
			if (other !== element && !other.paused) other.pause();
		}
		element.play().catch((error) => {
			if (error.name !== 'AbortError') fail();
		});
	}

	const action = playing ? __('Pause audio', 'folioblocks') : __('Play audio', 'folioblocks');
	return (
		<div className="fbks-file-preview">
			{playable ? (
				<>
					<audio
						ref={player}
						src={item.source_url}
						preload="none"
						onPlay={() => playback(true)}
						onPause={() => playback(false)}
						onEnded={() => playback(false)}
						onError={fail}
						onDurationChange={(event) => setDuration(event.currentTarget.duration)}
						onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
					/>
					<button
						type="button"
						className="fbks-audio-toggle"
						aria-label={[action, title].filter(Boolean).join(' — ')}
						onClick={toggle}
						onKeyDown={(event) => event.stopPropagation()}
					>
						<Icon icon={playing ? pause : play} size={26} />
					</button>
					{playing && Number.isFinite(duration) && duration > 0 && (
						<input
							type="range"
							min="0"
							max={duration}
							step="0.1"
							value={position}
							aria-label={__('Seek audio', 'folioblocks')}
							onChange={(event) => {
								player.current.currentTime = event.target.valueAsNumber;
								setPosition(event.target.valueAsNumber);
							}}
							onClick={(event) => event.stopPropagation()}
							onKeyDown={(event) => event.stopPropagation()}
						/>
					)}
				</>
			) : <Icon icon={file} size={44} />}
			<span className="fbks-file-extension">{fileExtension(item)}</span>
			{children}
			{failed && <span role="status">{__('Audio unavailable', 'folioblocks')}</span>}
		</div>
	);
}
