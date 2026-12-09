/**
 * A photo made small enough to send before it leaves the device: 2000px on its longest side, as
 * JPEG. A phone's photo shrinks to well under a megabyte, inside Vercel's 4.5 MB request limit.
 * PDFs and anything that can't be drawn go as they are. Browser only.
 */
const LONGEST_SIDE = 2000;

export async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || (blob.size >= file.size && file.type !== "image/heic")) return file;
    return new File([blob], `${file.name.replace(/\.[A-Za-z0-9]+$/, "")}.jpg`, {
      type: "image/jpeg",
    });
  } catch {
    return file;
  }
}
