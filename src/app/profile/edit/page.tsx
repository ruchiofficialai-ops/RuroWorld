
'use client';

import { useState, useEffect, ChangeEvent, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useUser } from '@/hooks/use-user';
import { db, storage } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Camera } from 'lucide-react';
import { ImageCropper } from '@/components/image-cropper';

export default function EditProfilePage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [croppedImage, setCroppedImage] = useState<Blob | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!userLoading && userData) {
      setDisplayName(userData.displayName || '');
      setBio(userData.bio || '');
      setIsPrivate(userData.isPrivate || false);
      if (userData.photoURL) {
        setPreviewImage(userData.photoURL);
      }
    }
  }, [userLoading, userData]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageToCrop(URL.createObjectURL(file));
    }
  };

  const onCropComplete = useCallback((croppedAreaPixels: any) => {
    // This function will be called by ImageCropper with the cropped blob
    // For now we just set it in state
  }, []);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      let photoURL = userData?.photoURL;

      if (croppedImage) {
        const storageRef = ref(storage, `profile_pictures/${user.uid}`);
        const snapshot = await uploadBytes(storageRef, croppedImage);
        photoURL = await getDownloadURL(snapshot.ref);
      }

      await updateDoc(userRef, {
        displayName,
        bio,
        isPrivate,
        photoURL,
      });

      toast({ title: 'Profile updated successfully!' });
      router.push(`/profile/${user.uid}`);
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Failed to update profile',
        description: 'An error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (userLoading) {
    return <div className="flex items-center justify-center h-screen"><p>Loading...</p></div>;
  }
  
  if (imageToCrop) {
      return (
        <ImageCropper 
          imageSrc={imageToCrop}
          onCropComplete={(blob) => {
            setCroppedImage(blob);
            setPreviewImage(URL.createObjectURL(blob));
            setImageToCrop(null);
          }}
          onCancel={() => {
            setImageToCrop(null);
          }}
        />
      )
  }

  return (
    <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
      <Card className="glass-card border-none shadow-lg">
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
          <CardDescription>Keep your profile information up to date.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveChanges} className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <Avatar className="w-24 h-24 border-4 border-primary shadow-lg">
                  <AvatarImage src={previewImage || undefined} alt="Profile preview" />
                  <AvatarFallback>{displayName?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <Label htmlFor="profile-picture" className="absolute bottom-0 right-0 bg-secondary text-secondary-foreground rounded-full p-2 cursor-pointer hover:bg-secondary/80">
                  <Camera className="h-4 w-4" />
                  <Input id="profile-picture" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                </Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="displayName">Name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your full name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us a little about yourself"
                maxLength={150}
              />
              <p className="text-xs text-muted-foreground text-right">{bio.length} / 150</p>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                <div>
                    <Label htmlFor="is-private">Private Account</Label>
                    <p className="text-xs text-muted-foreground">
                        When your account is private, only people you approve can see your photos and videos.
                    </p>
                </div>
                <Switch
                    id="is-private"
                    checked={isPrivate}
                    onCheckedChange={setIsPrivate}
                />
            </div>

            <Button type="submit" disabled={isSaving} className="w-full">
              {isSaving ? <Loader2 className="animate-spin" /> : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
