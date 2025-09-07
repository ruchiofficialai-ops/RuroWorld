import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot } from 'firebase/storage';


/**
 * Uploads a file to Firebase Storage.
 * @param file The file object to upload.
 * @param path The desired path for the file in Firebase Storage.
 * @param maxSize The maximum size of the file in bytes.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string, maxSize?: number): Promise<string> {
    if (!file) {
        throw new Error('No file provided for upload.');
    }
    if (!path) {
         throw new Error('No storage path specified.');
    }
    if (maxSize && file.size > maxSize) {
        throw new Error(`File is too large. Max size is ${Math.round(maxSize / 1024 / 1024)}MB.`);
    }

    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file, { contentType: file.type });

    return new Promise((resolve, reject) => {
        uploadTask.on(
            'state_changed',
            (snapshot: UploadTaskSnapshot) => {
                // Optional: handle progress updates here
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload is ' + progress + '% done');
            },
            (error) => {
                // Handle unsuccessful uploads
                console.error("Upload failed in storage service:", error);
                 switch (error.code) {
                    case 'storage/unauthorized':
                         reject(new Error("You do not have permission to upload this file. Check your Storage Rules."));
                        break;
                    case 'storage/canceled':
                         reject(new Error("Upload was canceled."));
                        break;
                    case 'storage/unknown':
                    default:
                        reject(new Error("An unknown error occurred during upload. Please try again."));
                        break;
                }
            },
            async () => {
                // Handle successful uploads on complete
                try {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(downloadURL);
                } catch (getUrlError) {
                    console.error("Failed to get download URL:", getUrlError);
                    reject(new Error("File uploaded, but failed to get the download URL."));
                }
            }
        );
    });
}
