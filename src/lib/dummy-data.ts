
import type { User, Post, Story } from "@/types";

export const dummyUser: User = {
  id: "user1",
  username: "shayari_lover",
  avatarUrl: "https://picsum.photos/seed/user1/100",
  bio: "Weaving words, one couplet at a time. ✨",
  postsCount: 125,
  followersCount: 12345,
  followingCount: 210,
};

const users: User[] = [
  dummyUser,
  { id: "user2", username: "poetic_soul", avatarUrl: "https://picsum.photos/seed/user2/100", postsCount: 50, followersCount: 5000, followingCount: 100, bio: "Just a poet." },
  { id: "user3", username: "aesthetic_vibes", avatarUrl: "https://picsum.photos/seed/user3/100", postsCount: 200, followersCount: 25000, followingCount: 50, bio: "Creating beautiful things." },
  { id: "user4", username: "roaming_writer", avatarUrl: "https://picsum.photos/seed/user4/100", postsCount: 88, followersCount: 8000, followingCount: 300, bio: "Stories from the road." },
];

export const posts: Post[] = [
  {
    id: "post1",
    author: users[0],
    type: "text",
    textContent: "In the garden of memories, in the palace of dreams, that is where you and I will meet again.",
    likes: 1203,
    comments: 45,
    createdAt: "2h ago",
  },
  {
    id: "post2",
    author: users[2],
    type: "image",
    imageUrl: "https://picsum.photos/seed/post2/600/600",
    aiHint: "flower aesthetic",
    textContent: "Lost in the beauty of simplicity. 🌸",
    likes: 3456,
    comments: 123,
    createdAt: "5h ago",
  },
  {
    id: "post3",
    author: users[1],
    type: "video",
    imageUrl: "https://picsum.photos/seed/post3/600/1067", // Thumbnail
    videoUrl: "",
    aiHint: "raindrops window",
    textContent: "The sound of rain needs no translation.",
    likes: 567,
    comments: 33,
    createdAt: "1d ago",
  },
  {
    id: "post4",
    author: users[3],
    type: "image",
    imageUrl: "https://picsum.photos/seed/post4/600/750",
    aiHint: "mountain sunset",
    textContent: "Chasing sunsets and dreams.",
    likes: 2109,
    comments: 88,
    createdAt: "2d ago",
  },
  {
    id: "post5",
    author: users[0],
    type: "text",
    textContent: "Some hearts understand each other, even in silence.",
    likes: 890,
    comments: 50,
    createdAt: "3d ago",
  },
  {
    id: "post6",
    author: users[2],
    type: "video",
    imageUrl: "https://picsum.photos/seed/post6/600/1067", // Thumbnail
    videoUrl: "",
    aiHint: "city lights",
    textContent: "City lights and late nights.",
    likes: 1500,
    comments: 70,
    createdAt: "4d ago",
  },
];

export const stories: Story[] = [
    {
        id: 'story1',
        user: users[1],
        imageUrl: 'https://picsum.photos/seed/story1/300/500',
        createdAt: '1h ago',
    },
    {
        id: 'story2',
        user: users[2],
        imageUrl: 'https://picsum.photos/seed/story2/300/500',
        createdAt: '3h ago',
    },
    {
        id: 'story3',
        user: users[3],
        imageUrl: 'https://picsum.photos/seed/story3/300/500',
        createdAt: '8h ago',
    },
     {
        id: 'story4',
        user: users[0],
        imageUrl: 'https://picsum.photos/seed/story4/300/500',
        createdAt: '12h ago',
    },
     {
        id: 'story5',
        user: users[1],
        imageUrl: 'https://picsum.photos/seed/story5/300/500',
        createdAt: '1d ago',
    }
];
