// imageUpload — crop/compress a local photo and upload it to the
// `profile-photos` Storage bucket at {user_id}/{position}.jpg, per the
// Image Storage section of the implementation plan.
import { Platform } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/api/supabase';
import { ProfilePhoto } from '@/types';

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

  const path = `${userId}/${position}.jpg`;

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
    .upload(path, uploadBody, { contentType: 'image/jpeg', upsert: true });

  if (error) throw error;

  const { data: publicUrlData } = supabase.storage.from('profile-photos').getPublicUrl(path);

  // Remove-then-re-add reuses the same deterministic path
  // ({user_id}/{position}.jpg), and `upsert: true` above overwrites the file
  // in place rather than creating a new object. Supabase's CDN and the
  // browser both cache a public URL by its exact string, so re-fetching that
  // unchanged URL after an overwrite can still serve the previous photo's
  // bytes for a while (this is what "re-uploading shows the old photo" is).
  // A cache-busting query param makes every fresh upload's URL unique,
  // forcing a real re-fetch instead of a stale cache hit.
  const url = `${publicUrlData.publicUrl}?v=${Date.now()}`;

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
