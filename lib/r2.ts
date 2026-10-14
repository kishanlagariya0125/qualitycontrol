import 'server-only';

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const endpoint = process.env.R2_ENDPOINT || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined);

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !endpoint) {
    throw new Error('Cloudflare R2 storage is not configured');
  }

  return { accessKeyId, secretAccessKey, bucket, endpoint };
}

function getR2Client() {
  const config = getR2Config();
  return {
    config,
    client: new S3Client({
      region: 'auto',
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    }),
  };
}

export async function putR2Object(key: string, body: Buffer, contentType: string) {
  const { client, config } = getR2Client();
  await client.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    CacheControl: 'private, no-store',
  }));
}

export async function deleteR2Objects(keys: string[]) {
  if (keys.length === 0) return;

  const { client, config } = getR2Client();
  await client.send(new DeleteObjectsCommand({
    Bucket: config.bucket,
    Delete: {
      Objects: keys.map((Key) => ({ Key })),
      Quiet: true,
    },
  }));
}

export async function getR2Object(key: string) {
  const { client, config } = getR2Client();
  const response = await client.send(new GetObjectCommand({
    Bucket: config.bucket,
    Key: key,
  }));

  if (!response.Body) throw new Error('R2 object has no body');
  const bytes = await response.Body.transformToByteArray();
  return {
    body: Buffer.from(bytes),
    contentType: response.ContentType || 'application/octet-stream',
  };
}
