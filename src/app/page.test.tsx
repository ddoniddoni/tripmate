import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/features/auth/model/get-authenticated-user", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));

import HomePage from "@/app/page";
import { LandingPage } from "@/features/landing/ui/landing-page";

describe("HomePage", () => {
  beforeEach(() => {
    mocks.getAuthenticatedUser.mockReset();
    mocks.redirect.mockClear();
  });

  it("shows the landing page to visitors who are not signed in", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue(null);

    const page = await HomePage();

    expect(page.type).toBe(LandingPage);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("sends signed-in travelers straight to their trips", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue({
      email: "traveler@example.com",
      id: "user-1",
    });

    await expect(HomePage()).rejects.toThrow("NEXT_REDIRECT:/trips");
    expect(mocks.redirect).toHaveBeenCalledWith("/trips");
  });
});
