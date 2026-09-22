// Static reference data — lifted directly from SoulMate.dc.html so copy,
// ordering, and option sets match the approved design exactly.

export const DIALS: Array<[name: string, code: string, flag: string]> = [
  ['India', '+91', '🇮🇳'],
  ['United States', '+1', '🇺🇸'],
  ['United Kingdom', '+44', '🇬🇧'],
  ['Canada', '+1', '🇨🇦'],
  ['Australia', '+61', '🇦🇺'],
  ['United Arab Emirates', '+971', '🇦🇪'],
  ['Singapore', '+65', '🇸🇬'],
  ['Germany', '+49', '🇩🇪'],
  ['France', '+33', '🇫🇷'],
  ['Netherlands', '+31', '🇳🇱'],
  ['Sweden', '+46', '🇸🇪'],
  ['Norway', '+47', '🇳🇴'],
  ['Denmark', '+45', '🇩🇰'],
  ['Ireland', '+353', '🇮🇪'],
  ['New Zealand', '+64', '🇳🇿'],
  ['Japan', '+81', '🇯🇵'],
  ['South Korea', '+82', '🇰🇷'],
  ['Brazil', '+55', '🇧🇷'],
  ['South Africa', '+27', '🇿🇦'],
  ['Sri Lanka', '+94', '🇱🇰'],
  ['Nepal', '+977', '🇳🇵'],
  ['Spain', '+34', '🇪🇸'],
  ['Italy', '+39', '🇮🇹'],
  ['Switzerland', '+41', '🇨🇭'],
];

export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Pune', 'Hyderabad', 'Chennai', 'Kerala'];

export const TONGUES = [
  'English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Marathi',
  'Malayalam', 'Bengali', 'Gujarati', 'Punjabi', 'Urdu', 'Odia', 'Assamese',
];

export const LANGUAGES = ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'Spanish', 'French'];

export const INTERESTS = [
  'Gym', 'Reading', 'Music', 'Sports', 'Travel', 'Cooking', 'Hiking', 'Astronomy',
  'Film', 'Art', 'Chess', 'Podcasts', 'Photography', 'Running', 'Board games',
  'Volunteering', 'Coffee', 'Dogs', 'Cats', 'Live music', 'Science', 'Politics',
  'Gaming', 'Dancing',
];

export const GENDERS = ['Female', 'Male', 'Nonbinary'];
export const GENDER_PREFS = ['Female', 'Male', 'Nonbinary people'];

export const BELIEFS = ['Atheist', 'Agnostic', 'Non-religious'];
export const FAMILY_BELIEFS = ['Atheist', 'Agnostic', 'Non-religious', 'Religious', 'Orthodox / devout'];
export const GOALS = ['Long-term relationship', 'Life partner', 'Marriage', 'Live-in relationship'];
export const REL_TYPES = ['Monogamy', 'Non-monogamy', 'Open relationship'];

export const EDUCATION = ['High School', "Bachelor's Degree", "Master's Degree", 'Doctorate / PhD'];
export const POLITICS = ['Left wing', 'Right wing', 'Socialist', 'Communist', 'Moderate', 'Apolitical'];
export const MARITAL = ['Never married', 'Married', 'Widowed', 'Divorced', 'Separated'];
export const HAVE_KIDS = ['Have kids', "Don't have kids"];
export const KIDS_PREF = ['Open to kids', 'Want kids', "Don't want kids", 'Not sure'];
export const EXERCISE = ['Active', 'Sometimes', 'Rarely', 'Never'];
export const SMOKE = ['Yes', 'Sometimes', 'Trying to quit', 'No'];
export const DRINK = ['Yes', 'Sometimes', 'Rarely', 'No'];
export const INCOME = [
  'Below 30,000', '50,000 – 1,00,000', '1,00,000 – 2,00,000', '2,00,000 – 3,00,000', 'Above 3,00,000',
];

export const cmToFt = (cm: number): string => {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - feet * 12);
  return inches === 12 ? `${feet + 1}'0"` : `${feet}'${inches}"`;
};
