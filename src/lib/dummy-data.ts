
import type { UserData, Post, Story } from "@/types";
import { Timestamp } from "firebase/firestore";

export const dummyUser: UserData = {
  uid: "user1",
  username: "shayari_lover",
  photoURL: "https://picsum.photos/seed/user1/100",
  bio: "Weaving words, one couplet at a time. ✨",
  postsCount: 125,
  followersCount: 12345,
  followingCount: 210,
  email: 'dummy@test.com',
  displayName: "Shayari Lover",
  createdAt: new Date(),
  coinsBalance: 0,
};

const users: UserData[] = [
  dummyUser,
  { uid: "user2", username: "poetic_soul", photoURL: "https://picsum.photos/seed/user2/100", postsCount: 50, followersCount: 5000, followingCount: 100, bio: "Just a poet.", email: 'dummy2@test.com', displayName: 'Poetic Soul', createdAt: new Date(), coinsBalance: 0 },
  { uid: "user3", username: "aesthetic_vibes", photoURL: "https://picsum.photos/seed/user3/100", postsCount: 200, followersCount: 25000, followingCount: 50, bio: "Creating beautiful things.", email: 'dummy3@test.com', displayName: 'Aesthetic Vibes', createdAt: new Date(), coinsBalance: 0 },
  { uid: "user4", username: "roaming_writer", photoURL: "https://picsum.photos/seed/user4/100", postsCount: 88, followersCount: 8000, followingCount: 300, bio: "Stories from the road.", email: 'dummy4@test.com', displayName: 'Roaming Writer', createdAt: new Date(), coinsBalance: 0 },
];

export const posts: Post[] = [
  {
    id: "post1",
    authorId: users[0].uid,
    authorUsername: users[0].username,
    authorAvatarUrl: users[0].photoURL,
    type: "text",
    textContent: "In the garden of memories, in the palace of dreams, that is where you and I will meet again.",
    likes: {},
    likesCount: 1203,
    commentsCount: 45,
    createdAt: Timestamp.fromDate(new Date()),
    style: {
      backgroundColor: '#1a2a6c',
      textColor: '#ffffff'
    }
  },
  {
    id: "post2",
    authorId: users[2].uid,
    authorUsername: users[2].username,
    authorAvatarUrl: users[2].photoURL,
    type: "image",
    imageUrl: "https://picsum.photos/seed/post2/600/600",
    aiHint: "flower aesthetic",
    textContent: "Lost in the beauty of simplicity. 🌸",
    likes: {},
    likesCount: 3456,
    commentsCount: 123,
    createdAt: Timestamp.fromDate(new Date(Date.now() - 3600000 * 5)), // 5 hours ago
  },
  {
    id: "post3",
    authorId: users[1].uid,
    authorUsername: users[1].username,
    authorAvatarUrl: users[1].photoURL,
    type: "reel",
    imageUrl: "https://picsum.photos/seed/post3/600/1067", // Thumbnail
    videoUrl: "",
    aiHint: "raindrops window",
    textContent: "The sound of rain needs no translation.",
    likes: {},
    likesCount: 567,
    commentsCount: 33,
    createdAt: Timestamp.fromDate(new Date(Date.now() - 3600000 * 12)), // 12 hours ago
  },
  {
    id: "post4",
    authorId: users[3].uid,
    authorUsername: users[3].username,
    authorAvatarUrl: users[3].photoURL,
    type: "image",
    imageUrl: "https://picsum.photos/seed/post4/600/750",
    aiHint: "mountain sunset",
    textContent: "Chasing sunsets and dreams.",
    likes: {},
    likesCount: 2109,
    commentsCount: 88,
    createdAt: Timestamp.fromDate(new Date(Date.now() - 3600000 * 24)), // 1 day ago
  },
];

export const cartoonPosts: Post[] = [
    {
        id: "big-buck-bunny",
        authorId: "blender-foundation",
        authorUsername: "Blender",
        authorAvatarUrl: "https://picsum.photos/seed/blender/100",
        type: 'long-video',
        title: "Big Buck Bunny",
        textContent: "A classic open-source animated film by the Blender Foundation.",
        videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        imageUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg",
        tags: ["animation", "cartoon", "classic"],
        likes: {},
        likesCount: 15200,
        commentsCount: 3400,
        createdAt: Timestamp.fromDate(new Date("2008-05-30")),
    }
];

export const dareList = [
  "Make a monkey face 🐒 and send a snap!",
  "Do a funny dance for 10 seconds 💃",
  "Post a story with a funny filter on right now.",
  "Sing your favourite song on video 🎤",
  "Imitate your mom or dad saying something funny 😂",
  "Act like a cat for 15 seconds 🐈",
  "Try to touch your nose with your tongue 👅",
  "Talk with a baby voice for 10 seconds 👶",
  "Show your weirdest talent 🤪",
  "Follow 5 new people today.",
  "Share a funny post with 3 friends.",
  "Send 'moti' or 'mota' to your sister/brother (just for fun!)"
];
