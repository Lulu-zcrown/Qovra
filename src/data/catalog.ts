// Reference content shown in the app. Replace with live data from Supabase when
// real providers, pharmacies and articles are available.
import type { MoodKey } from '@/lib/types';

export const avatars = [
  require('@/assets/images/design/avatar-1.png'),
  require('@/assets/images/design/avatar-2.png'),
  require('@/assets/images/design/avatar-3.png'),
  require('@/assets/images/design/avatar-4.png'),
  require('@/assets/images/design/avatar-5.png'),
  require('@/assets/images/design/avatar-6.png'),
];

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  years: number;
  rating: number;
  reviews: number;
  phone: string;
  location: string;
  email: string;
  photo: number;
  online: boolean;
};

export const doctors: Doctor[] = [
  {
    id: 'dr-michelle',
    name: 'Dr Michelle',
    specialty: 'General Practitioner',
    years: 5,
    rating: 5.0,
    reviews: 115,
    phone: '0901 111 2230',
    location: 'Lagos, Nigeria',
    email: 'michelle@qovra.care',
    photo: require('@/assets/images/design/doctor-1.png'),
    online: true,
  },
  {
    id: 'dr-tyrone',
    name: 'Dr Tyrone',
    specialty: 'General Practitioner',
    years: 7,
    rating: 5.0,
    reviews: 215,
    phone: '0901 111 2234',
    location: 'Lagos, Nigeria',
    email: 'care@example.com',
    photo: require('@/assets/images/design/doctor-2.png'),
    online: true,
  },
  {
    id: 'dr-max',
    name: 'Dr Max',
    specialty: 'HIV Specialist',
    years: 9,
    rating: 4.9,
    reviews: 188,
    phone: '0901 111 2240',
    location: 'Lagos, Nigeria',
    email: 'max@qovra.care',
    photo: require('@/assets/images/design/doctor-2.png'),
    online: true,
  },
  {
    id: 'dr-amaka',
    name: 'Dr Amaka',
    specialty: 'Mental Health Counsellor',
    years: 6,
    rating: 4.8,
    reviews: 96,
    phone: '0901 111 2250',
    location: 'Abuja, Nigeria',
    email: 'amaka@qovra.care',
    photo: require('@/assets/images/design/doctor-1.png'),
    online: false,
  },
];

export type Pharmacy = { id: string; name: string; address: string; slot: string; dayOffset: number; time: string };

export const pharmacies: Pharmacy[] = [
  { id: 'lekki', name: 'Qovra Pharmacy · Lekki', address: '12 Admiralty Way, Lekki, Lagos', slot: 'Today, 2:00 pm', dayOffset: 0, time: '14:00' },
  { id: 'ikeja', name: 'Qovra Pharmacy · Ikeja', address: '8 Allen Avenue, Ikeja, Lagos', slot: 'Today, 4:00 pm', dayOffset: 0, time: '16:00' },
  { id: 'yaba', name: 'Qovra Pharmacy · Yaba', address: '22 Herbert Macaulay Way, Yaba', slot: 'Tomorrow, 2:30 pm', dayOffset: 1, time: '14:30' },
];

export const pharmacyContact = '090111112234';

export const deliveryAgent = {
  name: 'Andrew Cole',
  phone: '090111112234',
  rating: 4.8,
  car: 'Toyota Corolla (Red)',
  plate: 'RTU565GH',
};

export const supportGroups = [
  { id: 'group-1', name: 'Support Group 1', members: ['ID011', 'Lilian', 'ID012'] },
  { id: 'group-2', name: 'Newly diagnosed circle', members: ['ID021', 'Tobi', 'ID034'] },
];

export const moods: { key: MoodKey; emoji: string; label: string }[] = [
  // Order, labels and emoji from the "Mood Tracker" frame.
  { key: 'good', emoji: '🙂', label: 'Happy' },
  { key: 'great', emoji: '😊', label: 'Excited' },
  { key: 'okay', emoji: '😐', label: 'Neutral' },
  { key: 'low', emoji: '☹️', label: 'Sad' },
  { key: 'bad', emoji: '😡', label: 'Angry' },
];

export type Resource = { slug: string; title: string; body: string };

export const resources: Record<string, Resource> = {
  'work-stress': {
    slug: 'work-stress',
    title: '5 ways to reset at work',
    body: '1. Pause between tasks. Take a few slow, comfortable breaths.\n\n2. Choose one small next step rather than tackling everything at once.\n\n3. Stretch or take a short walk when you can.\n\n4. Make space for food, water, and rest.\n\n5. Reach out to someone you trust when you need support.',
  },
  'calm-routine': {
    slug: 'calm-routine',
    title: 'A calmer everyday routine',
    body: 'Make time for a short break, limit avoidable interruptions, and set realistic priorities. Notice what helps you feel grounded.\n\nSmall, repeatable habits are often easier to maintain than a complete routine change.',
  },
  'breathing-guide': {
    slug: 'breathing-guide',
    title: 'A gentle breathing break',
    body: 'Sit comfortably and let your shoulders soften. Breathe in gently for 4 seconds, pause comfortably for 2 seconds, then breathe out for 6 seconds.\n\nReturn to your normal breathing if you feel uncomfortable or dizzy. There is no need to force or hold your breath.',
  },
  grounding: {
    slug: 'grounding',
    title: 'Come back to the present',
    body: 'Notice five things you can see, four things you can feel, three things you can hear, two things you can smell, and one thing you can taste.\n\nTake your time. Skip any step that does not feel right for you.',
  },
  anxiety: {
    slug: 'anxiety',
    title: 'When anxiety feels overwhelming',
    body: 'Bring your attention to your surroundings. Name what you can see and feel, and allow your breathing to settle naturally.\n\nYou do not have to manage everything alone. Consider reaching out to someone you trust or a qualified care professional.',
  },
  sleep: {
    slug: 'sleep',
    title: 'Make space for rest',
    body: 'Try a consistent wind-down routine and a comfortable sleep environment. Reduce stimulating activities before bed when possible.\n\nIf sleep difficulties persist or affect daily life, ask a qualified care professional for support.',
  },
  comedy: {
    slug: 'comedy',
    title: 'A moment of lightness',
    body: 'Take a break with something that makes you smile, or share a lighthearted moment with a friend.\n\nLaughter can ease tension and help you reset, even for a few minutes.',
  },
  'self-esteem': {
    slug: 'self-esteem',
    title: 'A kinder conversation with yourself',
    body: 'Name one thing you handled today, however small. Notice self-critical thoughts without treating them as facts.\n\nTry speaking to yourself as you would to a friend.',
  },
};

export const resourceCategories = [
  { slug: 'stress', title: 'Relieving Stress', text: 'Tips, videos and exercises for stress relief.', cta: 'Learn More', icon: 'leaf-outline', tint: '#E6F2F3' },
  { slug: 'anxiety', title: 'Fixing Anxiety', text: 'Breathing techniques and relaxation guides.', cta: 'Learn More', icon: 'water-outline', tint: '#EDE4FC' },
  { slug: 'sleep', title: 'Sleep Better', text: 'Bedtime routines and sleep sounds.', cta: 'Learn More', icon: 'moon-outline', tint: '#E0F2FE' },
  { slug: 'comedy', title: 'Comedy/Skits', text: 'Funny videos to lift your mood.', cta: 'Check it out', icon: 'happy-outline', tint: '#FEF3C7' },
  { slug: 'self-esteem', title: 'Self-Esteem', text: 'Boost your confidence with these tips and activities.', cta: 'Learn More', icon: 'heart-outline', tint: '#FCE4E4' },
] as const;
