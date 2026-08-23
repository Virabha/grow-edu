import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const REPO_ROOT = join(__dirname, "..", "..", "..");
const LEARNER = join(REPO_ROOT, "frontend", "learner");
const ADMIN = join(REPO_ROOT, "frontend", "admin");

function read(path: string): string {
  return readFileSync(path, "utf8");
}

describe("pwa boundary", () => {
  it("the repository layout this guard depends on is present", () => {
    expect(existsSync(LEARNER)).toBe(true);
    expect(existsSync(ADMIN)).toBe(true);
  });

  describe("the learner app is installable", () => {
    it("ships a manifest with the fields a browser requires to offer installation", () => {
      const manifest = JSON.parse(
        read(join(LEARNER, "public", "manifest.json")),
      );

      expect(typeof manifest.name).toBe("string");
      expect(manifest.name.length).toBeGreaterThan(0);
      expect(typeof manifest.short_name).toBe("string");
      expect(manifest.start_url).toBeTruthy();
      expect(manifest.display).toBe("standalone");

      const sizes = (manifest.icons ?? []).map(
        (icon: { sizes: string }) => icon.sizes,
      );
      expect(sizes).toContain("192x192");
      expect(sizes).toContain("512x512");
    });

    it("links that manifest from the document head", () => {
      const layout = read(join(LEARNER, "src", "app", "layout.tsx"));
      expect(layout).toMatch(/rel="manifest"/);
    });

    it("registers a service worker at the root scope", () => {
      const register = read(
        join(
          LEARNER,
          "src",
          "components",
          "providers",
          "service-worker-register.tsx",
        ),
      );
      expect(register).toMatch(/navigator\.serviceWorker\.register\(/);
      expect(register).toMatch(/scope:\s*"\/"/);

      const layout = read(join(LEARNER, "src", "app", "layout.tsx"));
      expect(layout).toMatch(/<ServiceWorkerRegister\s*\/>/);
    });

    it("ships the worker and the offline fallback it names", () => {
      expect(existsSync(join(LEARNER, "public", "sw.js"))).toBe(true);
      expect(existsSync(join(LEARNER, "public", "offline.html"))).toBe(true);
    });
  });

  describe("the admin app is not installable", () => {
    it("ships no manifest file", () => {
      expect(existsSync(join(ADMIN, "public", "manifest.json"))).toBe(false);
    });

    it("links no manifest from the document head", () => {
      const layout = read(join(ADMIN, "src", "app", "layout.tsx"));
      expect(layout).not.toMatch(/rel="manifest"/);
    });

    it("ships no service worker and registers none", () => {
      expect(existsSync(join(ADMIN, "public", "sw.js"))).toBe(false);

      const layout = read(join(ADMIN, "src", "app", "layout.tsx"));
      expect(layout).not.toMatch(/serviceWorker/);
    });
  });

  describe("no video is cached for offline playback by any path", () => {
    const worker = () => read(join(LEARNER, "public", "sw.js"));

    it("refuses requests the browser labels as media", () => {
      const source = worker();
      expect(source).toMatch(/request\.destination === "video"/);
      expect(source).toMatch(/request\.destination === "audio"/);
    });

    it("refuses the content-network hosts video is served from", () => {
      const source = worker();
      for (const host of [
        "mediadelivery",
        "b-cdn",
        "bunny",
        "bunnycdn",
      ]) {
        expect(source).toContain(host);
      }
    });

    it("refuses streaming and container extensions", () => {
      const source = worker();
      for (const extension of ["m3u8", "mpd", "ts", "m4s", "mp4", "webm"]) {
        expect(source).toContain(extension);
      }
    });

    it("refuses ranged requests, which is how media is fetched", () => {
      const source = worker();
      expect(source).toMatch(/headers\.has\("range"\)/);
    });

    it("caches only an explicit allowlist that names no media directory", () => {
      const source = worker();
      expect(source).toMatch(/isCacheableContent/);
      expect(source).toMatch(/_next\/static\//);
      expect(source).not.toMatch(/"\/videos\//);
      expect(source).not.toMatch(/"\/media\//);
    });
  });

  describe("authenticated data does not outlive the session", () => {
    it("the worker never caches API responses", () => {
      const source = read(join(LEARNER, "public", "sw.js"));
      expect(source).toMatch(/pathname\.startsWith\("\/api\/"\)/);
    });

    it("offline data is persisted under a key the sign-out path clears", () => {
      const provider = read(
        join(LEARNER, "src", "components", "providers", "query-provider.tsx"),
      );
      const keyMatch = provider.match(
        /OFFLINE_CACHE_KEY\s*=\s*"([^"]+)"/,
      );
      expect(keyMatch).not.toBeNull();

      const key = keyMatch === null ? "" : keyMatch[1];
      const store = read(
        join(LEARNER, "src", "lib", "store", "auth-store.ts"),
      );
      expect(store).toContain(`localStorage.removeItem("${key}")`);
    });

    it("only an allowlist of query keys is persisted", () => {
      const provider = read(
        join(LEARNER, "src", "components", "providers", "query-provider.tsx"),
      );
      expect(provider).toMatch(/shouldDehydrateQuery/);
      expect(provider).toMatch(/OFFLINE_QUERY_PREFIXES/);
      expect(provider).toMatch(/isOfflineSafe\(query\.queryKey\)/);
    });
  });
});
