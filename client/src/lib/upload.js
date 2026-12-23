const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD;
const PRESET = import.meta.env.VITE_CLOUDINARY_PRESET;

// Phone photos can be 5-10 MB. Shrink them first so uploading is fast on mobile data.
async function shrink(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    return blob || file;
  } catch {
    return file; // if the browser can't shrink it, upload the original
  }
}

export async function uploadImage(file) {
  if (!CLOUD || !PRESET) {
    throw new Error(
      "Photo upload isn't set up yet. Add the Cloudinary settings to client/.env and restart.",
    );
  }
  const body = new FormData();
  body.append("file", await shrink(file));
  body.append("upload_preset", PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`,
    {
      method: "POST",
      body,
    },
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "Photo upload failed");

  // f_auto,q_auto = Cloudinary sends the smallest good-looking version to each phone
  return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_1000/");
}

// Short product videos go straight to Cloudinary. Phones can record big files, so we cap the size.
export async function uploadVideo(file) {
  if (!CLOUD || !PRESET) {
    throw new Error(
      "Video upload isn't set up yet. Add the Cloudinary settings to client/.env and restart.",
    );
  }
  if (!file.type.startsWith("video/"))
    throw new Error("Please choose a video file.");
  if (file.size > 60 * 1024 * 1024) {
    throw new Error(
      "That video is too big. Keep it under 60 MB (about 30 seconds).",
    );
  }
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD}/video/upload`,
    { method: "POST", body },
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "Video upload failed");
  return data.secure_url;
}
