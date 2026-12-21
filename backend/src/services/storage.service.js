
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import storageClient, { storageBucket } from "../config/storage.js";

const STORAGE_URL_EXPIRATION = 60 * 60; // 1 hora

/**
 * Sube una imagen al bucket de Railway Storage.
 */
export const uploadImage = async ({
  buffer,
  objectKey,
  contentType,
}) => {
  const command = new PutObjectCommand({
    Bucket: storageBucket,
    Key: objectKey,
    Body: buffer,
    ContentType: contentType,
  });

  await storageClient.send(command);

  return objectKey;
};

/**
 * Genera una URL temporal para visualizar una imagen.
 */
export const getImageUrl = async (objectKey) => {
  const command = new GetObjectCommand({
    Bucket: storageBucket,
    Key: objectKey,
  });

  return getSignedUrl(storageClient, command, {
    expiresIn: STORAGE_URL_EXPIRATION,
  });
};

/**
 * Elimina una imagen del bucket.
 */
export const deleteImage = async (objectKey) => {
  const command = new DeleteObjectCommand({
    Bucket: storageBucket,
    Key: objectKey,
  });

  await storageClient.send(command);
};
