// Seed/demo data — lifted directly from SoulMate.dc.html's PEOPLE/LIKES/
// THREADS/NEW_MATCHES arrays so local dev/testing shows the same sample
// people and conversations as the design. Also exported as SQL INSERTs in
// supabase/seed.sql for a real backend.
import { ConversationThread, Message, NewMatch, UserProfile } from '@/types';
import { GOALS } from '@/data/referenceData';

export interface DemoPerson {
  id: string;
  name: string;
  age: number;
  city: string;
  km: number;
  height: string;
  heightCm: number;
  belief: string;
  match: number;
  verified: boolean;
  values: string[];
  work: string;
  school: string;
  edu: string;
  bio: string;
  prompts: { q: string; a: string }[];
  facts: [string, string][];
  interests: string[];
  photoUrl: string;
}

const PHOTO = (seed: string) => `https://picsum.photos/seed/${seed}/800/1000`;

export const DEMO_PEOPLE: DemoPerson[] = [
  {
    id: 'anaya', name: 'Anaya', age: 28, city: 'Bengaluru', km: 4, height: "5'6\"", heightCm: 168,
    belief: 'Atheist', match: 94, verified: true,
    values: ['Humanist', 'Science', 'Long-term'], work: 'Data scientist at Nudge', school: 'IIT Madras', edu: "Master's Degree",
    bio: "Left religion at 19, kept the community instinct. I run a Sunday hiking group that is basically church for people who like switchbacks more than sermons.",
    prompts: [
      { q: 'The one belief I will argue about', a: 'That "spiritual but not religious" is a personality, not a position.' },
      { q: 'A perfect Sunday', a: 'Coffee, a long walk, and a documentary nobody else wants to watch.' },
    ],
    facts: [['Height', "5'6\""], ['Education', "Master's Degree"], ['Politics', 'Left wing'], ['Marital', 'Never married'], ['Kids', 'Open to kids'], ['Exercise', 'Active'], ['Drink', 'Sometimes'], ['Smoke', 'No'], ['Languages', 'English, Kannada, Hindi'], ['Relationship', 'Monogamy']],
    interests: ['Hiking', 'Reading', 'Astronomy', 'Cooking', 'Live music'],
    photoUrl: PHOTO('anaya'),
  },
  {
    id: 'rohan', name: 'Rohan', age: 31, city: 'Pune', km: 12, height: "5'11\"", heightCm: 180,
    belief: 'Agnostic', match: 88, verified: true,
    values: ['Skeptic', 'Books', 'Life partner'], work: 'Structural engineer', school: 'COEP', edu: "Bachelor's Degree",
    bio: "Engineer, slow cook, faster cyclist. I like being wrong in conversation because it means I learned something.",
    prompts: [
      { q: 'I get unreasonably excited about', a: 'Bridges. I will point at every single one.' },
      { q: 'What I am looking for', a: 'Someone to be unbothered with on a Tuesday.' },
    ],
    facts: [['Height', "5'11\""], ['Education', "Bachelor's Degree"], ['Politics', 'Moderate'], ['Marital', 'Divorced'], ['Kids', 'Not sure'], ['Exercise', 'Sometimes'], ['Drink', 'Rarely'], ['Smoke', 'Trying to quit'], ['Languages', 'English, Marathi'], ['Relationship', 'Monogamy']],
    interests: ['Cycling', 'Cooking', 'Chess', 'Podcasts', 'Travel'],
    photoUrl: PHOTO('rohan'),
  },
  {
    id: 'meera', name: 'Meera', age: 26, city: 'Bengaluru', km: 7, height: "5'4\"", heightCm: 163,
    belief: 'Non-religious', match: 82, verified: false,
    values: ['Secular', 'Art', 'Open'], work: 'Illustrator, freelance', school: 'Srishti', edu: "Bachelor's Degree",
    bio: "I draw for a living and argue for fun. Raised in a very religious house, so I take the freedom seriously and the jokes lightly.",
    prompts: [
      { q: 'My most controversial take', a: 'Astrology apps are just horoscopes with a subscription.' },
      { q: 'Together we could', a: 'Do the pub quiz and lose with dignity.' },
    ],
    facts: [['Height', "5'4\""], ['Education', "Bachelor's Degree"], ['Politics', 'Socialist'], ['Marital', 'Never married'], ['Kids', "Don't want kids"], ['Exercise', 'Rarely'], ['Drink', 'Yes'], ['Smoke', 'Sometimes'], ['Languages', 'English, Tamil'], ['Relationship', 'Open relationship']],
    interests: ['Art', 'Music', 'Film', 'Travel', 'Gym'],
    photoUrl: PHOTO('meera'),
  },
  {
    id: 'kabir', name: 'Kabir', age: 34, city: 'Hyderabad', km: 19, height: "6'0\"", heightCm: 183,
    belief: 'Atheist', match: 77, verified: true,
    values: ['Rationalist', 'Parent', 'Marriage'], work: 'Product lead at Cerebra', school: 'BITS Pilani', edu: 'Doctorate / PhD',
    bio: "Single dad to a seven-year-old who asks better questions than most adults. Looking for something steady and honest.",
    prompts: [
      { q: 'Non-negotiable', a: 'Kindness to service staff.' },
      { q: 'A fact I bring up too often', a: 'Octopuses have nine brains.' },
    ],
    facts: [['Height', "6'0\""], ['Education', 'Doctorate / PhD'], ['Politics', 'Apolitical'], ['Marital', 'Widowed'], ['Kids', 'Have kids'], ['Exercise', 'Active'], ['Drink', 'No'], ['Smoke', 'No'], ['Languages', 'English, Telugu, Hindi'], ['Relationship', 'Monogamy']],
    interests: ['Running', 'Science', 'Cooking', 'Board games', 'Photography'],
    photoUrl: PHOTO('kabir'),
  },
];

/** DemoPerson.values -> RelationshipGoal, so the Filters sheet's "Looking for" chips have something real to match against in demo mode. */
const GOAL_ALIASES: Record<string, string> = { 'Long-term': 'Long-term relationship' };
const valuesToGoals = (values: string[]): UserProfile['relationshipGoals'] =>
  values.map((v) => GOAL_ALIASES[v] || v).filter((v): v is UserProfile['relationshipGoals'][number] => (GOALS as string[]).includes(v));

export const toUserProfile = (p: DemoPerson): UserProfile => {
  // DemoPerson.facts carries the per-person Politics/Marital/Kids/Exercise/
  // Drink/Smoke/Languages/Relationship values shown on Detail's facts table
  // — pull them out here instead of hardcoding one set of values for every
  // demo person, which also makes the Filters sheet's chip filters (marital
  // status, exercise, etc.) meaningfully testable against demo data.
  const factMap = Object.fromEntries(p.facts) as Record<string, string>;
  const languages = (factMap.Languages || 'English').split(',').map((l) => l.trim());

  return {
    id: p.id,
    userId: p.id,
    name: p.name,
    dob: '1996-01-01',
    age: p.age,
    gender: 'Female',
    showMe: [],
    country: 'India',
    city: p.city,
    heightCm: p.heightCm,
    belief: p.belief as UserProfile['belief'],
    familyBelief: null,
    relationshipGoals: valuesToGoals(p.values),
    relationshipType: (factMap.Relationship || 'Monogamy') as UserProfile['relationshipType'],
    motherTongue: languages[0],
    languages,
    education: p.edu as UserProfile['education'],
    school: p.school,
    work: p.work,
    politicalView: (factMap.Politics || 'Moderate') as UserProfile['politicalView'],
    maritalStatus: (factMap.Marital || 'Never married') as UserProfile['maritalStatus'],
    haveKids: factMap.Kids === 'Have kids' ? 'Have kids' : "Don't have kids",
    kidsPreference: (factMap.Kids as UserProfile['kidsPreference']) || 'Not sure',
    exercise: (factMap.Exercise || 'Sometimes') as UserProfile['exercise'],
    smoke: (factMap.Smoke || 'No') as UserProfile['smoke'],
    drink: (factMap.Drink || 'Sometimes') as UserProfile['drink'],
    monthlyIncome: null,
    interests: p.interests,
    bio: p.bio,
    photos: [{ path: '', url: p.photoUrl, position: 1, isMain: true }],
    agreedRules: true,
    verified: p.verified,
    profileStrength: 100,
    isDeleted: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    prompts: p.prompts.map((pr, i) => ({ question: pr.q, answer: pr.a, position: i })),
    distanceKm: p.km,
    matchPercent: p.match,
  };
};

// ============================================================================
// Matches / Chat demo data — lifted from SoulMate.dc.html's LIKES/THREADS/
// NEW_MATCHES consts. "me-demo" stands in for the signed-in user; none of
// this touches Supabase, it only renders when Supabase isn't configured.
// ============================================================================

const DEMO_SELF_ID = 'me-demo';
const person = (id: string) => DEMO_PEOPLE.find((p) => p.id === id)!;

/** People who matched but haven't exchanged a message yet — the avatar row atop Matches. */
export const DEMO_NEW_MATCHES: NewMatch[] = [
  { matchId: 'demo-match-kabir', conversationId: 'demo-convo-kabir', userId: 'kabir', name: 'Kabir', photoUrl: person('kabir').photoUrl },
  { matchId: 'demo-match-sana', conversationId: 'demo-convo-sana', userId: 'sana', name: 'Sana', photoUrl: `https://picsum.photos/seed/sana/200/200` },
];

/** Conversations with at least one message — the threads list. */
export const DEMO_THREADS: ConversationThread[] = [
  {
    id: 'demo-convo-anaya',
    matchId: 'demo-match-anaya',
    userA: DEMO_SELF_ID,
    userB: 'anaya',
    lastMessage: 'Okay but the bridge thing is real',
    lastMessageAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    otherUserId: 'anaya',
    otherName: 'Anaya',
    otherPhotoUrl: person('anaya').photoUrl,
    otherVerified: person('anaya').verified,
    unreadCount: 2,
  },
  {
    id: 'demo-convo-meera',
    matchId: 'demo-match-meera',
    userA: DEMO_SELF_ID,
    userB: 'meera',
    lastMessage: 'Pub quiz Thursday?',
    lastMessageAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    otherUserId: 'meera',
    otherName: 'Meera',
    otherPhotoUrl: person('meera').photoUrl,
    otherVerified: person('meera').verified,
    unreadCount: 0,
  },
  {
    id: 'demo-convo-rohan',
    matchId: 'demo-match-rohan',
    userA: DEMO_SELF_ID,
    userB: 'rohan',
    lastMessage: 'You: sold, send the route',
    lastMessageAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    otherUserId: 'rohan',
    otherName: 'Rohan',
    otherPhotoUrl: person('rohan').photoUrl,
    otherVerified: person('rohan').verified,
    unreadCount: 0,
  },
];

/** Seed message history per demo conversation id, for ChatScreen's demo mode. */
export const DEMO_MESSAGES: Record<string, Message[]> = {
  'demo-convo-anaya': [
    { id: 'm1', conversationId: 'demo-convo-anaya', senderId: 'anaya', content: 'Your profile says you run a hiking group. Is it accepting cynics?', mediaUrl: null, createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(), readAt: new Date().toISOString() },
    { id: 'm2', conversationId: 'demo-convo-anaya', senderId: DEMO_SELF_ID, content: 'Cynics are the core demographic', mediaUrl: null, createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(), readAt: new Date().toISOString() },
    { id: 'm3', conversationId: 'demo-convo-anaya', senderId: 'anaya', content: 'Okay but the bridge thing is real', mediaUrl: null, createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(), readAt: null },
  ],
  'demo-convo-meera': [
    { id: 'm4', conversationId: 'demo-convo-meera', senderId: 'meera', content: 'Pub quiz Thursday?', mediaUrl: null, createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(), readAt: new Date().toISOString() },
  ],
  'demo-convo-rohan': [
    { id: 'm5', conversationId: 'demo-convo-rohan', senderId: 'rohan', content: 'There is a 40km loop with three bridges on it', mediaUrl: null, createdAt: new Date(Date.now() - 27 * 60 * 60 * 1000).toISOString(), readAt: new Date().toISOString() },
    { id: 'm6', conversationId: 'demo-convo-rohan', senderId: DEMO_SELF_ID, content: 'sold, send the route', mediaUrl: null, createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(), readAt: new Date().toISOString() },
  ],
};
