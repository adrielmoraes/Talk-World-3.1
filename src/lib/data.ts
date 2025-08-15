export interface User {
  id: string;
  name: string;
  avatar: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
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
}

export const users: User[] = [
  { id: '1', name: 'You', avatar: 'https://placehold.co/100x100.png?text=You' },
  { id: '2', name: 'Alice', avatar: 'https://placehold.co/100x100.png' },
  { id: '3', name: 'Bob', avatar: 'https://placehold.co/100x100.png' },
  { id: '4', name: 'Charlie', avatar: 'https://placehold.co/100x100.png' },
  { id: '5', name: 'Diana', avatar: 'https://placehold.co/100x100.png' },
];

export const chats: Chat[] = [
  {
    id: '1',
    users: ['1', '2'],
    messages: [
      { id: '1', senderId: '2', text: "Hey! How's it going?", timestamp: '2023-10-27T10:00:00Z' },
      { id: '2', senderId: '1', text: "Pretty good! Just working on the new project. You?", timestamp: '2023-10-27T10:01:00Z' },
      { id: '3', senderId: '2', text: "Same here. It's coming along nicely.", timestamp: '2023-10-27T10:02:00Z' },
    ],
  },
  {
    id: '2',
    users: ['1', '3'],
    messages: [
      { id: '1', senderId: '3', text: 'Did you see the latest designs?', timestamp: '2023-10-27T11:00:00Z' },
      { id: '2', senderId: '1', text: 'Yes, they look amazing!', timestamp: '2023-10-27T11:01:00Z' },
    ],
  },
  {
    id: '3',
    users: ['1', '4'],
    messages: [
      { id: '1', senderId: '4', text: 'Lunch today?', timestamp: '2023-10-27T12:30:00Z' },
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
  },
];
