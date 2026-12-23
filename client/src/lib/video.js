// Cloudinary turns any uploaded video (even an iPhone .mov) into a small mp4 for each phone
export const videoSrc = (url) =>
  url
    .replace("/video/upload/", "/video/upload/f_mp4,vc_h264,q_auto,w_720/")
    .replace(/\.[a-z0-9]+$/i, ".mp4");

// A still frame from one second in, used as the cover before it plays
export const videoPoster = (url) =>
  url
    .replace("/video/upload/", "/video/upload/so_1,f_jpg,q_auto,w_720/")
    .replace(/\.[a-z0-9]+$/i, ".jpg");
