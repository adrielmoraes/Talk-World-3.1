
export interface User {
  id: string;
  name: string;
  avatar: string;
  language: string; // e.g., 'en', 'es', 'pt-br'
  languageFullName: string; // e.g., 'English', 'Spanish', 'Portuguese'
  gender: 'male' | 'female' | 'unspecified';
  age?: number;
  rating?: number;
  reviews?: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  status?: 'sent' | 'delivered' | 'read';
  translations?: Record<string, string>;
  replyTo?: {
    messageId: string;
    text: string;
    user: string;
  };
  audioUrl?: string;
  originalAudioUrl?: string; // To store the sender's original audio
  isVoiceMessage?: boolean;
}

export interface Chat {
  id: string;
  users: string[];
  messages: Message[];
}

export interface MarketplaceAd {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  image: string;
  sellerId: string;
  isSponsored?: boolean;
}

export interface StatusUpdate {
  id: string;
  userId: string;
  mediaUrl: string;
  timestamp: Date;
  type: 'photo' | 'video' | 'text';
  isSponsored?: boolean;
  caption?: string;
}


export const users: User[] = [
  { id: '1', name: 'You', avatar: 'https://placehold.co/100x100.png?text=You', language: 'en', languageFullName: 'English', gender: 'male', age: 30, rating: 4.8, reviews: 120 },
  { id: '2', name: 'Alice', avatar: 'https://placehold.co/100x100.png', language: 'es', languageFullName: 'Spanish', gender: 'female', age: 28, rating: 4.5, reviews: 88 },
  { id: '3', name: 'Bob', avatar: 'https://placehold.co/100x100.png', language: 'fr', languageFullName: 'French', gender: 'male', age: 35, rating: 4.9, reviews: 213 },
  { id: '4', name: 'Charlie', avatar: 'https://placehold.co/100x100.png', language: 'de', languageFullName: 'German', gender: 'unspecified', age: 42, rating: 4.2, reviews: 45 },
  { id: '5', name: 'Diana', avatar: 'https://placehold.co/100x100.png', language: 'pt', languageFullName: 'Portuguese', gender: 'female', age: 25, rating: 5.0, reviews: 156 },
  { id: '6', name: 'Test User 1', avatar: 'https://placehold.co/100x100.png', language: 'en', languageFullName: 'English', gender: 'male', age: 22, rating: 4.0, reviews: 10 },
  { id: '7', name: 'Test User 2', avatar: 'https://placehold.co/100x100.png', language: 'es', languageFullName: 'Spanish', gender: 'female', age: 29, rating: 3.5, reviews: 5 },
];

export const chats: Chat[] = [
  {
    id: '1',
    users: ['1', '2'],
    messages: [
      { id: '1', senderId: '2', text: "Hey! How's it going?", timestamp: new Date(new Date().setDate(new Date().getDate() -1)), status: 'read' },
      { id: '2', senderId: '1', text: "Pretty good! Just working on the new project. You?", timestamp: new Date(), status: 'read' },
      { id: '3', senderId: '2', text: "Same here. It's coming along nicely.", timestamp: new Date(), status: 'read' },
    ],
  },
  {
    id: '2',
    users: ['1', '3'],
    messages: [
      { id: '1', senderId: '3', text: 'Did you see the latest designs?', timestamp: new Date(), status: 'read' },
      { id: '2', senderId: '1', text: 'Yes, they look amazing!', timestamp: new Date(), status: 'read' },
    ],
  },
  {
    id: '3',
    users: ['1', '4'],
    messages: [
      { id: '1', senderId: '4', text: 'Lunch today?', timestamp: new Date(), status: 'read' },
    ],
  },
   {
    id: '4',
    users: ['1', '6'],
    messages: [
      { id: 'msg1_chat4', senderId: '6', text: 'This is a test message from Test User 1.', timestamp: new Date(), status: 'read' },
    ],
  },
  {
    id: '5',
    users: ['1', '7'],
    messages: [
      { id: 'msg1_chat5', senderId: '7', text: 'Another test message from Test User 2.', timestamp: new Date(), status: 'read' },
    ],
  },
];

export const marketplaceAds: MarketplaceAd[] = [
  {
    id: '1',
    title: 'Vintage Leather Jacket',
    description: 'A classic brown leather jacket, in great condition. Size M.',
    price: 120.00,
    category: 'Fashion',
    image: 'https://placehold.co/400x300.png',
    sellerId: '2',
    isSponsored: true,
  },
  {
    id: '2',
    title: 'Wireless Headphones',
    description: 'Noise-cancelling over-ear headphones. Barely used.',
    price: 85.50,
    category: 'Electronics',
    image: 'https://placehold.co/400x300.png',
    sellerId: '3',
  },
  {
    id: '3',
    title: 'Modern Coffee Table',
    description: 'Solid oak coffee table with a minimalist design.',
    price: 250.00,
    category: 'Home Goods',
    image: 'https://placehold.co/400x300.png',
    sellerId: '4',
  },
  {
    id: '4',
    title: 'City Bicycle',
    description: 'A reliable city bike with 7 speeds. Perfect for commuting.',
    price: 180.00,
    category: 'Other',
    image: 'https://placehold.co/400x300.png',
    sellerId: '5',
    isSponsored: true,
  },
  {
    id: 'ad_user1_1',
    title: 'Old Camera',
    description: 'An old camera for sale.',
    price: 50.00,
    category: 'Electronics',
    image: 'https://placehold.co/400x300.png',
    sellerId: '1'
  }
];

export const statuses: StatusUpdate[] = [
  {
    id: '1',
    userId: '2',
    mediaUrl: 'https://placehold.co/600x800.png',
    timestamp: new Date(new Date().setHours(new Date().getHours() - 1)),
    type: 'photo',
  },
  {
    id: '2',
    userId: '3',
    mediaUrl: 'https://placehold.co/600x800.png',
    timestamp: new Date(new Date().setHours(new Date().getHours() - 3)),
    type: 'photo',
  },
  {
    id: 'sponsored-1',
    userId: '4', // This user could be a brand or just another user
    mediaUrl: 'https://placehold.co/600x800.png',
    timestamp: new Date(new Date().setHours(new Date().getHours() - 5)),
    type: 'photo',
    isSponsored: true,
    caption: 'Check out our new summer collection!',
  },
    {
    id: 'sponsored-2',
    userId: '5', // This user could be a brand or just another user
    mediaUrl: 'https://placehold.co/600x800.png',
    timestamp: new Date(new Date().setHours(new Date().getHours() - 8)),
    type: 'photo',
    isSponsored: true,
    caption: 'Special discount this weekend only.',
  },
  {
    id: 'status_user6_1',
    userId: '6',
    mediaUrl: 'https://placehold.co/600x800.png',
    timestamp: new Date(new Date().setHours(new Date().getHours() - 2)),
    caption: 'Test status from Test User 1',
    type: 'photo',
  },
  {
    id: 'status_user7_1',
    userId: '7',
    mediaUrl: 'https://placehold.co/600x800.png',
    timestamp: new Date(new Date().setHours(new Date().getHours() - 4)),
    caption: 'Test status from Test User 2',
    type: 'photo',
  },
];
