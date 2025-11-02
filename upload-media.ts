// upload-media.ts
// Bun + pinata-web3 example that uploads an image/video and metadata to Pinata.
// Usage: bun run upload-media.ts ./path/to/file.jpg "Title" "Description" "UploaderName"

import fs from "fs";
import path from "path";
import mime from "mime";
import { PinataSDK } from "pinata-web3";

// ---------- load .env (simple) ----------
try {
  const envRaw = await Bun.file(".env").text();
  for (const line of envRaw.split(/\r?\n/)) {
    const [k, ...v] = line.split("=");
    if (!k) continue;
    process.env[k.trim()] = v.join("=").trim();
  }
} catch (e) {
  // .env optional; rely on system env if not present
}

// ---------- simple arg parsing ----------
if (process.argv.length < 3) {
  console.error("Usage: bun run upload-media.ts <file-path> [title] [description] [uploader]");
  process.exit(1);
}

const filePath = process.argv[2];
const titleArg = process.argv[3] ?? path.basename(filePath);
const descriptionArg = process.argv[4] ?? "";
const uploaderArg = process.argv[5] ?? "anonymous";

// ---------- sanity checks ----------
if (!process.env.PINATA_JWT) {
  console.error("PINATA_JWT not set in .env or environment. Get it from your Pinata dashboard.");
  process.exit(1);
}
if (!fs.existsSync(filePath)) {
  console.error("File not found:", filePath);
  process.exit(1);
}

const pinata = new PinataSDK({
  pinataJwt: process.env.PINATA_JWT,
  // If you have a custom gateway, set GATEWAY_URL in .env
  pinataGateway: process.env.GATEWAY_URL ?? "https://gateway.pinata.cloud",
});

async function main() {
  console.log("Uploading file:", filePath);
  const fileBuffer = fs.readFileSync(filePath);
  const filename = path.basename(filePath);
  const type = mime.getType(filename) || "application/octet-stream";
  const isVideo = type.startsWith("video/");
  const isImage = type.startsWith("image/");

  // Bun supports the Web File constructor
  const file = new File([new Uint8Array(fileBuffer)], filename, { type });

  // Upload file to Pinata
  // The SDK returns an object with IpfsHash field (CID).
  let fileUpload;
  try {
    fileUpload = await pinata.upload.file(file);
  } catch (err) {
    console.error("Error uploading file to Pinata:", err);
    process.exit(1);
  }

  const mediaCID = fileUpload.IpfsHash;
  const mediaURI = `ipfs://${mediaCID}`;
  const gatewayUrl = (process.env.GATEWAY_URL ?? "https://gateway.pinata.cloud").replace(/\/$/, "");
  const httpUrl = `${gatewayUrl}/ipfs/${mediaCID}`;

  console.log("✅ Media pinned");
  console.log("CID:", mediaCID);
  console.log("ipfs uri:", mediaURI);
  console.log("gateway url:", httpUrl);

  // Build metadata following common NFT metadata conventions
  const metadata: Record<string, any> = {
    name: titleArg,
    description: descriptionArg,
    properties: {
      uploader: uploaderArg,
      originalFilename: filename,
      mimeType: type,
      uploadedAt: new Date().toISOString()
    }
  };

  // For images use "image", for videos use "animation_url"
  if (isImage) {
    metadata.image = mediaURI;
  } else if (isVideo) {
    metadata.animation_url = mediaURI;
    // for compatibility some marketplaces accept "image" as poster art; optionally set a thumbnail later
  } else {
    // fallback
    metadata.file = mediaURI;
  }

  // Pin metadata JSON
  let metaUpload;
  try {
    metaUpload = await pinata.upload.json(metadata);
  } catch (err) {
    console.error("Error pinning metadata JSON:", err);
    process.exit(1);
  }

  const metaCID = metaUpload.IpfsHash;
  const tokenURI = `ipfs://${metaCID}`;
  console.log("\n✅ Metadata pinned");
  console.log("Metadata CID:", metaCID);
  console.log("tokenURI:", tokenURI);
  console.log("\nResult object summaries:");
  console.log("fileUpload:", { IpfsHash: fileUpload.IpfsHash });
  console.log("metaUpload:", { IpfsHash: metaUpload.IpfsHash });

  // Done
  process.exit(0);
}

await main();
