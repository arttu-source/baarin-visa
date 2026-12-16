import { describe, expect, it, vi } from "vitest";

describe("audio mixer", () => {
  it("disposes the previous mixer when the module is loaded again", async () => {
    const first = (await import("@/lib/audioManager")).audio;
    const dispose = vi.spyOn(first, "dispose");
    vi.resetModules();
    const second = (await import("@/lib/audioManager")).audio;
    expect(second).not.toBe(first);
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it("can be disposed before it ever started", async () => {
    const { AudioManager } = await import("@/lib/audioManager");
    const mixer = new AudioManager();
    expect(() => mixer.dispose()).not.toThrow();
    expect(() => mixer.dispose()).not.toThrow();
  });
});
