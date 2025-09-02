
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Product, UserData } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, MessageCircle, Send, MoreHorizontal, Download, Flag, ThumbsUp, ThumbsDown, UserPlus, UserCheck, Hourglass, MonitorDown, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { CommentSection } from '@/components/comment-section';
import { useUser } from '@/hooks/use-user';
import { followUser, unfollowUser, cancelFollowRequest, sendMessage } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';
import { VerifiedTick } from '@/components/verified-tick';
import { cn } from '@/lib/utils';

const ProductPageSkeleton = () => (
    <div className="container mx-auto max-w-4xl p-4 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
            <Skeleton className="w-full aspect-square rounded-lg" />
        </div>
        <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-10 w-1/4" />
            <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
             <Skeleton className="h-24 w-full" />
             <div className="flex gap-2">
                <Skeleton className="h-10 w-28" />
                <Skeleton className="h-10 w-28" />
             </div>
        </div>
    </div>
);

export default function ProductDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const { user: currentUser } = useUser();
    const productId = params.productId as string;

    const [product, setProduct] = useState<Product | null>(null);
    const [seller, setSeller] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);
    
    const [isFollowing, setIsFollowing] = useState(false);
    const [followRequestSent, setFollowRequestSent] = useState(false);

    useEffect(() => {
        if (!productId) return;

        setLoading(true);

        const productRef = doc(db, 'products', productId);
        const unsubProduct = onSnapshot(productRef, async (docSnap) => {
            if (docSnap.exists()) {
                const productData = { id: docSnap.id, ...docSnap.data() } as Product;
                setProduct(productData);

                // Fetch seller data
                const sellerRef = doc(db, 'users', productData.sellerId);
                const sellerSnap = await getDoc(sellerRef);
                if (sellerSnap.exists()) {
                    setSeller(sellerSnap.data() as UserData);
                }
            } else {
                setProduct(null);
            }
            setLoading(false);
        });

        return () => unsubProduct();
    }, [productId]);
    
     useEffect(() => {
        if (!currentUser || !seller || currentUser.uid === seller.uid) return;

        const followingRef = doc(db, `users/${currentUser.uid}/following`, seller.uid);
        const unsubFollow = onSnapshot(followingRef, (snapshot) => setIsFollowing(snapshot.exists()));

        const requestRef = doc(db, `users/${seller.uid}/followRequests`, currentUser.uid);
        const unsubRequest = onSnapshot(requestRef, (snapshot) => setFollowRequestSent(snapshot.exists()));

        return () => {
            unsubFollow();
            unsubRequest();
        };

    }, [currentUser, seller]);
    
    const handleFollowToggle = async () => {
        if (!currentUser || !seller) return;
        if (isFollowing) {
            await unfollowUser(currentUser.uid, seller.uid);
            toast({ title: `Unfollowed @${seller.username}` });
        } else if (followRequestSent) {
            await cancelFollowRequest(currentUser.uid, seller.uid);
             toast({ title: 'Follow request cancelled' });
        } else {
            await followUser(currentUser.uid, seller.uid, !!seller.isPrivate);
             toast({ title: 'Follow request sent' });
        }
    }
    
    const handleMessageSeller = async () => {
        if(!seller || !currentUser || !product) return;
        
        // Auto-send an initial message about the product
        const chatId = [currentUser.uid, seller.uid].sort().join('_');
        const initialMessage = `I'm interested in your product: ${product.title}`;

        try {
            await sendMessage({
                chatId: chatId,
                senderId: currentUser.uid,
                receiverId: seller.uid,
                text: initialMessage
            });
            router.push(`/chat/${seller.uid}`);
        } catch (error) {
            console.error("Failed to initiate chat:", error);
            toast({ title: "Could not start chat", description: "Please try again later.", variant: "destructive" });
        }
    }


    if (loading) {
        return <ProductPageSkeleton />;
    }

    if (!product || !seller) {
        return <div className="text-center p-8">Product not found.</div>;
    }
    
    const isOwnProduct = currentUser?.uid === seller.uid;

    return (
        <main className="container mx-auto max-w-6xl p-4">
            <div className="mb-4">
                <Button variant="ghost" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Market
                </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                {/* Left Side: Image */}
                <Card className="glass-card shadow-lg">
                    <CardContent className="p-0">
                        <div className="aspect-square w-full relative">
                            <Image
                                src={product.photoURL}
                                alt={product.title}
                                fill
                                className="object-cover rounded-t-2xl"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Right Side: Details */}
                <div className="space-y-6">
                    <Card className="glass-card shadow-lg">
                        <CardHeader>
                            <CardTitle className="text-3xl">{product.title}</CardTitle>
                             <p className="text-2xl font-bold text-primary">₹{product.price.toLocaleString()}</p>
                        </CardHeader>
                        <CardContent>
                             <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
                        </CardContent>
                        <CardFooter className="flex-col items-start gap-4">
                            <div className="flex items-center gap-3">
                                <Link href={`/profile/${seller.uid}`} className="flex-shrink-0">
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={seller.photoURL || undefined} alt={seller.username} />
                                        <AvatarFallback>{seller.username.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                </Link>
                                <div>
                                    <p className="text-sm text-muted-foreground">Sold by</p>
                                    <Link href={`/profile/${seller.uid}`} className="font-bold flex items-center gap-1.5 hover:underline">
                                        {seller.username} <VerifiedTick user={seller} />
                                    </Link>
                                </div>
                            </div>
                            {!isOwnProduct && (
                                <div className="flex gap-2">
                                    <Button onClick={handleMessageSeller}>
                                        <MessageCircle className="mr-2 h-4 w-4" /> Message Seller
                                    </Button>
                                    <Button variant={isFollowing ? "secondary" : "outline"} onClick={handleFollowToggle}>
                                         {isFollowing ? <UserCheck className="mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                                         {isFollowing ? 'Following' : (followRequestSent ? 'Requested' : 'Follow')}
                                    </Button>
                                </div>
                            )}
                        </CardFooter>
                    </Card>
                    
                    <Card className="h-[500px] flex flex-col mt-6 glass-card">
                         <CommentSection postId={productId} collectionType="products" />
                    </Card>
                </div>
            </div>
        </main>
    );
}
