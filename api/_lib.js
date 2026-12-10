import { put, get, list, del } from "@vercel/blob";
import { createHash } from "node:crypto";

export const CATEGORIES = [
  "Bida ang Saya",
  "Batang 90s/2000s Realness",
  "Birthday Celebrant Realness",
];

const CONFIG_PATH = "config.json";
const VOTES_PREFIX = "votes/";

async function readJson(pathname) {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  if (!text) return null;
  return JSON.parse(text);
}

export async function getConfig() {
  const config = await readJson(CONFIG_PATH);
  if (!config || !Array.isArray(config.names)) {
    return { names: [], votingOpen: false };
  }
  return {
    names: config.names.filter((n) => typeof n === "string" && n.trim()),
    votingOpen: Boolean(config.votingOpen),
  };
}

export async function saveConfig(config) {
  await put(CONFIG_PATH, JSON.stringify(config), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
}

export function votePath(voter) {
  const hash = createHash("sha256").update(voter.trim().toLowerCase()).digest("hex");
  return `${VOTES_PREFIX}${hash}.json`;
}

export async function getVote(voter) {
  return readJson(votePath(voter));
}

export async function saveVote(vote) {
  await put(votePath(vote.voter), JSON.stringify(vote), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
}

export async function listVotes() {
  const votes = [];
  let cursor;
  do {
    const page = await list({ prefix: VOTES_PREFIX, cursor, limit: 1000 });
    for (const blob of page.blobs) {
      const vote = await readJson(blob.pathname);
      if (vote && vote.voter && Array.isArray(vote.picks)) votes.push(vote);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  votes.sort((a, b) => String(a.votedAt).localeCompare(String(b.votedAt)));
  return votes;
}

export async function resetVotes() {
  const pathnames = [];
  let cursor;
  do {
    const page = await list({ prefix: VOTES_PREFIX, cursor, limit: 1000 });
    for (const blob of page.blobs) pathnames.push(blob.pathname);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  if (pathnames.length) await del(pathnames);
  return pathnames.length;
}

export function tallyVotes(names, votes) {
  return CATEGORIES.map((category, i) => {
    const counts = new Map(names.map((n) => [n, 0]));
    for (const vote of votes) {
      const pick = vote.picks[i];
      if (counts.has(pick)) counts.set(pick, counts.get(pick) + 1);
    }
    const rows = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const top = rows.length ? rows[0].count : 0;
    return {
      category,
      rows,
      leaders: top > 0 ? rows.filter((r) => r.count === top).map((r) => r.name) : [],
    };
  });
}

export function sendJson(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}
