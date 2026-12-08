/** Resolve opaque CSS colors to stable sRGB hex values accepted by folder storage. */
export function solidFolderColor(value) {
	if (typeof value !== 'string' || /\bcurrentcolor\b|\bvar\s*\(/i.test(value))
		return null;
	const hex = value.match(/^#([a-f\d]{3}|[a-f\d]{6})$/i);
	if (hex)
		return `#${(hex[1].length === 3 ? [...hex[1]].map((digit) => digit + digit).join('') : hex[1]).toLowerCase()}`;
	const canvas = document.createElement('canvas');
	canvas.width = 1;
	canvas.height = 1;
	const context = canvas.getContext('2d');
	if (!context) return null;
	// Invalid fillStyle assignments keep the old value; two sentinels detect them.
	context.fillStyle = '#010203';
	context.fillStyle = value;
	const first = context.fillStyle;
	context.fillStyle = '#040506';
	context.fillStyle = value;
	if (context.fillStyle !== first) return null;
	context.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
	if (a !== 255) return null;
	return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export function folderPalette(palette, fallback, resolve = solidFolderColor) {
	const colors = [],
		seen = new Set();
	for (const entry of Array.isArray(palette) ? palette : []) {
		const color = resolve(entry?.color);
		if (!color || seen.has(color)) continue;
		seen.add(color);
		colors.push({
			color,
			name: entry.name || color,
			slug: entry.slug || `folder-${colors.length}`,
		});
	}
	return colors.length ? colors : fallback;
}
