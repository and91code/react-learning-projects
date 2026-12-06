import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";

const WebAppManifestSchema = z.object({
  name: z.string().min(1),
  short_name: z.string().min(1),
  start_url: z.string().min(1),
  display: z.enum(["fullscreen", "standalone", "minimal-ui", "window-controls-overlay"]),
  icons: z.array(
    z.object({
      src: z.string().startsWith("/"),
      sizes: z.string(),
      type: z.string(),
      purpose: z.string(),
    }),
  ),
});

describe("PWA manifest", () => {
  it("provides install metadata and valid 192px and 512px PNG icons", async () => {
    const manifest = WebAppManifestSchema.parse(
      JSON.parse(
        await readFile(resolve(process.cwd(), "public/manifest.webmanifest"), "utf8"),
      ),
    );

    expect(manifest.name).toBe("Treino ABC Pro");
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");

    for (const size of [192, 512]) {
      const icon = manifest.icons.find(
        (candidate) =>
          candidate.type === "image/png" &&
          candidate.sizes === `${size}x${size}`,
      );
      expect(icon).toBeDefined();
      if (!icon) throw new Error(`Missing ${size}px PWA icon.`);

      const bytes = await readFile(
        resolve(process.cwd(), "public", icon.src.slice(1)),
      );
      expect(bytes.subarray(0, 8)).toEqual(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      );
      expect(bytes.readUInt32BE(16)).toBe(size);
      expect(bytes.readUInt32BE(20)).toBe(size);
    }
  });
});
