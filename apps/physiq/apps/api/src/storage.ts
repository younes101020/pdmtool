import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { AppConfig } from "./config.js";

export function createStorage(config: AppConfig) {
  const client = new S3Client({
    endpoint: config.S3_ENDPOINT,
    region: config.S3_REGION,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.S3_ACCESS_KEY,
      secretAccessKey: config.S3_SECRET_KEY,
    },
  });

  return {
    async put(key: string, body: Buffer, contentType: string) {
      await client.send(
        new PutObjectCommand({
          Bucket: config.S3_BUCKET,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      );
    },
    async remove(key: string) {
      await client.send(new DeleteObjectCommand({ Bucket: config.S3_BUCKET, Key: key }));
    },
    async signedUrl(key: string) {
      return getSignedUrl(
        client,
        new GetObjectCommand({ Bucket: config.S3_BUCKET, Key: key }),
        { expiresIn: 300 },
      );
    },
    async read(key: string) {
      const response = await client.send(
        new GetObjectCommand({ Bucket: config.S3_BUCKET, Key: key }),
      );
      if (!response.Body) {
        throw new Error("Stored photo has no object body.");
      }
      return Buffer.from(await response.Body.transformToByteArray());
    },
  };
}

export type PhotoStorage = ReturnType<typeof createStorage>;
