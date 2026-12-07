import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, ".vitepress", "dist");
const PUBLIC = path.join(ROOT, "public");

if (!fs.existsSync(DIST)) {
  console.error("Missing dist — run vitepress build first");
  process.exit(1);
}

function copyDir(srcDir, destDir, relPrefix = "") {
  fs.mkdirSync(destDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, ent.name);
    const dest = path.join(destDir, ent.name);
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      copyDir(src, dest, rel);
    } else if (ent.isFile()) {
      fs.copyFileSync(src, dest);
      console.log("copied public/", rel);
    }
  }
}

copyDir(PUBLIC, DIST);
