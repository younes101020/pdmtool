import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const dist = new URL("../dist/", import.meta.url);

describe("production PWA build", () => {
  it("includes the standalone manifest and required install icons", async () => {
    const manifest = JSON.parse(
      await readFile(new URL("manifest.webmanifest", dist), "utf8"),
    ) as {
      display: string;
      icons: Array<{ sizes: string; type: string }>;
    };
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
    for (const size of ["physiq-192.png", "physiq-512.png", "physiq-maskable-512.png"]) {
      expect((await readFile(new URL(`icons/${size}`, dist))).byteLength).toBeGreaterThan(100);
    }
  });

  it("precaches the offline page without a runtime cache for private API data", async () => {
    const worker = await readFile(new URL("sw.js", dist), "utf8");
    const offlinePage = await readFile(new URL("offline.html", dist), "utf8");
    expect(worker).toContain("offline.html");
    expect(offlinePage).toContain("Connexion nécessaire");
    expect(worker).not.toContain("/api/");
  });
});
