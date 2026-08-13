import "./load-env";
import fs from "node:fs";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=([^\r\n]*)\r?$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function main() {
  const page = (await cloudinary.api.resources({
    type: "authenticated",
    prefix: "media-vault/",
    max_results: 500,
  })) as { resources: unknown[] };
  console.log(`assets under media-vault/: ${page.resources.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});