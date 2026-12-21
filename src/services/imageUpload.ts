// imageUpload — crop/compress a local photo and upload it to the
// `profile-photos` Storage bucket at {user_id}/{position}-{timestamp}.jpg, per the
// Image Storage section of the implementation plan.
import { Platform } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/api/supabase';
import { ProfilePhoto } from '@/types';
import { getProfilePhotoUrls } from './profilePhotoUrls';

const MAX_EDGE = 1440;
const QUALITY = 0.8;

export async function uploadProfilePhoto(
  userId: string,
  localUri: string,
  position: number
): Promise<ProfilePhoto> {
  // Resize/compress before upload — keeps storage + bandwidth costs sane
  // at 10k+ users while still exceeding the design's 1080x1080 minimum.
  const manipulated = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: MAX_EDGE } }],
    { compress: QUALITY, format: ImageManipulator.SaveFormat.JPEG }
  );

  // Unique per upload: replacing a photo never overwrites the file the saved
  // profile still points at, so cancelling an edit can't leave a profile whose
  // photo row references a deleted/changed object. The old file is removed
  // only after the new set is saved (see onboarding.api submitProfile).
  const path = `${userId}/${position}-${Date.now()}.jpg`;

  // On web, expo-image-picker/expo-image-manipulator hand back a blob:
  // (sometimes data:) URI. expo-file-system's readAsStringAsync only
  // understands native file:// paths written through its own API, so it
  // fails on web — this was previously swallowed by a bare `catch`, making
  // photo picking silently do nothing. fetch() + Blob works for blob:/data:
  // URIs, and Supabase Storage's .upload() accepts a Blob directly, so web
  // skips the base64 round-trip entirely instead of going through FileSystem.
  const uploadBody =
    Platform.OS === 'web'
      ? await (await fetch(manipulated.uri)).blob()
      : decode(
          await FileSystem.readAsStringAsync(manipulated.uri, {
            encoding: FileSystem.EncodingType.Base64,
          })
        );

  const { error } = await supabase.storage
    .from('profile-photos')
    .upload(path, uploadBody, { contentType: 'image/jpeg', upsert: false });

  if (error) throw error;

  let url: string | undefined;
  try {
    url = (await getProfilePhotoUrls([path])).get(path);
    if (!url) throw new Error('Could not load the uploaded photo');
  } catch (error) {
    await deleteProfilePhoto(path).catch(() => {});
    throw error;
  }

  return {
    path,
    url,
    position,
    isMain: position === 1,
  };
}

export async function deleteProfilePhoto(path: string): Promise<void> {
  await supabase.storage.from('profile-photos').remove([path]);
}
