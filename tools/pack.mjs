import fs from "node:fs";
const assets = {};
const lines = JSON.parse(fs.readFileSync("src/lines.json"));
// Package only this release’s script, including optional read-aloud cues.
for (const file of fs.readdirSync("public", { recursive: true })) {
  if (file.endsWith(".mp3") && !Object.hasOwn(lines, file.slice(4, -4)))
    continue;
  if (!file.endsWith("webp") && !file.endsWith("mp3")) continue;
  assets[file] =
    "data:" +
    (file.endsWith("webp") ? "image/webp" : "audio/mpeg") +
    ";base64," +
    fs.readFileSync("public/" + file).toString("base64");
}
for (const key of Object.keys(lines)) {
  if (!assets["snd/" + key + ".mp3"])
    throw new Error("Missing voice file " + key);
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
