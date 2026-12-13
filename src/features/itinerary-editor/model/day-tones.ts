/**
 * Each trip day keeps one color across the day list, the timeline and the map, so a stop's
 * day is recognizable at a glance. Blue is left out on purpose: the editor reserves it for
 * other people's presence.
 *
 * Every color keeps at least 4.5:1 contrast with the white stop letter and at least 3:1
 * against the dark theme background.
 */
export const dayTones = [
  { name: "rose", color: "#e00b41" },
  { name: "teal", color: "#0b7a6e" },
  { name: "amber", color: "#b45309" },
  { name: "plum", color: "#a04bb6" },
  { name: "olive", color: "#4f7a12" },
  { name: "cocoa", color: "#94603f" },
] as const;

export type DayTone = (typeof dayTones)[number];

/** Trips longer than the palette start again from the first color. */
export function getDayTone(dayIndex: number): DayTone {
  const paletteIndex =
    ((Math.trunc(dayIndex) % dayTones.length) + dayTones.length) % dayTones.length;

  return dayTones[paletteIndex] ?? dayTones[0];
}
