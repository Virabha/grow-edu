import { AppConfigService } from "../config";
import { HttpBunnyClient } from "./bunny-client";

describe("HttpBunnyClient.uploadVideoFromUrl", () => {
  const originalFetch = globalThis.fetch;
  const client = new HttpBunnyClient({
    bunnyStreamApiKey: "bunny-key",
  } as AppConfigService);

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("streams the source into the already-created Bunny video ID", async () => {
    const source = new Response(Buffer.from("recording"), {
      status: 200,
      headers: {
        "content-length": "9",
        "content-type": "video/mp4",
      },
    });
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(source)
      .mockImplementationOnce(async (_url: string, init: RequestInit) => {
        let uploaded = "";
        for await (const chunk of init.body as unknown as AsyncIterable<Uint8Array>) {
          uploaded += Buffer.from(chunk).toString("utf8");
        }
        expect(uploaded).toBe("recording");
        return new Response('{"success":true}', { status: 200 });
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      client.uploadVideoFromUrl(
        "library 1",
        "known-guid",
        "https://objectstorage.example/recording.mp4",
        10,
      ),
    ).resolves.toEqual({ bytesUploaded: 9 });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://video.bunnycdn.com/library/library%201/videos/known-guid",
      expect.objectContaining({
        method: "PUT",
        duplex: "half",
        headers: expect.objectContaining({
          AccessKey: "bunny-key",
          "Content-Length": "9",
          "Content-Type": "video/mp4",
        }),
      }),
    );
  });

  it("rejects non-HTTPS recording links before making a request", async () => {
    const fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      client.uploadVideoFromUrl("library", "video", "http://host/file.mp4", 10),
    ).rejects.toThrow("must be an HTTPS URL");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a declared file size above the configured bound", async () => {
    const source = new Response(Buffer.from("x"), {
      status: 200,
      headers: { "content-length": "101" },
    });
    const fetchMock = jest.fn().mockResolvedValue(source);
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      client.uploadVideoFromUrl(
        "library",
        "video",
        "https://objectstorage.example/file.mp4",
        100,
      ),
    ).rejects.toThrow("above the 100 byte limit");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("aborts a chunked stream as soon as it crosses the configured bound", async () => {
    const source = new Response(Buffer.from("four"), { status: 200 });
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(source)
      .mockImplementationOnce(async (_url: string, init: RequestInit) => {
        for await (const _chunk of init.body as unknown as AsyncIterable<Uint8Array>) {
          // Consuming the upload exercises the byte-counting stream.
        }
        return new Response(null, { status: 200 });
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      client.uploadVideoFromUrl(
        "library",
        "video",
        "https://objectstorage.example/file.mp4",
        3,
      ),
    ).rejects.toThrow("exceeded the 3 byte limit while streaming");
  });
});
