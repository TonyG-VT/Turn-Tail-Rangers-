import { crew, valley } from "./valley.ts";
import { type Book, keys } from "./fieldBook.ts";

// A friend earned farther down the valley can solve each earlier rescue.
export type Call = {
  at: number;
  helper: string;
  baby: string;
  trouble: string;
  action: string;
  reunion: string;
};
export const calls: Call[] = [
  {
    at: 0,
    helper: "f18",
    baby: "bird",
    trouble:
      "A chick fell into the stream. Puddle can float it back to shore in a bubble.",
    action: "Blow a bubble",
    reunion: "Tess found the nest. The chick is warm and dry again!",
  },
  {
    at: 1,
    helper: "f23",
    baby: "bun",
    trouble:
      "A baby bunny is hiding in the reeds. Buzz can tickle its nose with a little pollen.",
    action: "Shake out the pollen",
    reunion: "Achoo! Pip heard that sneeze all the way across the pond.",
  },
  {
    at: 3,
    helper: "f19",
    baby: "fox",
    trouble:
      "The fox cub can’t see through all that straw. Mica can shine a light through it.",
    action: "Light the way",
    reunion: "Gus helped the cub find its den behind the haystack.",
  },
  {
    at: 5,
    helper: "f20",
    baby: "pup",
    trouble: "That puppy stepped in sticky dough! Lilydrop can wash it off.",
    action: "Rinse those paws",
    reunion: "Nell dried the puppy’s paws. No more dough on the floor!",
  },
  {
    at: 7,
    helper: "f21",
    baby: "turtle",
    trouble:
      "A little turtle is drifting away. Frostnip can freeze a path across the water.",
    action: "Make an ice path",
    reunion: "Otto tucked the little turtle into a warm blanket.",
  },
  {
    at: 10,
    helper: "f22",
    baby: "f23",
    trouble:
      "That little bee is caught in a coil. Orbis can turn the rings to set it free.",
    action: "Unwind the coil",
    reunion: "Mara covered the coils. The bees can fly past safely now.",
  },
];
export function rescueHint(call: Call) {
  const source = valley.find((v) => v.join === call.helper)!;
  return (
    "Meet " +
    crew[call.helper][0] +
    " in " +
    source.area +
    ", then come back here."
  );
}
// Review previous difficulties first, then the least recently visited lessons.
// Adjacent tasks are from different lessons whenever the player's history allows it.
export function dispatch(book: Book, now = Date.now()) {
  const codes = Object.keys(book).filter(
    (k) => keys[k] && book[k]?.rows.length,
  );
  const rank = (k: string) =>
    book[k].due <= now ? 0 : book[k].rows.at(-1)?.ind ? 2 : 1;
  codes.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      book[a].due - book[b].due ||
      book[a].rows.at(-1)!.at - book[b].rows.at(-1)!.at,
  );
  const result: string[] = [];
  for (const key of codes)
    if (
      !result.some((r) => keys[r].lesson === keys[key].lesson) &&
      result.length < 3
    )
      result.push(key);
  for (const key of codes)
    if (result.length < 3 && !result.includes(key)) result.push(key);
  return result;
}
