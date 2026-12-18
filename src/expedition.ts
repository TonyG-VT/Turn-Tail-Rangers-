import type { Run } from "./journey";
import { growthBonus, type Growth } from "./growth.ts";
import type { Rail } from "./rail";
import type { Clash, Mate } from "./mining";
import type { RecordRow, Work } from "./academy";
export type Place = {
  name: string;
  ground: string;
  limits: number[];
  doors: [string, number, number][];
  locals: [string, string, number, number][];
};
export const places: Record<string, Place> = {};
function place(
  id: string,
  name: string,
  limits: number[],
  doors: Place["doors"],
  locals: Place["locals"] = [],
  ground = id,
) {
  places[id] = { name, ground, limits, doors, locals };
}
place(
  "square",
  "Millbrook Village",
  [232, 498, 1245, 817],
  [
    ["market", 235, 775],
    ["bakery", 514, 518],
    ["lodge", 1060, 557],
  ],
  [["nell", "Nell", 728, 603]],
  "village",
);
place(
  "market",
  "Millbrook Market",
  [142, 512, 1380, 899],
  [
    ["shop", 418, 520],
    ["workshop", 785, 524],
    ["sanctuary", 1200, 520],
    ["square", 160, 700],
    ["orchard", 1360, 678],
    ["pier", 840, 880],
  ],
  [
    ["tilly", "Tilly", 544, 670],
    ["mara", "Mara", 1090, 739],
  ],
);
place(
  "orchard",
  "Apple Tree Lane",
  [160, 394, 1390, 817],
  [
    ["market", 195, 627],
    ["green", 1330, 480],
    ["roof", 979, 402],
  ],
  [
    ["bird", "Whistle", 460, 490],
    ["basket", "Pick apples", 840, 685],
  ],
);
place(
  "pier",
  "Willow Docks",
  [615, 427, 1140, 944],
  [
    ["market", 800, 890],
    ["east", 996, 454],
  ],
  [["reed", "Reed", 760, 570]],
);
place(
  "green",
  "Practice Green",
  [209, 405, 1308, 823],
  [
    ["orchard", 230, 649],
    ["lodge", 1190, 438],
  ],
  [
    ["pip", "Pip", 700, 559],
    ["bison", "Rumble", 944, 600],
  ],
);
place(
  "roof",
  "The Rooftop Club",
  [329, 417, 1216, 797],
  [
    ["orchard", 579, 765],
    ["bakery", 1150, 554],
  ],
  [["chest", "Open the chest", 720, 527]],
);
place(
  "bakery",
  "Nell’s Bakery",
  [249, 492, 1257, 866],
  [
    ["square", 600, 848],
    ["market", 1160, 705],
    ["roof", 320, 535],
  ],
  [
    ["nell", "Nell", 786, 642],
    ["basket", "Breakfast orders", 491, 694],
  ],
);
place(
  "shop",
  "General Store",
  [335, 467, 1200, 875],
  [["market", 758, 846]],
  [
    ["tilly", "Shop", 631, 600],
    ["bag", "Take a delivery", 1064, 623],
  ],
);
place(
  "workshop",
  "Mara’s Workshop",
  [340, 440, 1194, 870],
  [["market", 809, 847]],
  [
    ["mara", "Mara", 623, 555],
    ["glove", "Workbench", 1049, 642],
  ],
);
place(
  "sanctuary",
  "Creature Sanctuary",
  [275, 461, 1188, 870],
  [["market", 710, 841]],
  [
    ["juniper", "Juniper", 786, 578],
    ["bun", "Dandelion", 423, 669],
    ["pup", "Play fetch", 1086, 715],
  ],
);
place(
  "east",
  "Eastbank Station",
  [275, 472, 1321, 718],
  [
    ["pier", 543, 709],
    ["station", 383, 487],
    ["hall", 880, 484],
    ["mine", 1272, 481],
  ],
  [
    ["otto", "Otto", 660, 551],
    ["tess", "Tess", 1050, 640],
  ],
);
place(
  "station",
  "Eastbank Ticket Hall",
  [301, 516, 1250, 880],
  [["east", 739, 843]],
  [
    ["otto", "Otto", 474, 634],
    ["cart", "Ride the railway", 1050, 693],
  ],
);
place(
  "hall",
  "Miners’ Hall",
  [360, 437, 1213, 881],
  [["east", 761, 849]],
  [
    ["tess", "Tess", 605, 538],
    ["mara", "Mara", 968, 608],
  ],
);
place(
  "mine",
  "Crystal Cavern",
  [185, 460, 1347, 820],
  [
    ["east", 314, 777],
    ["repair", 1268, 491],
    ["yard", 788, 478],
  ],
  [
    ["tess", "Tess", 555, 622],
    ["cart", "Ride the railway", 1051, 707],
  ],
);
place(
  "repair",
  "Hidden Workshop",
  [280, 499, 1273, 847],
  [
    ["mine", 362, 799],
    ["yard", 1173, 730],
  ],
  [
    ["claw", "Copperclaw", 557, 627],
    ["mara", "Mara", 880, 584],
    ["lever", "Use the lever", 1081, 541],
  ],
);
place(
  "yard",
  "The Sorting Yard",
  [186, 488, 1313, 834],
  [
    ["repair", 247, 700],
    ["river", 1220, 600],
  ],
  [
    ["cart", "Ride the railway", 755, 687],
    ["clatter", "Clatter", 987, 519],
  ],
);
place(
  "river",
  "The Rescue Landing",
  [285, 507, 1278, 856],
  [
    ["yard", 364, 743],
    ["vault", 1178, 613],
    ["forge", 764, 535],
  ],
  [
    ["tess", "Tess", 560, 595],
    ["cart", "Ride the railway", 921, 753],
  ],
);
place(
  "forge",
  "The Foreman’s Hall",
  [302, 461, 1247, 831],
  [
    ["river", 408, 788],
    ["forest", 778, 468],
  ],
  [["foreman", "The Foreman", 942, 649]],
);
place(
  "vault",
  "The Secret Vault",
  [199, 537, 1312, 852],
  [["river", 768, 806]],
  [["treasure", "Open the treasure", 718, 600]],
);
place(
  "forest",
  "Bramblewood Trail",
  [198, 479, 1353, 858],
  [
    ["east", 404, 816],
    ["market", 1253, 720],
  ],
  [
    ["bird", "Whistle", 989, 518],
    ["tess", "Tess", 596, 606],
  ],
);
// B10 dialog text identifies old saves. New captions are keyed by the route.
export const stops = [
  [
    "east",
    "otto",
    "Talk to Otto",
    "Look out! That cart’s got no driver! Can you pull the lever before it rolls into the river?",
    "stop",
  ],
  [
    "east",
    "lever",
    "Pull the brake",
    "You stopped it! But more carts keep coming out of the mine. Tess saw what happened.",
    "next",
  ],
  [
    "east",
    "tess",
    "Go to Tess",
    "My dad’s down in the mine. The lift stopped working. Can we get to him by rail?",
    "next",
  ],
  [
    "station",
    "otto",
    "Meet Otto in the ticket hall",
    "You can take my cart. Let’s load the crystals that power it. Each cart holds ten.",
    "load2",
  ],
  [
    "station",
    "cart",
    "Ride the Training Loop",
    "The cart moves on its own. Choose a track with the arrows. Hold the brake to slow down.",
    "ride0",
  ],
  [
    "mine",
    "tess",
    "Check the load with Tess",
    "We need to get that lift moving. Help me fill the carts with crystals.",
    "load2",
  ],
  [
    "mine",
    "cart",
    "Follow the crab",
    "Did you see that crab take a wheel off our spare cart? Let’s follow him!",
    "ride1",
  ],
  [
    "repair",
    "claw",
    "Find Copperclaw",
    "He’s trying to get his family out! The gate is stuck. Try the lever by the wall.",
    "next",
  ],
  [
    "repair",
    "lever",
    "Try the gate lever",
    "The lever needs power. The machine takes full carts of ten.",
    "load3",
  ],
  [
    "repair",
    "lever",
    "Pull the lever again",
    "The little ones are safe! Copperclaw wants to come with us. He can pull armor off machines.",
    "recruit",
  ],
  [
    "repair",
    "mara",
    "Take the wheel to Mara",
    "He brought our wheel back! I’ve put a magnet in your glove. Try it on the switch over there.",
    "magnet",
  ],
  [
    "repair",
    "switch",
    "Pull the track switch",
    "The track has swung into place. Now the cart can get through!",
    "next",
  ],
  [
    "repair",
    "cart",
    "Ride through Broken Junction",
    "Watch for gates. Use your glove to lift them while you ride.",
    "ride2",
  ],
  [
    "yard",
    "clatter",
    "Find Clatter",
    "That’s Clatter. He’s chasing every cart out of the yard. Let’s lure him away from the workers.",
    "next",
  ],
  [
    "yard",
    "cart",
    "Lead Clatter down the side track",
    "Get in the cart! We can lead him down the side track.",
    "ride3",
  ],
  [
    "yard",
    "clatter",
    "Stop Clatter",
    "Here he comes! Copperclaw can pull off his armor. You can also use your mirror when he charges.",
    "fight0",
  ],
  [
    "yard",
    "cart",
    "Pack the crystals for the express",
    "The express train needs a load of crystals. Check the order before we set off.",
    "load4",
  ],
  [
    "yard",
    "cart",
    "Ride the Underground Express",
    "The express track leads to the river. Look for a treasure chest at the fork.",
    "ride4",
  ],
  [
    "river",
    "tess",
    "Bring the crystals to Tess",
    "We’re stuck on this side! Can you load the crystals to power the rescue lift?",
    "load4",
  ],
  [
    "river",
    "lever",
    "Pull the lift handle",
    "You got us out! That big machine keeps sending out empty carts. Let’s stop it before anyone else gets stuck.",
    "rescue",
  ],
  [
    "river",
    "cart",
    "Load the Foreman’s order",
    "The Foreman runs the railway. If we deliver the order he’s waiting for, we can get inside.",
    "load5",
  ],
  [
    "river",
    "cart",
    "Deliver the order",
    "Get those crystals to the sorting machine. I’ll take the miners back to Tess.",
    "ride5",
  ],
  [
    "forge",
    "foreman",
    "Stop the Foreman",
    "The Foreman’s blocking the controls. The left arm hits you. The right arm repairs his armor. Which one will you stop first?",
    "fight1",
  ],
  [
    "forge",
    "switch",
    "Turn off the machine",
    "The carts have stopped! That old delivery slip has the same mark we saw at the bridge. Who started the railway?",
    "ending",
  ],
  [
    "forest",
    "tess",
    "Meet Tess on the forest path",
    "Dad’s home! He found this railway pass for you. Look, the birds are carrying letters into the forest!",
    "pass",
  ],
  [
    "forest",
    "bird",
    "Follow Whistle",
    "Whistle dropped a letter from Bramblewood. We’ll need to find the other birds. For now, the railway’s yours to explore.",
    "finish",
  ],
] as const;
export const jobs = [
  [
    "Where Did My Boots Go?",
    "green",
    "pip",
    "Pip",
    "Something ran off with my boots! Can you follow the muddy tracks to the orchard?",
    "orchard",
    "berry",
    "You found my boots! I’ve got an extra pair for you. Now you can run faster.",
    -1,
  ],
  [
    "Crumb’s Favorite Stick",
    "sanctuary",
    "pup",
    "Crumb",
    "Crumb keeps looking toward the docks. Can you find his stick by the river?",
    "pier",
    "pup",
    "There it is! Take Crumb to the sanctuary to play fetch.",
    -1,
  ],
  [
    "The Rooftop Club",
    "orchard",
    "bird",
    "Whistle",
    "Whistle’s trying to show you something. Follow her up the ladder by the apple tree.",
    "roof",
    "chest",
    "You found the rooftop club! You can take the shortcut down to the bakery.",
    -1,
  ],
  [
    "Dandelion’s New Home",
    "sanctuary",
    "juniper",
    "Juniper",
    "Dandelion needs a soft bed. Will you pick some leaves from the orchard?",
    "orchard",
    "bun",
    "That looks cozy! Come back to the sanctuary whenever your friends need a rest.",
    -1,
  ],
  [
    "Somebody’s Following Me",
    "market",
    "tilly",
    "Tilly",
    "Something keeps following me around the market. Can you see what it is?",
    "orchard",
    "bird",
    "It’s Whistle! She can help us find hidden things in the village.",
    -1,
  ],
  [
    "Pip Wants a Rematch",
    "green",
    "bison",
    "Pip",
    "Rumble learned a new move. Meet us at the Lodge if you want to try it out.",
    "lodge",
    "pip",
    "You earned a training ribbon! We can practice here whenever you like.",
    -1,
  ],
  [
    "Nell’s Busy Morning",
    "bakery",
    "nell",
    "Nell",
    "I’ve got orders for the miners’ breakfast. Can you help me pack the rolls?",
    "bakery",
    "basket",
    "Breakfast is ready! Take this snack for the road.",
    1,
  ],
  [
    "The Empty Lanterns",
    "pier",
    "reed",
    "Reed",
    "The path gets dark by the river. Will you fill the lanterns with sparks?",
    "pier",
    "crystal",
    "Now the path stays lit. Look for a chest by the water.",
    0,
  ],
  [
    "Too Many Parcels",
    "shop",
    "bag",
    "Tilly",
    "I need to deliver these parcels to the workshop. Can you pack them for me?",
    "workshop",
    "bag",
    "My bag’s much lighter now! You can keep the spare pack.",
    2,
  ],
  [
    "The Missing Crystal",
    "hall",
    "tess",
    "Tess",
    "The number on this delivery doesn’t look right. Can you check the cargo at the station?",
    "station",
    "crystal",
    "You found the missing crystals! Otto left a box of spare parts for you.",
    4,
  ],
  [
    "The Crooked Stall",
    "market",
    "mara",
    "Mara",
    "One leg of my stall is too short. Can you find a piece of wood that fits?",
    "market",
    "base",
    "That fits perfectly. The shopkeeper’s giving you a discount.",
    -2,
  ],
  [
    "The Sleepy Stationmaster",
    "hall",
    "mara",
    "Mara",
    "Otto sent a cart to the wrong platform. Help him figure out how many carts he needs.",
    "station",
    "cart",
    "Everything’s back on track. You can run deliveries for Otto now.",
    3,
  ],
] as const;
export type Notice = {
  person: string;
  art: string;
  words: string;
  action: string;
  button: string;
};
export type Expedition = {
  east?: import("./east/restore").EastProgress;
  receipts?: Record<string, number>;
  campaign?: import("./range").Campaign;
  version: 1;
  courier?: number;
  drafts?: Work[];
  demand?: number;
  view: string;
  map: string;
  x: number;
  y: number;
  step: number;
  dialog?: Notice;
  clash?: Clash;
  bossTrack?: import("./music").BrackTrack;
  ride?: Rail;
  work?: Work;
  book: RecordRow[];
  earned: string[];
  accepted: number[];
  side: number[];
  coins: number;
  xp: number;
  gems: number;
  bond: Partial<Record<Mate, number>>;
  pet: Mate;
  assist: boolean;
  slow: boolean;
  intro: number;
  cursor: number[];
  awards: number[];
  times: Record<string, number>;
  failures: number;
  prefix: number;
  badges: number[];
  review: number[];
  reviewAt: number[];
  style: string;
  next: string;
  activeJob?: number;
  before?: string;
  menu?: string;
  lesson?: number;
  returnMap?: string;
  streak: number;
  due?: number;
  road?: number;
  rest: number;
};
// The train carries the same party seen on the creek bank. Older saves
// have no growth choice and keep the starter's original walking frames.
export function trailParty(
  run: Growth & Pick<Run, "recruit">,
  { pet, map }: Pick<Expedition, "pet" | "map">,
  walking: boolean,
) {
  const grown = !!growthBonus(pet, run);
  return {
    art: grown
      ? "longway/" + pet
      : walking && pet !== "claw"
        ? "run" + pet
        : pet,
    size: grown ? 127 : pet === "bat" ? 104 : 92,
    grown,
    crumb:
      run.recruit && pet !== "pup" && (map === "east" || !!run.expedition?.east)
        ? walking
          ? "runpup"
          : "opening/smile"
        : undefined,
  };
}

export function createExpedition(pet: Mate): Expedition {
  return {
    version: 1,
    view: "",
    map: "market",
    x: 740,
    y: 735,
    step: 0,
    book: [],
    earned: [],
    accepted: [],
    side: [],
    coins: 10,
    xp: 0,
    gems: 0,
    bond: {},
    pet,
    assist: true,
    slow: false,
    intro: 0,
    cursor: [0, 0, 0, 0, 0, 0],
    awards: [],
    times: {},
    failures: 0,
    prefix: 0,
    badges: [],
    review: [],
    reviewAt: [],
    style: "",
    next: "",
    streak: 0,
    rest: 0,
  };
}
export function reward(s: Expedition, id: string, xp = 15, coins = 10) {
  if (s.earned.includes(id)) return false;
  s.earned.push(id);
  s.coins += coins;
  s.xp += xp;
  s.bond[s.pet] = (s.bond[s.pet] ?? 0) + Math.ceil(xp / 2);
  return true;
}
