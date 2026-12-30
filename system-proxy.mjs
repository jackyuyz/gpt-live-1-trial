import { execFile } from "node:child_process";
import { connect } from "node:net";
import { promisify } from "node:util";
import { ProxyAgent, fetch as undiciFetch } from "undici";

const run = promisify(execFile);
let cachedAgent;

// Node ignores the macOS system proxy, so read the HTTPS proxy setting ourselves.
export function parseSystemProxy(output) {
  const read = (key) => output.match(new RegExp(`^\\s*${key} : (.+)$`, "m"))?.[1].trim();
  const host = read("HTTPSProxy");
  const port = Number(read("HTTPSPort"));
  if (read("HTTPSEnable") !== "1" || !host || !port) return null;
  return { host, port };
}

async function readSystemProxy() {
  if (process.platform !== "darwin") return null;
  try {
    const { stdout } = await run("/usr/sbin/scutil", ["--proxy"], { timeout: 2000 });
    return parseSystemProxy(stdout);
  } catch {
    return null;
  }
}

function acceptsConnections({ host, port }) {
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    const finish = (reachable) => {
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(1000, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

function agentFor({ host, port }) {
  const uri = `http://${host.includes(":") ? `[${host}]` : host}:${port}`;
  if (cachedAgent?.uri !== uri) {
    cachedAgent?.agent.close().catch(() => {});
    cachedAgent = { uri, agent: new ProxyAgent(uri) };
  }
  return cachedAgent.agent;
}

// Choose the route before sending. Retrying a failed POST on another route could
// create, and bill, a second Live session.
export async function fetchWithSystemProxy(url, options, readProxy = readSystemProxy) {
  const proxy = await readProxy();
  if (proxy && await acceptsConnections(proxy)) {
    console.log(`OpenAI route: system proxy ${proxy.host}:${proxy.port}`);
    return undiciFetch(url, { ...options, dispatcher: agentFor(proxy) });
  }
  console.log(proxy
    ? `OpenAI route: direct (system proxy ${proxy.host}:${proxy.port} is not responding)`
    : "OpenAI route: direct");
  return undiciFetch(url, options);
}
