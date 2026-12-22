"use server";
import { randomBytes } from "crypto";
import { supabaseSession } from "@/lib/supabase/ssr";
import { MAX_UPLOAD_BYTES } from "@/lib/photos";

export type UploadResult = { path: string } | { error: string };
const MAX_FILES_PER_PERSON = 60;

// The browser has already shrunk the photo and re-saved it as a JPEG. We still check everything here,
// because anyone can call this directly.
export async function uploadCover(formData: FormData): Promise<UploadResult> {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in to add a photo." };
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo first." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "That photo is too large. Try a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isJpeg) return { error: "Only photos (JPG, PNG or WebP) can be uploaded." };

  const { data: existing } = await supabase.storage.from("covers").list(user.id, { limit: MAX_FILES_PER_PERSON + 1 });
  if ((existing?.length ?? 0) >= MAX_FILES_PER_PERSON) return { error: "You've reached the photo limit. Delete a project you no longer need, then try again." };

  const path = `${user.id}/${randomBytes(12).toString("hex")}.jpg`;
  const { error } = await supabase.storage.from("covers").upload(path, bytes, { contentType: "image/jpeg", upsert: false });
  if (error) return { error: "The photo couldn't be uploaded. Try again." };
  return { path };
}
