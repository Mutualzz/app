export const ACCEPTED_MIME_TYPE_LIST = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/jxl",
  ".jxl",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "application/pdf",
  "text/plain"
];

export const ACCEPTED_MIME_TYPES = ACCEPTED_MIME_TYPE_LIST.join(",");

export const MAX_FILE_SIZE = 100 * 1024 * 1024;
