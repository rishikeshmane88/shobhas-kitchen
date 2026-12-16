"use client";

import { createClient } from "@/lib/supabase/client";

const MAX_DIMENSION = 800;
const WEBP_QUALITY = 0.8;

export async function compressImageToWebP(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize canvas context for compression.");
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/webp", WEBP_QUALITY);
    });

    if (!blob) {
      throw new Error("WebP conversion failed in this browser.");
    }
    return blob;
  } finally {
    bitmap.close();
  }
}

export async function uploadDishPhoto(
  file: File,
): Promise<{ storagePath: string; signedUrl: string | null }> {
  const webpBlob = await compressImageToWebP(file);
  const supabase = createClient();
  const storagePath = `dishes/${crypto.randomUUID()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from("dish-photos")
    .upload(storagePath, webpBlob, {
      contentType: "image/webp",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data: signedData } = await supabase.storage
    .from("dish-photos")
    .createSignedUrl(storagePath, 60 * 60);

  return {
    storagePath,
    signedUrl: signedData?.signedUrl ?? null,
  };
}
