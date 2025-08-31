
'use server';

import { storage } from './firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * Uploads a file to the configured storage service.
 * Currently uses Firebase Storage. To switch providers, change the implementation of this function.
 * @param file The file or blob to upload.
 * @param path The desired path in the storage bucket (e.g., 'profile_pictures/user123.jpg').
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File | Blob, path: string): Promise<string> {
  // 1. Get a reference to the storage location
  const storageRef = ref(storage, path);

  // 2. Upload the file
  const uploadResult = await uploadBytes(storageRef, file);

  // 3. Get the public download URL
  const downloadURL = await getDownloadURL(uploadResult.ref);

  return downloadURL;
}
