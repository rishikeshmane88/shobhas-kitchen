"use client";

import { compressImageToWebP } from "@/features/dishes/imageCompress";
import { createClient } from "@/lib/supabase/client";

export async function uploadVendorChitPhoto(
  file: File,
): Promise<{ storagePath: string; signedUrl: string | null }> {
  const webpBlob = await compressImageToWebP(file);
  const supabase = createClient();
  const storagePath = `chits/${crypto.randomUUID()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from("vendor-chits")
    .upload(storagePath, webpBlob, {
      contentType: "image/webp",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data: signedData } = await supabase.storage
    .from("vendor-chits")
    .createSignedUrl(storagePath, 60 * 60);

  return {
    storagePath,
    signedUrl: signedData?.signedUrl ?? null,
  };
}
