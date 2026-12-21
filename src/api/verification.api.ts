// Verification API — uploads a selfie to the private `verification-selfies`
// Storage bucket (owner-only RLS, scaffolded in schema.sql back in Phase 1;
// never linked from `profiles`, never shown on-profile) then flips
// `profiles.verified`. There's no real biometric/ID-check backend behind
// this — matching SoulMate.dc.html's own `isVerify` flow, which is a
// client-only prototype that always "passes" after its checking-spinner
// beat. A manual-review pipeline would be a real next step, but wiring one
// up needs a reviewer/admin surface this app doesn't have.
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import { ApiResponse } from '@/types';

export async function uploadVerificationSelfie(userId: string, localUri: string): Promise<void> {
  const manipulated = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: 960 } }],
    { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
  );

  const body = Platform.OS === 'web'
    ? await (await fetch(manipulated.uri)).blob()
    : decode(await FileSystem.readAsStringAsync(manipulated.uri, {
      encoding: FileSystem.EncodingType.Base64,
    }));

  const path = `${userId}/${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from('verification-selfies')
    .upload(path, body, { contentType: 'image/jpeg', upsert: true });

  if (error) throw error;
}

export async function markVerified(userId: string): Promise<ApiResponse<boolean>> {
  try {
    const { error } = await supabase.from('profiles').update({ verified: true }).eq('user_id', userId);
    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return { data: false, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
}

export const verificationApi = { uploadVerificationSelfie, markVerified };

export default verificationApi;
