import mongoose from "mongoose";
import { connectDb } from "@/lib/db";

const BUCKET_NAME = "rti_files";

async function getBucket() {
  await connectDb();
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: BUCKET_NAME,
  });
}

export async function uploadToGridFS({ buffer, filename, contentType, metadata = {} }) {
  const bucket = await getBucket();
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(filename, {
      contentType,
      metadata,
    });
    stream.on("error", reject);
    stream.on("finish", () => resolve(stream.id));
    stream.end(buffer);
  });
}

export async function downloadFromGridFS(fileId) {
  if (!mongoose.isValidObjectId(fileId)) return null;
  const bucket = await getBucket();
  const objectId = new mongoose.Types.ObjectId(fileId);
  const files = await bucket.find({ _id: objectId }).limit(1).toArray();
  if (!files.length) return null;
  return {
    file: files[0],
    stream: bucket.openDownloadStream(objectId),
  };
}

export async function deleteFromGridFS(fileId) {
  if (!mongoose.isValidObjectId(fileId)) return;
  const bucket = await getBucket();
  await bucket.delete(new mongoose.Types.ObjectId(fileId));
}
