import { describe, expect, it } from "vitest";
import { listProviders, getProvider } from "@/providers";

describe("providers", () => {
  it("lists all providers including mock", () => {
    const list = listProviders();
    expect(list.map((p) => p.name)).toEqual(
      expect.arrayContaining([
        "MOCK",
        "VEO",
        "RUNWAY",
        "KLING",
        "PIXVERSE",
        "HAILUO",
        "PIKA",
        "LTX",
        "WAN",
      ])
    );
  });

  it("returns mock provider interface methods", async () => {
    const provider = getProvider("MOCK");
    expect(typeof provider.generateVideo).toBe("function");
    expect(typeof provider.generateImage).toBe("function");
    expect(typeof provider.getStatus).toBe("function");
    expect(typeof provider.cancelJob).toBe("function");
  });
});
