// Resizes and compresses a chosen picture in the browser before it is uploaded.
export async function shrinkImage(file, maxWidth) {
  const bitmap = await createImageBitmap(file);
  let width = Math.min(maxWidth, bitmap.width);
  const canvas = document.createElement('canvas');
  const encode = (quality) => new Promise((done) => canvas.toBlob(done, 'image/webp', quality));
  let blob;
  // Lower the quality first, then the size, until the file is small enough.
  for (let attempt = 0; attempt < 6; attempt += 1) {
    canvas.width = width;
    canvas.height = Math.round((bitmap.height * width) / bitmap.width);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await encode(attempt < 3 ? 0.82 - attempt * 0.1 : 0.62);
    if (blob && blob.size <= (maxWidth <= 400 ? 50000 : 100000)) break;
    if (attempt >= 2) width = Math.round(width * 0.85);
  }
  bitmap.close();
  if (!blob) throw new Error('This picture could not be read.');
  // Some browsers cannot make WebP and return PNG, so name the file by what it really is.
  const ext = blob.type === 'image/webp' ? 'webp' : 'png';
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${ext}`, { type: blob.type });
}
