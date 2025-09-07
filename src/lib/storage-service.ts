import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot } from 'firebase/storage';


/**
 * Uploads a file to Firebase Storage.
 * This function is designed to work in both client and server environments.
 * @param file The file object to upload.
 * @param path The desired path for the file in Firebase Storage.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string): Promise<string> {
    if (!file) {
        throw new Error('No file provided for upload.');
    }
    if (!path) {
         throw new Error('No storage path specified.');
    }

    const storageRef = ref(storage, path);
    
    // We get the ArrayBuffer of the file to make it work seamlessly on the server.
    const arrayBuffer = await file.arrayBuffer();

    const uploadTask = uploadBytesResumable(storageRef, arrayBuffer, { contentType: file.type });

    return new Promise((resolve, reject) => {
        uploadTask.on(
            'state_changed',
            (snapshot: UploadTaskSnapshot) => {
                // Optional: handle progress updates here if needed on the client
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload is ' + progress + '% done');
            },
            (error) => {
                console.error("Upload failed in storage service:", error);
                 switch (error.code) {
                    case 'storage/unauthorized':
                         reject(new Error("Permission denied. Check your Storage Security Rules."));
                        break;
                    case 'storage/canceled':
                         reject(new Error("Upload was canceled."));
                        break;
                    default:
                        reject(new Error("An unknown error occurred during upload."));
                        break;
                }
            },
            async () => {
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
