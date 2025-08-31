
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { OfflineVideo, Post } from '@/types';

const DB_NAME = 'RuroWorldDB';
const DB_VERSION = 1;
const STORE_NAME = 'offline-videos';

interface RuroDB extends DBSchema {
  [STORE_NAME]: {
    key: string;
    value: OfflineVideo;
  };
}

let dbPromise: Promise<IDBPDatabase<RuroDB>> | null = null;

const getDb = (): Promise<IDBPDatabase<RuroDB>> => {
  if (!dbPromise) {
    dbPromise = openDB<RuroDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
};

export async function saveVideoForOffline(post: Post): Promise<void> {
  if (!post.videoUrl) throw new Error("Post has no video URL");

  const db = await getDb();
  // Construct a URL that is more likely to succeed with CORS.
  // Using the storage.cloud.google.com endpoint for the media CDN.
  const fetchUrl = post.videoUrl.replace(
      'storage.googleapis.com',
      'storage.cloud.google.com'
  ) + '?authuser=2';

  const response = await fetch(fetchUrl);
  if (!response.ok) throw new Error(`Failed to fetch video: ${response.statusText}`);

  const videoBlob = await response.blob();

  const offlineVideo: OfflineVideo = {
    id: post.id,
    postData: post,
    videoBlob,
    downloadedAt: new Date(),
  };

  await db.put(STORE_NAME, offlineVideo);
}

export async function getOfflineVideos(): Promise<OfflineVideo[]> {
  const db = await getDb();
  return db.getAll(STORE_NAME);
}

export async function getOfflineVideo(id: string): Promise<OfflineVideo | undefined> {
  const db = await getDb();
  return db.get(STORE_NAME, id);
}

export async function isVideoOffline(id: string): Promise<boolean> {
  const db = await getDb();
  const video = await db.get(STORE_NAME, id);
  return !!video;
}

export async function deleteOfflineVideo(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}
