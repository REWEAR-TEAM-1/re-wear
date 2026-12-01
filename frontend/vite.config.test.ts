import { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import { describe, expect, it } from "vitest";
import config from "./vite.config";

describe("development API proxy", () => {
  it("removes the public frontend origin before forwarding API requests", async () => {
    const apiProxy = config.server?.proxy?.["/api"];
    if (!apiProxy || typeof apiProxy === "string" || !apiProxy.bypass) {
      throw new Error("The API proxy must remove the browser origin.");
    }

    const request = new IncomingMessage(new Socket());
    request.headers.origin = "https://example.ngrok-free.dev";

    await apiProxy.bypass(request, undefined, apiProxy);

    expect(request.headers.origin).toBeUndefined();
  });
});
