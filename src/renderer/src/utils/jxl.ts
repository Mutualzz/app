const JXL_TYPE = "image/jxl";
const PROBE_IMAGE = "data:image/jxl;base64,/woAEBBQXAgIAAEAKABLGIsVwklBTn8A";
const CODESTREAM_SIGNATURE = [0xff, 0x0a];
const CONTAINER_SIGNATURE = [
  0x00, 0x00, 0x00, 0x0c, 0x4a, 0x58, 0x4c, 0x20, 0x0d, 0x0a, 0x87, 0x0a
];
const SIZE_BITS = [9, 13, 18, 30];

let canShowJxl = false;
if (typeof Image !== "undefined") {
  const probe = new Image();
  probe.onload = () => {
    canShowJxl = true;
  };
  probe.src = PROBE_IMAGE;
}

export const jxlAccept = () => (canShowJxl ? `,${JXL_TYPE},.jxl` : "");

export const imageExtensions = () => [
  "png",
  "gif",
  "webp",
  "jpeg",
  "jpg",
  ...(canShowJxl ? ["jxl"] : [])
];

export const isJxlFile = (file: File) =>
  file.type === JXL_TYPE || /\.jxl$/i.test(file.name);

export const withJxlType = (file: File) =>
  isJxlFile(file) && file.type !== JXL_TYPE
    ? new File([file], file.name, { type: JXL_TYPE })
    : file;

export const canPreviewImage = (file: File) =>
  file.type.startsWith("image/") && (canShowJxl || !isJxlFile(file));

export const isCroppedByServer = (file: File) =>
  file.type === "image/gif" || isJxlFile(file);

const startsWith = (bytes: Uint8Array, signature: number[]) =>
  signature.every((byte, index) => bytes[index] === byte);

const findCodestream = (bytes: Uint8Array) => {
  if (startsWith(bytes, CODESTREAM_SIGNATURE)) return bytes;
  if (!startsWith(bytes, CONTAINER_SIGNATURE)) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let offset = 0;
  while (offset + 8 <= bytes.length) {
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    let headerSize = 8;
    let size = view.getUint32(offset);
    if (size === 1) {
      if (offset + 16 > bytes.length) return null;
      headerSize = 16;
      size = Number(view.getBigUint64(offset + 8));
    } else if (size === 0) size = bytes.length - offset;

    if (size < headerSize) return null;
    const content = bytes.subarray(offset + headerSize, offset + size);
    if (type === "jxlc") return content;
    if (type === "jxlp") return content.subarray(4);
    offset += size;
  }
  return null;
};

export const isAnimatedJxl = (bytes: Uint8Array) => {
  const codestream = findCodestream(bytes);
  if (!codestream) return false;

  let position = CODESTREAM_SIGNATURE.length * 8;
  const readBits = (count: number) => {
    let value = 0;
    for (let i = 0; i < count; i++) {
      const byte = codestream[position >> 3] ?? 0;
      value += ((byte >> (position & 7)) & 1) * 2 ** i;
      position++;
    }
    return value;
  };
  const skipSize = () => {
    const isSmall = readBits(1) === 1;
    const skipSide = () => readBits(isSmall ? 5 : SIZE_BITS[readBits(2)]);
    skipSide();
    const aspectRatio = readBits(3);
    if (aspectRatio === 0) skipSide();
  };

  skipSize();
  const usesDefaults = readBits(1) === 1;
  if (usesDefaults) return false;
  const hasExtraFields = readBits(1) === 1;
  if (!hasExtraFields) return false;
  readBits(3);
  const hasIntrinsicSize = readBits(1) === 1;
  if (hasIntrinsicSize) skipSize();
  const hasPreview = readBits(1) === 1;
  if (hasPreview) return false;
  return readBits(1) === 1;
};

export const isAnimatedUpload = async (file: File) =>
  file.type === "image/gif" ||
  (isJxlFile(file) && isAnimatedJxl(new Uint8Array(await file.arrayBuffer())));
