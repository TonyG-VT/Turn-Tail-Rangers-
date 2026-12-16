import fs from "node:fs";
import { packedAudio } from "./packed-audio.mjs";

const lines = JSON.parse(fs.readFileSync("src/lines.json"));
const assets = packedAudio(lines, JSON.parse(fs.readFileSync("src/longwayLines.json")));
for (const file of fs.readdirSync("public", { recursive: true })) {
  if (!file.endsWith(".webp")) continue;
  assets[file] =
    "data:image/webp;base64," + fs.readFileSync("public/" + file, "base64");
}
const html = fs
  .readFileSync("dist/index.html", "utf8")
  .replace(
    /<link[^>]*href="([^"]+\.css)"[^>]*>/g,
    (_, path) =>
      "<style>" + fs.readFileSync("dist/" + path, "utf8") + "</style>",
  )
  .replace(
    /<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/g,
    (_, path) =>
      "<script>window.RANGER=" +
      JSON.stringify(assets) +
      '</script><script type="module">' +
      fs
        .readFileSync("dist/" + path, "utf8")
        .replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
fs.mkdirSync("release", { recursive: true });
const notices = fs.readFileSync("NOTICES.txt", "utf8").replaceAll("--", "—");
fs.writeFileSync(
  "release/Turntail Rangers.html",
  html + "\n<!--" + notices + "-->",
);
console.log("Standalone bundle", Math.round(html.length / 1024), "KB");
