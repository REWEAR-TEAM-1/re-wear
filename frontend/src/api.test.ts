import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getConversations,
  getListingsForAudience,
  getMessages,
  markConversationRead,
  resolveImageUrl,
  sendMessage,
  signIn,
  startConversation,
  uploadImage,
} from "./api";

describe("image uploads", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves stored upload paths and leaves external images unchanged", () => {
    expect(resolveImageUrl("/uploads/photo.png")).toBe("/uploads/photo.png");
    expect(resolveImageUrl("https://images.example/photo.png")).toBe("https://images.example/photo.png");
    expect(resolveImageUrl(null)).toBeNull();
  });

  it("sends the selected file as multipart data and returns its stored URL", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "csrf-token" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ imageUrl: "/uploads/photo.png" }), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }));
    const file = new File(["photo"], "closet photo.png", { type: "image/png" });

    await expect(uploadImage(file)).resolves.toBe("/uploads/photo.png");

    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toBe("/api/uploads");
    expect(options?.method).toBe("POST");
    expect(options?.body).toBeInstanceOf(FormData);
    const body = options?.body;
    if (!(body instanceof FormData)) {
      throw new Error("Image uploads must use multipart form data.");
    }
    expect(body.get("file")).toBe(file);
    expect(options?.credentials).toBe("include");
    expect(new Headers(options?.headers).get("X-XSRF-TOKEN")).toBe("csrf-token");
  });

  it("surfaces API errors when an image cannot be uploaded", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "csrf-token" })))
      .mockResolvedValueOnce(new Response("Upload a JPG, PNG, GIF, or WEBP image.", { status: 400 }));

    await expect(uploadImage(new File(["not an image"], "photo.svg", { type: "image/svg+xml" })))
      .rejects.toThrow("Upload a JPG, PNG, GIF, or WEBP image.");
  });

  it("sends the CSRF token and session credentials when signing in", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "csrf-token" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        authenticated: true,
        user: { id: 7, name: "Seller", email: "seller@example.com" },
      })));

    await expect(signIn("seller@example.com", "safe-password-123"))
      .resolves.toEqual({ id: 7, name: "Seller", email: "seller@example.com" });

    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toBe("/api/auth/signin");
    expect(options?.credentials).toBe("include");
    expect(new Headers(options?.headers).get("X-XSRF-TOKEN")).toBe("csrf-token");
  });

  it("uses the authenticated REST API for conversations and messages", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify([])))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "csrf-token" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 12 }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "csrf-token" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 91 }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: "csrf-token" })))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([])));

    await expect(getConversations()).resolves.toEqual([]);
    await expect(startConversation(34)).resolves.toMatchObject({ id: 12 });
    await expect(sendMessage(12, "Still available?")).resolves.toMatchObject({ id: 91 });
    await expect(markConversationRead(12)).resolves.toBeUndefined();
    await expect(getMessages(12)).resolves.toEqual([]);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/conversations",
      "/api/auth/csrf",
      "/api/conversations",
      "/api/auth/csrf",
      "/api/conversations/12/messages",
      "/api/auth/csrf",
      "/api/conversations/12/read",
      "/api/conversations/12/messages",
    ]);
    const [, startOptions] = fetchMock.mock.calls[2];
    expect(JSON.parse(String(startOptions?.body))).toEqual({ listingId: 34 });
    const [, sendOptions] = fetchMock.mock.calls[4];
    expect(JSON.parse(String(sendOptions?.body))).toEqual({ content: "Still available?" });
    expect(new Headers(sendOptions?.headers).get("X-XSRF-TOKEN")).toBe("csrf-token");
    expect(sendOptions?.credentials).toBe("include");
    const [, readOptions] = fetchMock.mock.calls[6];
    expect(readOptions?.method).toBe("POST");
    expect(new Headers(readOptions?.headers).get("X-XSRF-TOKEN")).toBe("csrf-token");
  });

  it("requests listings filtered by audience through the listing API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify([])));

    await expect(getListingsForAudience("WOMENS")).resolves.toEqual([]);

    expect(fetchMock.mock.calls[0][0]).toBe("/api/listings?audience=WOMENS");
  });
});
