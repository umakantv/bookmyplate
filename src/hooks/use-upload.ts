"use client";

import { useState } from "react";

interface UploadOptions {
  entityType?: "user_profile" | "kitchen_profile" | "menu" | "review";
  entityId?: string;
}

interface UploadResult {
  success: boolean;
  urlPath?: string;
  error?: string;
}

export function useUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const upload = async (file: File, options?: UploadOptions): Promise<UploadResult> => {
    setUploading(true);
    setProgress(0);

    try {
      // Step 1: Get signed URL
      const signedUrlResponse = await fetch("/api/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          size: file.size,
        }),
      });

      const signedUrlData = await signedUrlResponse.json();
      if (!signedUrlData.success) {
        return { success: false, error: signedUrlData.error };
      }

      setProgress(30);

      // Step 2: Upload file using signed URL
      const formData = new FormData();
      formData.append("file", file);

      let uploadUrl = signedUrlData.data.signedUrl;
      if (options?.entityType && options?.entityId) {
        uploadUrl += `&entityType=${options.entityType}&entityId=${options.entityId}`;
      }

      const uploadResponse = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
      });

      setProgress(90);

      const uploadData = await uploadResponse.json();
      if (!uploadData.success) {
        return { success: false, error: uploadData.error };
      }

      setProgress(100);
      return { success: true, urlPath: uploadData.data.urlPath };
    } catch (error) {
      console.error("Upload error:", error);
      return { success: false, error: "Upload failed" };
    } finally {
      setUploading(false);
    }
  };

  return { upload, uploading, progress };
}
