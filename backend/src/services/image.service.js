import sharp from "sharp";
import { randomUUID } from "node:crypto";

const ALLOWED_FORMATS = ["jpeg", "png", "webp"];

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const MAX_IMAGE_WIDTH = 8000;
const MAX_IMAGE_HEIGHT = 8000;
const MAX_IMAGE_PIXELS = 40_000_000;

export const processServiceImages = async (files = []) => {
  if (!Array.isArray(files)) {
    throw new Error("Los archivos recibidos no son válidos.");
  }

  if (files.length > MAX_IMAGES) {
    throw new Error("Podés subir un máximo de 6 imágenes por servicio.");
  }

  const processedImages = [];

  for (const file of files) {
    if (
      !file.buffer ||
      !Buffer.isBuffer(file.buffer) ||
      !Number.isInteger(file.size) ||
      file.size <= 0
    ) {
      throw new Error("Uno de los archivos recibidos no es válido.");
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Cada imagen puede pesar como máximo 5 MB.");
    }

    try {
      const image = sharp(file.buffer, {
        failOn: "error",
        limitInputPixels: MAX_IMAGE_PIXELS,
        animated: false,
      });

      const metadata = await image.metadata();

      // Validar el formato real del archivo.
      if (!ALLOWED_FORMATS.includes(metadata.format)) {
        throw new Error(
          "Formato no permitido. Solo se aceptan imágenes JPG, PNG y WebP.",
        );
      }

      // Validar dimensiones.
      if (
        !metadata.width ||
        !metadata.height ||
        metadata.width > MAX_IMAGE_WIDTH ||
        metadata.height > MAX_IMAGE_HEIGHT ||
        metadata.width * metadata.height > MAX_IMAGE_PIXELS
      ) {
        throw new Error("La imagen supera las dimensiones máximas permitidas.");
      }

      // Rechazar imágenes con varias páginas o fotogramas.
      if (metadata.pages && metadata.pages > 1) {
        throw new Error(
          "No se permiten imágenes animadas. Utilizá una imagen estática.",
        );
      }

      // Optimizar y convertir a WebP.
      const buffer = await image
        .rotate()
        .webp({
          quality: 80,
          effort: 4,
        })
        .toBuffer();

      processedImages.push({
        buffer,
        objectKey: `services/${randomUUID()}.webp`,
        contentType: "image/webp",
        size: buffer.length,
      });
    } catch (error) {
      if (
        error.message.includes("Formato no permitido") ||
        error.message.includes("dimensiones máximas") ||
        error.message.includes("imágenes animadas")
      ) {
        throw error;
      }

      throw new Error(
        "Una de las imágenes está dañada o no tiene un formato válido.",
      );
    }
  }

  return processedImages;
};
