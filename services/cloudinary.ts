export const uploadImageToCloudinary = async (base64Image: string): Promise<string | null> => {
  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  console.log("[DEBUG] Starting Cloudinary Upload...");
  if (!cloudName || !uploadPreset) {
    console.warn("[DEBUG] Cloudinary is not configured. Missing environment variables.");
    return null;
  }
  console.log(`[DEBUG] CloudName: ${cloudName}, Preset: ${uploadPreset}`);

  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const data = new FormData();
  data.append('file', `data:image/jpeg;base64,${base64Image}`);
  data.append('upload_preset', uploadPreset);
  // Optional: add a folder to keep things organized
  data.append('folder', 'neurotrack_handwriting');

  try {
    console.log("[DEBUG] Fetching to Cloudinary...");
    const response = await fetch(url, {
      method: 'POST',
      body: data,
    });
    const result = await response.json();
    console.log("[DEBUG] Cloudinary Response received:", Object.keys(result));
    
    if (result.secure_url) {
      console.log("[DEBUG] Upload Successful! URL:", result.secure_url);
      return result.secure_url;
    } else {
      console.error("[DEBUG] Cloudinary upload error payload:", result);
      return null;
    }
  } catch (error) {
    console.error("Error uploading to Cloudinary:", error);
    return null;
  }
};
