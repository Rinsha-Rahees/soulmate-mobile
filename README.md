# 🤍 Godless Duo - Secular Connect Dating App

A modern, scalable dating platform built with React Native, Supabase, and TypeScript. Designed for atheists, agnostics, and non-religious individuals to connect for dating, friendships, and community engagement.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Development Workflow](#development-workflow)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Deployment](#deployment)
- [Contributing](#contributing)

## ✨ Features

### Phase 1: Authentication & Onboarding (Implemented)
- ✅ Phone number OTP verification (Supabase Auth)
- ✅ Secure session management (SecureStore + AsyncStorage)
- ✅ 13-step onboarding form
- ✅ Profile creation with photos (Supabase Storage)
- ✅ Automatic session persistence
- ✅ Session recovery on app launch

### Phase 2: Discovery & Matching (In Progress)
- 🚀 Swipe-based discovery with card stack animations
- 🚀 Like/Dislike/Superlike actions
- 🚀 Real-time matching algorithm
- 🚀 Chat/Messaging with real-time updates
- 🚀 Message typing indicators
- 🚀 Offline message queue

### Phase 3: Profiles, Filters & Safety (Planned)
- 📋 Advanced profile management
- 📋 Discovery filters (age, height, distance, interests, etc.)
- 📋 Block/Report functionality
- 📋 Safety guidelines
- 📋 User verification

## 🛠 Tech Stack

### Frontend
- **React Native** 0.73
- **Expo** 51 - Framework for RN development
- **React Navigation** 6 - Navigation & routing
- **TypeScript** 5 - Type safety
- **Zustand** 4 - Lightweight state management
- **TanStack Query** 5 - Server state management & caching
- **React Native Reanimated** 3 - Smooth animations

### Backend & Services
- **Supabase** - PostgreSQL database, Auth, Realtime, Storage
- **PostgreSQL** - Database
- **Row Level Security** - Fine-grained access control
- **Supabase Storage** - Image storage & CDN

### Development Tools
- **Babel** - JavaScript transpiler
- **ESLint** - Code linting
- **TypeScript** - Static typing
- **Jest** - Testing framework
- **EAS** - Build & deploy tool for Expo

## 📁 Project Structure

```
soulmate-mobile/
├── src/
│   ├── api/                  # API layer (Supabase)
│   │   ├── supabase.ts      # Supabase client config
│   │   ├── auth.api.ts      # Authentication endpoints
│   │   ├── profiles.api.ts  # Profile CRUD
│   │   ├── swipes.api.ts    # Swipe operations
│   │   ├── matches.api.ts   # Match queries
│   │   └── messages.api.ts  # Chat operations
│   │
│   ├── components/           # Reusable UI components
│   │   ├── common/          # Common components (Button, Input, etc.)
│   │   ├── auth/            # Auth-specific components
│   │   ├── discovery/       # Discovery screen components
│   │   ├── matches/         # Chat components
│   │   └── profile/         # Profile components
│   │
│   ├── screens/             # Screen containers
│   │   ├── auth/           # Authentication screens
│   │   ├── onboarding/     # Onboarding flow screens
│   │   ├── discovery/      # Discovery/Home screens
│   │   ├── matches/        # Chat screens
│   │   └── profile/        # Profile screens
│   │
│   ├── hooks/               # Custom React hooks
│   │   ├── useAuth.ts      # Authentication hook
│   │   ├── useProfiles.ts  # Profile queries
│   │   ├── useSwipes.ts    # Swipe operations
│   │   ├── useMatches.ts   # Match queries
│   │   └── useMessages.ts  # Message subscriptions
│   │
│   ├── store/              # Zustand stores
│   │   ├── authStore.ts    # Auth state
│   │   ├── uiStore.ts      # UI state (modals, filters)
│   │   └── profileStore.ts # Profile cache
│   │
│   ├── types/              # TypeScript types
│   │   └── index.ts        # All type definitions
│   │
│   ├── utils/              # Utility functions
│   │   ├── validators.ts   # Form validation
│   │   ├── formatters.ts   # Data formatting
│   │   ├── errorHandler.ts # Error handling
│   │   └── constants.ts    # App constants
│   │
│   ├── theme/              # Design system
│   │   ├── colors.ts       # Color palette
│   │   ├── typography.ts   # Font definitions
│   │   ├── spacing.ts      # Spacing scale
│   │   └── index.ts        # Theme export
│   │
│   ├── services/           # Business logic
│   │   ├── authService.ts  # Auth logic
│   │   ├── matchingService.ts # Matching algorithm
│   │   └── imageService.ts # Image handling
│   │
│   ├── navigation/         # Navigation setup
│   │   ├── RootNavigator.tsx # Root navigation
│   │   ├── AuthNavigator.tsx # Auth stack
│   │   └── AppNavigator.tsx  # Main app stack
│   │
│   ├── data/               # Static data & seeds
│   │   └── seedData.ts     # Test data
│   │
│   └── App.tsx            # App root component
│
├── __tests__/             # Test files
│   ├── api/
│   ├── components/
│   ├── hooks/
│   └── utils/
│
├── app.json               # Expo configuration
├── eas.json              # EAS build config
├── tsconfig.json         # TypeScript config
├── babel.config.js       # Babel config
├── package.json          # Dependencies
├── .env.example          # Environment template
└── README.md            # This file
```

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+ and npm/yarn
- Expo CLI: `npm install -g expo-cli`
- Supabase account (https://supabase.io)
- iOS/Android development environment (optional)

### 1. Clone & Install

```bash
git clone <repository-url>
cd soulmate-mobile
npm install
```

### 2. Supabase Setup

1. Create a Supabase project at https://supabase.io
2. Get your `SUPABASE_URL` and `SUPABASE_ANON_KEY` from project settings
3. Set up database tables using migrations (see Database Schema section)
4. Enable phone auth in Supabase Auth settings
5. Configure Row Level Security policies

### 3. Environment Configuration

```bash
cp .env.example .env
```

Update `.env` with your Supabase credentials:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_ENV=development
```

### 4. Start Development Server

```bash
# Web (easiest for testing)
npm run web

# iOS Simulator
npm run ios

# Android Emulator
npm run android

# Expo Go App
npm start
```

### 5. Testing with Demo Account

Use these test credentials:

**Phone**: +91 98765 43210 (India)
**OTP**: 123456 (in development/testing mode)

Or use actual Supabase phone auth to get real OTPs.

## 📱 Development Workflow

### Creating a New Feature

1. **Create types** in `src/types/index.ts`
2. **Create API layer** in `src/api/`
3. **Create store/hooks** in `src/store/` or `src/hooks/`
4. **Create components** in `src/components/`
5. **Create screen** in `src/screens/`
6. **Wire up navigation** in `src/navigation/`

### Code Style

- Use **TypeScript** for all new code
- Follow **ESLint** rules automatically (run `npm run lint`)
- Use **functional components** with hooks
- Implement **proper error handling**
- Add **loading states** for async operations
- Use **theme values** from design system (no hardcoded colors)

### Component Best Practices

```typescript
// Good ✅
const MyComponent: React.FC<Props> = ({ prop1, prop2 }) => {
  const [state, setState] = useState('');
  
  return (
    <View style={{ backgroundColor: colors.surface.primary }}>
      <Text style={typography.sizes.body}>{prop1}</Text>
    </View>
  );
};

// Avoid ❌
const MyComponent = (props) => {
  return <View style={{ backgroundColor: '#FFFFFF' }} />;
};
```

## 🔌 API Reference

### Authentication

```typescript
import { useAuth } from '@/hooks/useAuth';

const MyComponent = () => {
  const { sendOTP, verifyOTP, signOut, isAuthenticated } = useAuth();

  const handleLogin = async (phone: string) => {
    const success = await sendOTP(phone);
    if (success) {
      // OTP sent, show verification screen
    }
  };

  return ...
};
```

### Profiles

```typescript
import { getProfile, updateProfile } from '@/api/profiles.api';

// Get current user profile
const response = await getProfile(userId);

// Update profile
await updateProfile(userId, { bio: 'New bio' });
```

### Swipes & Matches

```typescript
import { createSwipe } from '@/api/swipes.api';
import { getMatches } from '@/api/matches.api';

// Like a profile
await createSwipe(userId, targetId, 'like');

// Get matches
const matches = await getMatches(userId);
```

### Messages

```typescript
import { useMessages } from '@/hooks/useMessages';

const { messages, sendMessage, subscribe } = useMessages(conversationId);

// Send message
await sendMessage({ content: 'Hello!', image_url: null });

// Subscribe to real-time updates
const unsubscribe = subscribe();

// Cleanup
unsubscribe();
```

## 📊 Database Schema

### Core Tables

**auth.users** (Managed by Supabase)
- id (UUID)
- phone (TEXT)
- email (TEXT)
- created_at (TIMESTAMP)

**profiles**
- id (UUID PRIMARY KEY)
- user_id (UUID REFERENCES auth.users)
- name (TEXT)
- dob (DATE)
- gender (TEXT CHECK: Female, Male, Nonbinary)
- country_id (INT REFERENCES countries)
- city_id (INT REFERENCES cities)
- height_cm (INT)
- bio (TEXT)
- verified (BOOLEAN DEFAULT FALSE)
- created_at (TIMESTAMP)

**user_photos**
- id (UUID PRIMARY KEY)
- user_id (UUID REFERENCES profiles)
- url (TEXT)
- position (INT)
- is_primary (BOOLEAN)

**matches**
- id (UUID PRIMARY KEY)
- user1_id (UUID REFERENCES profiles)
- user2_id (UUID REFERENCES profiles)
- created_at (TIMESTAMP)

**messages**
- id (UUID PRIMARY KEY)
- conversation_id (UUID REFERENCES conversations)
- sender_id (UUID REFERENCES profiles)
- content (TEXT)
- is_read (BOOLEAN DEFAULT FALSE)
- created_at (TIMESTAMP)

**Realtime subscription** on `messages` table for live updates

### Row Level Security Policies

Users can only:
- View own profile and other profiles
- See conversations they're part of
- Read messages in their conversations
- See matches they created

## 🚀 Deployment

### Build for Production

```bash
# Build iOS
eas build --platform ios

# Build Android
eas build --platform android

# Build web
expo export:web
```

### Environment Setup

1. Create production Supabase project
2. Update `.env` with production credentials
3. Set `EXPO_PUBLIC_ENV=production`
4. Configure database backups
5. Enable CDN for images
6. Set up monitoring & error tracking

### Scaling Considerations

For 10K+ concurrent users:
- ✅ Database indexing (location, age, created_at)
- ✅ Connection pooling (Supabase handles this)
- ✅ Image CDN optimization
- ✅ Message pagination
- ✅ Recommendation caching (Redis)
- ✅ Background workers for matching

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm test -- --coverage

# Watch mode
npm test -- --watch
```

## 📝 Contributing

1. Create feature branch: `git checkout -b feature/name`
2. Follow code style guidelines
3. Add tests for new features
4. Submit pull request

## 📄 License

MIT License - feel free to use this for personal or commercial projects.

## 🆘 Support

For issues or questions:
1. Check existing GitHub issues
2. Review Supabase docs: https://supabase.io/docs
3. Check React Native docs: https://reactnative.dev
4. Join community forums

---

**Built with ❤️ for the secular dating community**
