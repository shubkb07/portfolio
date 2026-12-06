import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  CreateBucketCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import { pool } from "./store.mjs";
const Bucket = process.env.S3_BUCKET || "portfolio";
const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: "us-east-1",
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || "",
    secretAccessKey: process.env.S3_SECRET_KEY || "",
  },
});
export async function ensureBucket() {
  try {
    await s3.send(new HeadBucketCommand({ Bucket }));
  } catch (e) {
    if (e.$metadata?.httpStatusCode !== 404) throw e;
    await s3.send(new CreateBucketCommand({ Bucket }));
  }
}
export async function putFile(bytes, name, mime) {
  const id = createHash("sha256").update(bytes).digest("hex");
  await s3.send(
    new PutObjectCommand({ Bucket, Key: id, Body: bytes, ContentType: mime }),
  );
  await pool.query(
    "INSERT INTO media VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
    [id, name, mime, bytes.length],
  );
  return "/media/" + id;
}
export async function getFile(id) {
  const row = (await pool.query("SELECT * FROM media WHERE id=$1", [id]))
    .rows[0];
  if (!row) return null;
  const obj = await s3.send(new GetObjectCommand({ Bucket, Key: id }));
  return { row, body: obj.Body };
}
