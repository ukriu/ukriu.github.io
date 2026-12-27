// Read the picture comment from the Opus tags packet, which may span Ogg pages.
function readOpusArtwork(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = new TextDecoder();
  let offset = 0;
  let packet = [];
  while (offset + 27 <= bytes.length) {
    if (text.decode(bytes.subarray(offset, offset + 4)) !== "OggS") throw new Error("Invalid Ogg page");
    const segments = bytes[offset + 26];
    if (offset + 27 + segments > bytes.length) return null;
    let body = offset + 27 + segments;
    for (let i = 0; i < segments; i++) {
      const size = bytes[offset + 27 + i];
      if (body + size > bytes.length) return null;
      packet.push(...bytes.subarray(body, body + size));
      body += size;
      if (size === 255) continue;
      const data = Uint8Array.from(packet);
      packet = [];
      if (text.decode(data.subarray(0, 8)) !== "OpusTags") continue;
      const tags = new DataView(data.buffer);
      let position = 12 + tags.getUint32(8, true);
      const count = tags.getUint32(position, true);
      position += 4;
      for (let n = 0; n < count; n++) {
        const length = tags.getUint32(position, true);
        position += 4;
        const comment = text.decode(data.subarray(position, position + length));
        position += length;
        if (!comment.toUpperCase().startsWith("METADATA_BLOCK_PICTURE=")) continue;
        const picture = Uint8Array.from(atob(comment.slice(comment.indexOf("=") + 1)), c => c.charCodeAt(0));
        const header = new DataView(picture.buffer);
        const mimeLength = header.getUint32(4);
        const mime = text.decode(picture.subarray(8, 8 + mimeLength));
        const descriptionLength = header.getUint32(8 + mimeLength);
        const dimensions = 12 + mimeLength + descriptionLength;
        const width = header.getUint32(dimensions);
        const height = header.getUint32(dimensions + 4);
        const imageLength = header.getUint32(dimensions + 16);
        const image = picture.subarray(dimensions + 20, dimensions + 20 + imageLength);
        if (!["image/jpeg", "image/png", "image/webp"].includes(mime) || image.length !== imageLength) throw new Error("Invalid cover image");
        let binary = "";
        for (const byte of image) binary += String.fromCharCode(byte);
        return { src: "data:" + mime + ";base64," + btoa(binary), type: mime, sizes: width + "x" + height };
      }
      throw new Error("No embedded cover image");
    }
    offset = body;
  }
  return null;
}

async function loadOpusArtwork(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load track artwork");
  const reader = response.body.getReader();
  let bytes = new Uint8Array();
  try {
    while (bytes.length < 2 * 1024 * 1024) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const combined = new Uint8Array(bytes.length + chunk.value.length);
      combined.set(bytes);
      combined.set(chunk.value, bytes.length);
      bytes = combined;
      const artwork = readOpusArtwork(bytes);
      if (artwork) return artwork;
    }
    throw new Error("Embedded artwork could not be read");
  } finally {
    await reader.cancel();
  }
}
