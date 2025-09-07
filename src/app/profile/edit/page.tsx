

'use client';

import { useState, useEffect, ChangeEvent, useCallback, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { useUser } from '@/hooks/use-user';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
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
import { differenceInDays, addDays, format } from 'date-fns';
import { claimUsername } from '@/lib/firebase-actions';

export default function EditProfilePage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [pincode, setPincode] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [croppedImageFile, setCroppedImageFile] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [isUsernameAvailable, setIsUsernameAvailable] = useState<boolean | null>(null);
  const [canChangeUsername, setCanChangeUsername] = useState(false);
  const [nextUsernameChangeDate, setNextUsernameChangeDate] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && userData) {
      setDisplayName(userData.displayName || '');
      setUsername(userData.username || '');
      setBio(userData.bio || '');
      setPincode(userData.pincode || '');
      setIsPrivate(userData.isPrivate || false);
      if (userData.photoURL) {
        setPreviewImage(userData.photoURL);
      }
      
      // Check if username can be changed
      if (userData.usernameLastChangedAt) {
        const lastChanged = typeof userData.usernameLastChangedAt === 'string' ? new Date(userData.usernameLastChangedAt) : (userData.usernameLastChangedAt as any).toDate();
        const daysSinceChange = differenceInDays(new Date(), lastChanged);
        if (daysSinceChange >= 30) {
          setCanChangeUsername(true);
        } else {
          setCanChangeUsername(false);
          setNextUsernameChangeDate(format(addDays(lastChanged, 30), 'PPP'));
        }
      } else {
        // If it was never set, they can change it
        setCanChangeUsername(true);
      }
    }
  }, [userLoading, userData]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageToCrop(URL.createObjectURL(file));
    }
  };
  
  const onCropComplete = (file: File) => {
    setCroppedImageFile(file);
    setPreviewImage(URL.createObjectURL(file));
    setImageToCrop(null);
  }

  const handleUsernameChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUsername = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(newUsername);

    if (newUsername === userData?.username) {
        setIsUsernameAvailable(null);
        return;
    }

    if (newUsername.length < 3) {
      setIsUsernameAvailable(null);
      return;
    }

    setIsCheckingUsername(true);
    const usernameRef = doc(db, 'usernames', newUsername);
    const usernameSnap = await getDoc(usernameRef);
    setIsUsernameAvailable(!usernameSnap.exists());
    setIsCheckingUsername(false);
  }

  const handleSaveChanges = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !userData) return;

    setIsSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      const updates: { [key: string]: any } = {
          displayName,
          bio,
          pincode,
          isPrivate
      };

      // 1. Handle username change
      const usernameChanged = username !== userData.username;
      if (usernameChanged) {
        if (!canChangeUsername) {
            toast({ title: 'Username cannot be changed yet.', variant: 'destructive'});
            setIsSaving(false);
            return;
        }
        if (!isUsernameAvailable) {
            toast({ title: 'Username not available', description: 'Please choose another username.', variant: 'destructive'});
            setIsSaving(false);
            return;
        }
        await claimUsername(user.uid, username, userData.username);
        updates.username = username;
      }

      // 2. Handle profile picture upload
      if (croppedImageFile) {
        const imagePath = `profile_pictures/${user.uid}`;
        const photoURL = await uploadFile(croppedImageFile, imagePath);
        updates.photoURL = photoURL;
      }

      // 3. Commit all updates to Firestore
      await updateDoc(userRef, updates);

      toast({ title: 'Profile updated successfully!' });
      router.push(`/profile/${user.uid}`);
      router.refresh(); // Refresh the page to show new data
    } catch (error) {
      console.error('Error updating profile:', error);
      const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
      toast({
        title: 'Failed to update profile',
        description: errorMessage,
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
          onCropComplete={onCropComplete}
          onCancel={() => {
            setImageToCrop(null);
          }}
        />
      )
  }

  return (
    <main className="container mx-auto max-w-2xl p-4">
      <Card className="glass-card border-none shadow-lg">
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
          <CardDescription>Keep your profile information up to date.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveChanges} className="space-y-4">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input
                      id="pincode"
                      type="number"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="Your 6-digit pincode"
                    />
                </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={handleUsernameChange}
                placeholder="Your unique username"
                disabled={!canChangeUsername}
              />
               {!canChangeUsername && nextUsernameChangeDate && (
                <p className="text-xs text-muted-foreground">
                    You can change your username again after {nextUsernameChangeDate}.
                </p>
              )}
              {isCheckingUsername && <p className="text-xs text-muted-foreground">Checking availability...</p>}
              {isUsernameAvailable === true && <p className="text-xs text-green-500">@{username} is available!</p>}
              {isUsernameAvailable === false && <p className="text-xs text-destructive">@{username} is taken.</p>}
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

            <Button type="submit" disabled={isSaving || isCheckingUsername} className="w-full">
              {isSaving ? <Loader2 className="animate-spin" /> : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
