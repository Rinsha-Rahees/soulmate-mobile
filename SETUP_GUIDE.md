# 🚀 Godless Duo App - Complete Setup Guide

A step-by-step guide to set up, configure, and run the Godless Duo dating app locally.

## Phase 1: Local Development Setup

### Step 1: Install Dependencies

```bash
# Navigate to project directory
cd soulmate-mobile

# Install node modules
npm install

# OR using yarn
yarn install
```

### Step 2: Configure Supabase

#### 2.1 Create Supabase Project

1. Go to https://supabase.io
2. Sign up or log in
3. Create a new project
4. Choose a region close to your users
5. Set a strong database password
6. Wait for project to initialize (2-3 minutes)

#### 2.2 Get API Credentials

1. Go to **Settings → API**
2. Copy `Project URL` → This is your `SUPABASE_URL`
3. Copy `anon (public)` key → This is your `SUPABASE_ANON_KEY`

#### 2.3 Enable Phone Authentication

1. Go to **Authentication → Providers**
2. Find **Phone** provider
3. Click **Enable**
4. Configure phone provider settings:
   - Default country: Your choice
   - OTP expiry: 300 seconds (5 minutes)
   - SMS provider: Twilio (or your choice)

**Note**: For development, you can use:
- Mock tokens without setting up Twilio
- Test phone numbers like +1234567890

### Step 3: Environment Setup

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your Supabase credentials
# .env contents:
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_ENV=development
EXPO_PUBLIC_ENABLE_SEED_DATA=true
EXPO_PUBLIC_ENABLE_MOCK_AUTH=false
```

### Step 4: Setup Database Schema

Run these SQL migrations in Supabase SQL Editor:

```sql
-- Countries table
CREATE TABLE countries (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

-- Cities table
CREATE TABLE cities (
  id SERIAL PRIMARY KEY,
  country_id INT REFERENCES countries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  UNIQUE(country_id, name)
);

-- Languages table
CREATE TABLE languages (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

-- Interests table
CREATE TABLE interests (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  name TEXT NOT NULL,
  dob DATE NOT NULL,
  age INT GENERATED ALWAYS AS (EXTRACT(YEAR FROM AGE(dob))) STORED,
  gender TEXT CHECK (gender IN ('Female', 'Male', 'Nonbinary')) NOT NULL,
  country_id INT REFERENCES countries(id),
  city_id INT REFERENCES cities(id),
  height_cm INT CHECK (height_cm BETWEEN 120 AND 275),
  education_level TEXT,
  school TEXT,
  work TEXT,
  political_view TEXT,
  marital_status TEXT,
  have_kids TEXT,
  kids_preference TEXT,
  exercise TEXT,
  smoke TEXT,
  drink TEXT,
  relationship_type TEXT,
  monthly_income TEXT,
  bio TEXT,
  verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Photos table
CREATE TABLE user_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  url TEXT NOT NULL,
  position INT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT now()
);

-- Interests mapping
CREATE TABLE user_interests (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  interest_id INT REFERENCES interests(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, interest_id)
);

-- Languages mapping
CREATE TABLE user_languages (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  language_id INT REFERENCES languages(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('mother_tongue', 'spoken')) NOT NULL,
  PRIMARY KEY (user_id, language_id, type)
);

-- Gender preferences
CREATE TABLE user_gender_preferences (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  gender TEXT CHECK (gender IN ('Female', 'Male', 'Nonbinary')) NOT NULL,
  PRIMARY KEY (user_id, gender)
);

-- Relationship goals
CREATE TABLE relationship_goals (
  id INT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

CREATE TABLE user_relationship_goals (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id INT REFERENCES relationship_goals(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, goal_id)
);

-- Discovery preferences
CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  min_age INT DEFAULT 18,
  max_age INT DEFAULT 40,
  min_height INT,
  max_height INT,
  country_id INT REFERENCES countries(id),
  city_id INT REFERENCES cities(id),
  updated_at TIMESTAMP DEFAULT now()
);

-- Swipes table
CREATE TABLE swipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  swiper_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  swiped_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  action TEXT CHECK (action IN ('like', 'dislike', 'superlike')) NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE(swiper_id, swiped_id)
);

-- Matches table
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user1_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  user2_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE(LEAST(user1_id, user2_id), GREATEST(user1_id, user2_id))
);

-- Conversations table
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE UNIQUE,
  user1_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  user2_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  last_message TEXT,
  last_message_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now()
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT,
  image_url TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT now()
);

-- Blocks table
CREATE TABLE blocks (
  blocker_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);

-- Reports table
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reported_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Verifications table
CREATE TABLE verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  selfie_url TEXT NOT NULL,
  status TEXT CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_profiles_location ON profiles(country_id, city_id);
CREATE INDEX idx_profiles_age ON profiles(age);
CREATE INDEX idx_swipes_swiper ON swipes(swiper_id);
CREATE INDEX idx_swipes_swiped ON swipes(swiped_id);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_matches_user1 ON matches(user1_id);
CREATE INDEX idx_matches_user2 ON matches(user2_id);
```

### Step 5: Seed Data (Optional)

Insert test data for development:

```sql
-- Insert countries
INSERT INTO countries (id, name) VALUES
(1, 'India'),
(2, 'United States'),
(3, 'United Kingdom'),
(4, 'Canada'),
(5, 'Australia');

-- Insert cities
INSERT INTO cities (country_id, name) VALUES
(1, 'Delhi'),
(1, 'Mumbai'),
(1, 'Bangalore'),
(1, 'Pune'),
(2, 'New York'),
(2, 'San Francisco'),
(2, 'Los Angeles'),
(3, 'London'),
(3, 'Manchester'),
(4, 'Toronto');

-- Insert interests
INSERT INTO interests (id, name) VALUES
(1, 'Gym'),
(2, 'Music'),
(3, 'Travel'),
(4, 'Cooking'),
(5, 'Reading'),
(6, 'Dancing'),
(7, 'Movies'),
(8, 'Sports'),
(9, 'Photography'),
(10, 'Art'),
(11, 'Technology'),
(12, 'Gaming'),
(13, 'Yoga'),
(14, 'Nature'),
(15, 'Volunteering'),
(16, 'Fashion'),
(17, 'Writing'),
(18, 'Pets'),
(19, 'Gardening'),
(20, 'Foodie');

-- Insert languages
INSERT INTO languages (id, name) VALUES
(1, 'English'),
(2, 'Hindi'),
(3, 'Malayalam'),
(4, 'Tamil'),
(5, 'Telugu'),
(6, 'Kannada'),
(7, 'Bengali'),
(8, 'Gujarati'),
(9, 'Marathi'),
(10, 'Punjabi');

-- Insert relationship goals
INSERT INTO relationship_goals (id, name) VALUES
(1, 'Long-term relationship'),
(2, 'Life partner'),
(3, 'Marriage'),
(4, 'Not decided'),
(5, 'Life-in relationship');
```

### Step 6: Row Level Security (RLS) Policies

Enable RLS for security:

```sql
-- Enable RLS on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can view own profile
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT USING (auth.uid() = user_id);

-- Profiles: Users can view other profiles
CREATE POLICY "Users can view other profiles"
ON profiles FOR SELECT USING (is_deleted = false);

-- Profiles: Users can update own profile
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE USING (auth.uid() = user_id);

-- Enable RLS on other tables similarly
ALTER TABLE user_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
-- ... etc for all tables
```

### Step 7: Enable Realtime for Messages

In Supabase Dashboard:

1. Go to **Database → Replication**
2. Under `messages` table, toggle **Replication** ON
3. Select events: INSERT, UPDATE, DELETE

## Phase 2: Run the App

### Terminal 1: Start Expo Dev Server

```bash
npm start
```

Output will show:
```
› Metro waiting on exp://your-ip:19000
› Scan the QR code above with Expo Go
```

### Terminal 2: Run on Different Platforms

**Web (Recommended for testing)**
```bash
# Press 'w' in Metro terminal, or:
npm run web
# Opens on http://localhost:19006
```

**iOS Simulator**
```bash
# Requires Mac with Xcode
npm run ios
```

**Android Emulator**
```bash
# Requires Android SDK
npm run android
```

**Physical Device**
```bash
# Download Expo Go app
# Scan QR code shown in terminal
```

## Phase 3: Test Authentication Flow

### Test Phone OTP Flow

1. **Send OTP Screen**
   - Input: +91 98765 43210 (or any valid number)
   - Click "Continue"

2. **Verify OTP Screen**
   - Input: 123456 (in development mode)
   - Click "Verify & Continue"

3. **Redirect to Onboarding**
   - Should go to Step 1: Name & DOB

### Mock Authentication (Development)

If you want to skip OTP for faster testing:

In `src/api/auth.api.ts`, modify:
```typescript
// For development, uncomment to skip OTP
if (process.env.EXPO_PUBLIC_ENABLE_MOCK_AUTH === 'true') {
  // Auto-verify without OTP
  return { data: mockAuthSession, error: null, success: true };
}
```

## Phase 4: Development Tips

### Debugging

**React Native Debugger**
```bash
npm install -g react-native-debugger
# Then open: RND (Command + D on iOS)
```

**Expo Dev Tools**
```bash
# Press 'i' in terminal for iOS dev menu
# Press 'a' in terminal for Android dev menu
```

**Console Logs**
```typescript
import { useAuth } from '@/hooks/useAuth';

export const MyScreen = () => {
  const { user } = useAuth();
  console.log('Current user:', user); // Visible in terminal
};
```

### Hot Reload

- Changes in TypeScript/JSX: Auto reload
- Changes in assets: Manual reload (R in terminal)
- Changes in package.json: Restart (Ctrl+C, then npm start)

### Performance Monitoring

In development:
```typescript
import { performance } from 'perf_hooks';

const start = performance.now();
// ... do work
console.log(`Operation took ${performance.now() - start}ms`);
```

## Phase 5: Common Issues & Solutions

### Issue: "Cannot find module" errors

**Solution:**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Issue: "Supabase URL not configured"

**Solution:**
- Check `.env` file exists
- Verify `EXPO_PUBLIC_SUPABASE_URL` is not empty
- Restart Expo server

### Issue: OTP not sending

**Solution:**
- Check phone auth is enabled in Supabase
- Verify Twilio/SMS provider is configured
- Check console for error details

### Issue: Images not uploading

**Solution:**
- Ensure Supabase Storage bucket `profile-images` exists
- Check RLS policies allow uploads
- Verify image size < 5MB

## Phase 6: Building for Production

### Prepare for Release

```bash
# Update version in app.json
# Change EXPO_PUBLIC_ENV=production in .env

# Configure EAS build
eas build --platform ios --build-type release
eas build --platform android --build-type apk
```

### Submit to App Stores

```bash
# iOS TestFlight
eas submit --platform ios --latest

# Google Play
eas submit --platform android --latest
```

## Next Steps

1. ✅ Complete Phase 1 Setup
2. 🚀 Start Phase 2 Development (Discovery & Matching)
3. 📋 Start Phase 3 Development (Profiles & Safety)
4. 🧪 Test with real users
5. 📊 Monitor performance & user feedback
6. 🚀 Launch to production

---

**Questions?** Check README.md or open an issue.
