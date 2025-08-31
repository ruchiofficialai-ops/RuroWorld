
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
};

const users: UserData[] = [
  dummyUser,
  { uid: "user2", username: "poetic_soul", photoURL: "https://picsum.photos/seed/user2/100", postsCount: 50, followersCount: 5000, followingCount: 100, bio: "Just a poet.", email: 'dummy2@test.com', displayName: 'Poetic Soul', createdAt: new Date() },
  { uid: "user3", username: "aesthetic_vibes", photoURL: "https://picsum.photos/seed/user3/100", postsCount: 200, followersCount: 25000, followingCount: 50, bio: "Creating beautiful things.", email: 'dummy3@test.com', displayName: 'Aesthetic Vibes', createdAt: new Date() },
  { uid: "user4", username: "roaming_writer", photoURL: "https://picsum.photos/seed/user4/100", postsCount: 88, followersCount: 8000, followingCount: 300, bio: "Stories from the road.", email: 'dummy4@test.com', displayName: 'Roaming Writer', createdAt: new Date() },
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
    },
    {
        id: "elephants-dream",
        authorId: "blender-foundation",
        authorUsername: "Blender",
        authorAvatarUrl: "https://picsum.photos/seed/blender/100",
        type: 'long-video',
        title: "Elephants Dream",
        textContent: "The first open-source movie, a surreal journey into a mechanical world.",
        videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        imageUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg",
        tags: ["animation", "surreal", "short-film"],
        likes: {},
        likesCount: 8900,
        commentsCount: 1200,
        createdAt: Timestamp.fromDate(new Date("2006-09-06")),
    },
    {
        id: "sintel",
        authorId: "blender-foundation",
        authorUsername: "Blender",
        authorAvatarUrl: "https://picsum.photos/seed/blender/100",
        type: 'long-video',
        title: "Sintel",
        textContent: "A dramatic short film about a girl and her search for a baby dragon.",
        videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
        imageUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg",
        tags: ["animation", "fantasy", "drama"],
        likes: {},
        likesCount: 22500,
        commentsCount: 5600,
        createdAt: Timestamp.fromDate(new Date("2010-09-27")),
    },
     {
        id: "tears-of-steel",
        authorId: "blender-foundation",
        authorUsername: "Blender",
        authorAvatarUrl: "https://picsum.photos/seed/blender/100",
        type: 'long-video',
        title: "Tears of Steel",
        textContent: "A live-action/CGI short film about giant robots and rocket scientists.",
        videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
        imageUrl: "https://picsum.photos/seed/tosteel/800/450",
        tags: ["sci-fi", "vfx", "live-action"],
        likes: {},
        likesCount: 18300,
        commentsCount: 4100,
        createdAt: Timestamp.fromDate(new Date("2012-09-26")),
    }
];

export const stories: Story[] = [
  { id: 'story1', user: users[2], imageUrl: 'https://picsum.photos/seed/story1/400/700', createdAt: '3h'},
  { id: 'story2', user: users[3], imageUrl: 'https://picsum.photos/seed/story2/400/700', createdAt: '5h'},
  { id: 'story3', user: users[1], imageUrl: 'https://picsum.photos/seed/story3/400/700', createdAt: '1d'},
  { id: 'story4', user: users[0], imageUrl: 'https://picsum.photos/seed/story4/400/700', createdAt: '2d'},
];
