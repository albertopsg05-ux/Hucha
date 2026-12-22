// Foto de perfil: se recorta en cuadrado y se reduce antes de guardarla. Al volver a dibujarla
// desaparecen los datos ocultos de la original, como el lugar donde se hizo.
const SIZE = 256;
const QUALITY = 0.85;

export async function toProfilePhoto(file) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  canvas.getContext('2d').drawImage(
    image,
    (image.width - side) / 2, (image.height - side) / 2, side, side,
    0, 0, SIZE, SIZE,
  );
  image.close();
  return canvas.toDataURL('image/jpeg', QUALITY);
}
