import { describe, expect, it } from "vitest";

import { demoPlaceSearchAdapter } from "@/features/demo/api/demo-place-search-adapter";

describe("demoPlaceSearchAdapter", () => {
  it("finds synthetic places by name, address, or category", async () => {
    await expect(demoPlaceSearchAdapter.search(" 협재 ")).resolves.toMatchObject([
      { name: "협재해수욕장" },
    ]);
    await expect(demoPlaceSearchAdapter.search("카페")).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "오설록 티 뮤지엄" })]),
    );
  });

  it("returns no results for blank or unmatched queries", async () => {
    await expect(demoPlaceSearchAdapter.search(" ")).resolves.toEqual([]);
    await expect(demoPlaceSearchAdapter.search("없는 장소")).resolves.toEqual([]);
  });

  it("honors an aborted search", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      demoPlaceSearchAdapter.search("제주", { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
