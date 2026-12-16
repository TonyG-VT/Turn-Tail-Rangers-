// Start on Play so the hoofbeats, paws and score share the same clock.
// The extra paw detail ends at the last step, well before a guide replay.
export const openingCues = [
  { at: 0, file: "opening/music.mp3", channel: "music" },
  { at: 0, file: "opening/effects.mp3", channel: "effects" },
  { at: 0, file: "opening/paws.mp3", channel: "effects", until: 5.28 },
] as const;
