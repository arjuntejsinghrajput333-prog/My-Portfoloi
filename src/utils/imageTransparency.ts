/**
 * Border-seeded background removal utility for making uploaded portrait/site
 * photos cleanly transparent without affecting interior details (e.g., white shirts).
 */

function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

async function loadImageSource(source: File | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl: string | null = null;

    if (typeof source !== 'string') {
      objectUrl = URL.createObjectURL(source);
    } else if (!source.startsWith('data:') && !source.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load image for transparent background processing.'));
    };

    img.src = objectUrl ?? (typeof source === 'string' ? source : '');
  });
}

export async function removeBackgroundToTransparentPng(
  source: File | string,
  options?: { tolerance?: number; feather?: number; fileName?: string }
): Promise<File> {
  const tolerance = options?.tolerance ?? 42;
  const feather = options?.feather ?? 18;
  const img = await loadImageSource(source);

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) {
    throw new Error('Image dimensions are invalid.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;

  // Collect representative background colors sampled along the 4 image borders
  const borderSamples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(w / 32));
  const stepY = Math.max(1, Math.floor(h / 32));

  const trySample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 20) return;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const alreadySimilar = borderSamples.some(
      ([sr, sg, sb]) => colorDistance(r, g, b, sr, sg, sb) < 18
    );
    if (!alreadySimilar && borderSamples.length < 18) {
      borderSamples.push([r, g, b]);
    }
  };

  for (let x = 0; x < w; x += stepX) {
    trySample(x, 0);
    trySample(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    trySample(0, y);
    trySample(w - 1, y);
  }

  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgPixel = (pixelIdx: number, maxDist: number): boolean => {
    const i = pixelIdx * 4;
    const a = data[i + 3];
    if (a <= 24) return true;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    for (let s = 0; s < borderSamples.length; s++) {
      const [sr, sg, sb] = borderSamples[s];
      if (colorDistance(r, g, b, sr, sg, sb) <= maxDist) return true;
    }
    return false;
  };

  const enqueueSeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBgPixel(idx, tolerance)) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed flood fill strictly along outer perimeter so enclosed clothes/t-shirts stay opaque
  for (let x = 0; x < w; x++) {
    enqueueSeed(x, 0);
    enqueueSeed(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueueSeed(0, y);
    enqueueSeed(w - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;

    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < w - 1 ? curr + 1 : -1,
      cy > 0 ? curr - w : -1,
      cy < h - 1 ? curr + w : -1,
    ];

    for (let n = 0; n < 4; n++) {
      const nb = neighbors[n];
      if (nb < 0 || visited[nb]) continue;
      visited[nb] = 1;
      if (isBgPixel(nb, tolerance)) {
        bgMask[nb] = 1;
        queue[tail++] = nb;
      }
    }
  }

  // Zero out connected background + faint alpha halo speckles
  for (let p = 0; p < total; p++) {
    const i = p * 4;
    if (bgMask[p] || data[i + 3] <= 22) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    }
  }

  // Soft edge feathering for pixels directly touching cleared background
  if (feather > 0) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (bgMask[p]) continue;
        const touchesBg =
          bgMask[p - 1] || bgMask[p + 1] || bgMask[p - w] || bgMask[p + w];
        if (!touchesBg) continue;

        const i = p * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        let minSampleDist = 999;
        for (let s = 0; s < borderSamples.length; s++) {
          const [sr, sg, sb] = borderSamples[s];
          const d = colorDistance(r, g, b, sr, sg, sb);
          if (d < minSampleDist) minSampleDist = d;
        }
        if (minSampleDist < tolerance + feather) {
          const factor = Math.max(
            0,
            Math.min(1, (minSampleDist - tolerance * 0.85) / (feather + tolerance * 0.15))
          );
          data[i + 3] = Math.round(data[i + 3] * factor);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Could not encode transparent PNG.'));
    }, 'image/png');
  });

  const baseName = (
    options?.fileName ||
    (typeof source === 'string' ? 'portrait-transparent' : source.name.replace(/\.[^.]+$/, ''))
  ).replace(/[^a-zA-Z0-9_-]+/g, '-');

  return new File([blob], `${baseName}-transparent.png`, { type: 'image/png' });
}
