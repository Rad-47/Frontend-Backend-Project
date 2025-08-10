
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const hasAll = (...keys: string[]) => keys.every(k => !!process.env[k]);

function s3() {
  if (!hasAll("S3_ACCESS_KEY_ID","S3_SECRET_ACCESS_KEY","S3_BUCKET","S3_REGION","S3_ENDPOINT")) {
    console.warn("[uploads] Missing S3/R2 env; presign will fail until configured.");
  }
  return new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT, // e.g. https://<accountid>.r2.cloudflarestorage.com
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
    forcePathStyle: true, // R2/MinIO compatibility
  });
}

export async function presignPut(key: string, contentType: string, expiresSeconds = 300) {
  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
  });
  const url = await getSignedUrl(s3(), command, { expiresIn: expiresSeconds });
  const publicBase = process.env.S3_PUBLIC_BASE_URL || "";
  const publicUrl = publicBase ? `${publicBase.replace(/\/+$/,'')}/${key}` : null;
  return { url, method: "PUT", headers: { "Content-Type": contentType }, publicUrl };
}
