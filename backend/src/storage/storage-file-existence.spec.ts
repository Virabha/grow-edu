import { StorageService } from "./storage.service";
import type { AppConfigService } from "../config";

const CONFIG = {
  bunnyStorageZoneName: "groedu",
  bunnyStorageApiKey: "test-key",
  bunnyCdnHostname: "groedu.b-cdn.net",
  bunnyStorageBaseUrl: undefined,
  bunnyStorageRegion: "sg",
} as unknown as AppConfigService;

function stubResponse(status: number) {
  return {
    status,
    ok: status >= 200 && status < 300,
    body: { cancel: jest.fn().mockResolvedValue(undefined) },
  } as unknown as Response;
}

describe("StorageService.checkFileExistence", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("derives the native storage host from the region", async () => {
    fetchMock.mockResolvedValue(stubResponse(206));
    const service = new StorageService(CONFIG);

    await service.checkFileExistence("documents/a.pdf");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://sg.storage.bunnycdn.com/groedu/documents/a.pdf",
    );
  });

  it("uses a ranged GET rather than HEAD, because Bunny 401s every HEAD", async () => {
    fetchMock.mockResolvedValue(stubResponse(206));
    const service = new StorageService(CONFIG);

    await service.checkFileExistence("documents/a.pdf");

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("GET");
    expect((init.headers as Record<string, string>).Range).toBe("bytes=0-0");
    expect((init.headers as Record<string, string>).AccessKey).toBe("test-key");
  });

  it.each([200, 206])("treats %i as exists", async (status) => {
    fetchMock.mockResolvedValue(stubResponse(status));
    const service = new StorageService(CONFIG);

    await expect(service.checkFileExistence("documents/a.pdf")).resolves.toBe(
      "exists",
    );
  });

  it("treats 404 as missing", async () => {
    fetchMock.mockResolvedValue(stubResponse(404));
    const service = new StorageService(CONFIG);

    await expect(service.checkFileExistence("scaffolds/gone.pdf")).resolves.toBe(
      "missing",
    );
  });

  it.each([401, 403, 429, 500, 503])(
    "treats %i as unknown, never as missing",
    async (status) => {
      fetchMock.mockResolvedValue(stubResponse(status));
      const service = new StorageService(CONFIG);

      await expect(service.checkFileExistence("documents/a.pdf")).resolves.toBe(
        "unknown",
      );
    },
  );

  it("treats a network failure as unknown", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNRESET"));
    const service = new StorageService(CONFIG);

    await expect(service.checkFileExistence("documents/a.pdf")).resolves.toBe(
      "unknown",
    );
  });

  it("returns unknown without calling fetch when credentials are absent", async () => {
    const service = new StorageService({
      ...CONFIG,
      bunnyStorageApiKey: "",
    } as unknown as AppConfigService);

    await expect(service.checkFileExistence("documents/a.pdf")).resolves.toBe(
      "unknown",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fileExists returns true for exists and false for missing", async () => {
    const service = new StorageService(CONFIG);

    fetchMock.mockResolvedValue(stubResponse(206));
    await expect(service.fileExists("documents/a.pdf")).resolves.toBe(true);

    fetchMock.mockResolvedValue(stubResponse(404));
    await expect(service.fileExists("scaffolds/gone.pdf")).resolves.toBe(false);
  });

  it("fileExists throws ServiceUnavailableException when existence is unknown", async () => {
    const service = new StorageService(CONFIG);

    fetchMock.mockResolvedValue(stubResponse(401));
    await expect(service.fileExists("documents/a.pdf")).rejects.toThrow(
      "Could not determine whether documents/a.pdf exists in storage",
    );
  });

  it("drains the response body so the ranged GET does not leak a socket", async () => {
    const response = stubResponse(206);
    fetchMock.mockResolvedValue(response);
    const service = new StorageService(CONFIG);

    await service.checkFileExistence("documents/a.pdf");

    expect(response.body?.cancel).toHaveBeenCalled();
  });
});
