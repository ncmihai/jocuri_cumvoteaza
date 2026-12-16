import { describe, expect, it } from "vitest";
import { DEFAULT_MILIONAR_ASSETS } from "./assets";

describe("milionar assets", () => {
  it("exports all five assets as valid base64 WebP data URIs within budget", () => {
    const entries = Object.entries(DEFAULT_MILIONAR_ASSETS);
    expect(entries).toHaveLength(5);
    let totalBytes = 0;
    for (const [key, uri] of entries) {
      expect(uri, key).toMatch(/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/);
      const bytes = Buffer.from(uri.slice("data:image/webp;base64,".length), "base64");
      expect(bytes.subarray(0, 4).toString("ascii"), `${key} RIFF header`).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString("ascii"), `${key} WEBP header`).toBe("WEBP");
      totalBytes += bytes.length;
    }
    expect(totalBytes).toBeLessThan(180 * 1024);
  });
});
