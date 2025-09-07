import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot, uploadBytes } from 'firebase/storage';

export async function uploadFile(
  file: File,
  path: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  if (!file) {
    throw new Error('No file provided for upload.');
  }
  if (!path) {
    throw new Error('No storage path specified.');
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
          default:
            reject(new Error("An unknown error occurred during file upload."));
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

export async function uploadFileFromBuffer(buffer: Buffer, path: string, contentType: string): Promise<string> {
  if (!buffer || !path || !contentType) {
    throw new Error('Buffer, path, and content type are required for upload.');
  }
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, buffer, { contentType });
  const downloadURL = await getDownloadURL(fileRef);
  return downloadURL;
}
