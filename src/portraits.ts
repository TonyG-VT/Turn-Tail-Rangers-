import { farTail } from "./longwayCreek";
import { image } from "./sound";

// HTML cards need the same second flame as the moving canvas sprite.
let foxIcon: string | undefined;
export function prepareBlazetail(fox: HTMLImageElement) {
  const icon = document.createElement("canvas");
  icon.width = 190;
  icon.height = 128;
  const c = icon.getContext("2d")!;
  c.translate(116, 128);
  farTail(c, fox, 136, 128, 0);
  c.drawImage(fox, -68, -128, 136, 128);
  foxIcon = icon.toDataURL();
}

export function portrait(key: string) {
  return key === "longway/fox" && foxIcon ? foxIcon : image(key);
}
