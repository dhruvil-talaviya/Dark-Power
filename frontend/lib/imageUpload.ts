const MAX_INPUT_BYTES = 8 * 1024 * 1024;
const MAX_TARGET_BYTES = 1.2 * 1024 * 1024;
const MAX_HARD_UPLOAD_BYTES = 1.9 * 1024 * 1024;
const MAX_DIMENSION = 1600;
const FALLBACK_DIMENSION = 1200;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be read. Please choose a JPG, PNG, or WebP photo.'));
    };
    image.src = url;
  });
}

function drawResizedCanvas(image: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not prepare this image.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('The image could not be prepared for upload.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

export async function prepareImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('This photo is larger than 8 MB. Please choose a smaller photo under 8 MB.');
  }

  const image = await loadImage(file);
  let canvas = drawResizedCanvas(image, MAX_DIMENSION);
  let blob = await canvasToBlob(canvas, 0.82);

  for (const quality of [0.72, 0.6, 0.48]) {
    if (blob.size <= MAX_TARGET_BYTES) break;
    blob = await canvasToBlob(canvas, quality);
  }

  if (blob.size > MAX_TARGET_BYTES) {
    canvas = drawResizedCanvas(image, FALLBACK_DIMENSION);
    blob = await canvasToBlob(canvas, 0.68);
    if (blob.size > MAX_TARGET_BYTES) {
      blob = await canvasToBlob(canvas, 0.52);
    }
  }

  if (blob.size > MAX_HARD_UPLOAD_BYTES) {
    throw new Error(
      'Photo remains larger than 2 MB after compression. Please upload a smaller image.'
    );
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'dark-power-image';
  return new File([blob], `${baseName}.webp`, {
    type: 'image/webp',
    lastModified: Date.now(),
  });
}
