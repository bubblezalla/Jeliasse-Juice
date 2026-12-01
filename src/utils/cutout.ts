export async function removeStudioBackground(src: string): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = src;
    });

    const maxSize = 900;
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || maxSize) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || maxSize) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return src;

    ctx.drawImage(img, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // Sample the four outer corners to determine the studio background color
    const samplePatch = (sx: number, sy: number) => {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let dy = 0; dy < 6; dy++) {
        for (let dx = 0; dx < 6; dx++) {
          const px = Math.min(w - 1, Math.max(0, sx + dx));
          const py = Math.min(h - 1, Math.max(0, sy + dy));
          const idx = (py * w + px) * 4;
          r += data[idx];
          g += data[idx + 1];
          b += data[idx + 2];
          count++;
        }
      }
      return [r / count, g / count, b / count] as const;
    };

    const corners = [
      samplePatch(2, 2),
      samplePatch(w - 8, 2),
      samplePatch(2, h - 8),
      samplePatch(w - 8, h - 8),
    ];

    const bgR = (corners[0][0] + corners[1][0] + corners[2][0] + corners[3][0]) / 4;
    const bgG = (corners[0][1] + corners[1][1] + corners[2][1] + corners[3][1]) / 4;
    const bgB = (corners[0][2] + corners[1][2] + corners[2][2] + corners[3][2]) / 4;

    const total = w * h;
    const visited = new Uint8Array(total);
    const cleared = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const hardThresh = 32;
    const softThresh = 48;

    const colorDist = (pixelIdx: number) => {
      const i = pixelIdx * 4;
      const dr = data[i] - bgR;
      const dg = data[i + 1] - bgG;
      const db = data[i + 2] - bgB;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    };

    const pushIfBg = (p: number) => {
      if (visited[p]) return;
      visited[p] = 1;
      if (colorDist(p) <= softThresh) {
        cleared[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      pushIfBg(x);
      pushIfBg((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      pushIfBg(y * w);
      pushIfBg(y * w + (w - 1));
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;

      if (x > 0) pushIfBg(p - 1);
      if (x < w - 1) pushIfBg(p + 1);
      if (y > 0) pushIfBg(p - w);
      if (y < h - 1) pushIfBg(p + w);
    }

    for (let p = 0; p < total; p++) {
      if (!cleared[p]) continue;
      const d = colorDist(p);
      const i = p * 4;
      if (d <= hardThresh) {
        data[i + 3] = 0;
      } else {
        const alpha = Math.round(((d - hardThresh) / (softThresh - hardThresh)) * 255);
        data[i + 3] = Math.min(data[i + 3], Math.max(0, alpha));
      }
    }

    // Soften 1px fringe along cleared boundaries
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (cleared[p]) continue;
        if (cleared[p - 1] || cleared[p + 1] || cleared[p - w] || cleared[p + w]) {
          const d = colorDist(p);
          if (d < 64) {
            const i = p * 4;
            const factor = Math.max(0.25, (d - hardThresh) / (64 - hardThresh));
            data[i + 3] = Math.round(data[i + 3] * factor);
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    return await new Promise<string>((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(canvas.toDataURL('image/png'));
          }
        },
        'image/png'
      );
    });
  } catch {
    return src;
  }
}
