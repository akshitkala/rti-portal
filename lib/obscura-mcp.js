const MCP_PROTOCOL_VERSION = "2025-03-26";

function endpointFor(mode) {
  const key = mode === "qa" ? "OBSCURA_QA_MCP_URL" : "OBSCURA_RESEARCH_MCP_URL";
  const raw = process.env[key];
  if (!raw) throw new Error("BROWSER_AGENT_NOT_CONFIGURED");

  const endpoint = new URL(raw);
  const loopback = ["localhost", "127.0.0.1", "::1"].includes(endpoint.hostname);
  if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && loopback)) {
    throw new Error("BROWSER_AGENT_ENDPOINT_MUST_USE_HTTPS");
  }
  if (endpoint.username || endpoint.password || endpoint.hash) {
    throw new Error("BROWSER_AGENT_ENDPOINT_INVALID");
  }
  return endpoint;
}

function jsonRpcFromBody(body) {
  const trimmed = body.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{")) return JSON.parse(trimmed);

  const messages = trimmed
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .filter(Boolean);
  for (let index = messages.length - 1; index >= 0; index--) {
    try {
      const parsed = JSON.parse(messages[index]);
      if (parsed?.id !== undefined || parsed?.error) return parsed;
    } catch {}
  }
  throw new Error("BROWSER_AGENT_BAD_RESPONSE");
}

export function createObscuraSession(mode) {
  const endpoint = endpointFor(mode);
  const tokenKey = mode === "qa" ? "OBSCURA_QA_MCP_TOKEN" : "OBSCURA_RESEARCH_MCP_TOKEN";
  const token = process.env[tokenKey];
  if (!token || token.length < 32) throw new Error("BROWSER_AGENT_TOKEN_MISSING");

  let nextId = 0;
  let sessionId;
  let ready = false;

  async function post(message, { notification = false } = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35_000);
    const headers = {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
    if (sessionId) {
      headers["Mcp-Session-Id"] = sessionId;
      headers["MCP-Protocol-Version"] = MCP_PROTOCOL_VERSION;
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(message),
        redirect: "error",
        cache: "no-store",
        signal: controller.signal,
      });
      sessionId ||= response.headers.get("mcp-session-id") || undefined;
      if (!response.ok) throw new Error(`BROWSER_AGENT_HTTP_${response.status}`);
      if (notification) return null;

      const result = jsonRpcFromBody(await response.text());
      if (!result) throw new Error("BROWSER_AGENT_EMPTY_RESPONSE");
      if (result.error) throw new Error("BROWSER_AGENT_TOOL_FAILED");
      return result.result;
    } catch (error) {
      if (error?.name === "AbortError") throw new Error("BROWSER_AGENT_TIMEOUT");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    async initialize(requiredTools) {
      if (ready) return;
      await post({
        jsonrpc: "2.0",
        id: ++nextId,
        method: "initialize",
        params: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: "rti-one-browser-agent", version: "1.0.0" },
        },
      });
      await post({ jsonrpc: "2.0", method: "notifications/initialized" }, { notification: true });
      const response = await post({ jsonrpc: "2.0", id: ++nextId, method: "tools/list", params: {} });
      const available = new Set((response?.tools || []).map((tool) => tool.name));
      if (requiredTools.some((tool) => !available.has(tool))) {
        throw new Error("BROWSER_AGENT_VERSION_UNSUPPORTED");
      }
      ready = true;
    },
    async call(name, arguments_ = {}) {
      if (!ready) throw new Error("BROWSER_AGENT_NOT_READY");
      const result = await post({
        jsonrpc: "2.0",
        id: ++nextId,
        method: "tools/call",
        params: { name, arguments: arguments_ },
      });
      if (result?.isError) throw new Error("BROWSER_AGENT_TOOL_FAILED");
      return (result?.content || [])
        .filter((item) => item.type === "text")
        .map((item) => item.text)
        .join("\n")
        .slice(0, 10_000);
    },
  };
}
