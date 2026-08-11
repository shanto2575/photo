import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=([^\r\n]*)\r?$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}
