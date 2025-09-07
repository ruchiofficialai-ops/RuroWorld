import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot } from 'firebase/storage';

export async function uploadFile(
  file: File,
  path: string,
  maxSize?: number, // Optional max size in bytes
  onProgress?: (progress: number) => void
): Promise<string> {
  if (!file) {
    throw new Error('No file provided for upload.');
  }
  if (!path) {
    throw new Error('No storage path specified.');
  }
  if (maxSize && file.size > maxSize) {
    throw new Error(`File size exceeds the limit of ${maxSize / 1024 / 1024} MB.`);
  }

  const fileRef = ref(storage, path);
  const uploadTask = uploadBytesResumable(fileRef, file);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot: UploadTaskSnapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        if (onProgress) {
          onProgress(progress);
        }
      },
      (error) => {
        console.error('Upload failed:', error);
        switch (error.code) {
          case 'storage/unauthorized':
            reject(new Error("Permission denied. Check your Storage Security Rules."));
            break;
          case 'storage/canceled':
            reject(new Error("Upload was canceled."));
            break;
          case 'storage/unknown':
            reject(new Error("An unknown error occurred."));
            break;
          default:
            reject(new Error("File upload failed."));
        }
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        } catch (error) {
          reject(new Error("Could not get download URL."));
        }
      }
    );
  });
}
