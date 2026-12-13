import { describe, expect, it } from "vitest";

import { dayTones, getDayTone } from "@/features/itinerary-editor/model/day-tones";

function getRelativeLuminance(hexColor: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hexColor.slice(start, start + 2), 16) / 255;

    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function getContrastRatio(first: string, second: string) {
  const [lighter, darker] = [getRelativeLuminance(first), getRelativeLuminance(second)].sort(
    (a, b) => b - a,
  );

  return (lighter + 0.05) / (darker + 0.05);
}

describe("getDayTone", () => {
  it("gives consecutive days different colors", () => {
    const colors = dayTones.map((_, index) => getDayTone(index).color);

    expect(new Set(colors).size).toBe(dayTones.length);
  });

  it("starts again from the first color after the palette runs out", () => {
    expect(getDayTone(dayTones.length)).toBe(dayTones[0]);
    expect(getDayTone(dayTones.length + 1)).toBe(dayTones[1]);
  });

  it("falls back to a palette color for unexpected indexes", () => {
    expect(dayTones).toContain(getDayTone(-1));
    expect(dayTones).toContain(getDayTone(2.5));
  });
});

describe("dayTones", () => {
  it.each(dayTones)("keeps the white stop letter readable on $name", ({ color }) => {
    expect(getContrastRatio(color, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it.each(dayTones)("stays visible on the dark theme background with $name", ({ color }) => {
    expect(getContrastRatio(color, "#171717")).toBeGreaterThanOrEqual(3);
  });
});
