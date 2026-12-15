// Both tracks start on Play. Their internal timing follows the 19-second scene.
// The recorded guide stays separate so the existing speaker can replay it.
export const openingCues = [
  { at: 0, file: "opening/effects.mp3", channel: "effects" },
  { at: 0, file: "opening/music.mp3", channel: "music" },
] as const;
