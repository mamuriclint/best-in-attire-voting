import {
  CATEGORIES,
  getConfig,
  saveConfig,
  listVotes,
  resetVotes,
  tallyVotes,
  sendJson,
  readBody,
} from "./_lib.js";

function authorized(req) {
  const pin = process.env.ADMIN_PIN || "";
  const given = req.headers["x-admin-pin"] || "";
  return pin.length > 0 && given === pin;
}

async function snapshot() {
  const config = await getConfig();
  const votes = await listVotes();
  return {
    categories: CATEGORIES,
    names: config.names,
    votingOpen: config.votingOpen,
    votedCount: votes.length,
    votedNames: votes.map((v) => v.voter),
    votes,
    tally: tallyVotes(config.names, votes),
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed." });
  if (!authorized(req)) return sendJson(res, 401, { error: "Wrong PIN." });
  try {
    const body = await readBody(req);
    const action = body.action;

    if (action === "login" || action === "tally") {
      return sendJson(res, 200, await snapshot());
    }
    if (action === "setNames") {
      const raw = Array.isArray(body.names) ? body.names : [];
      const seen = new Set();
      const names = [];
      for (const item of raw) {
        const name = typeof item === "string" ? item.trim().replace(/\s+/g, " ") : "";
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        names.push(name);
      }
      if (names.length > 200) {
        return sendJson(res, 400, { error: "Too many names. The limit is 200." });
      }
      const config = await getConfig();
      await saveConfig({ names, votingOpen: config.votingOpen });
      return sendJson(res, 200, await snapshot());
    }
    if (action === "setOpen") {
      const config = await getConfig();
      await saveConfig({ names: config.names, votingOpen: Boolean(body.open) });
      return sendJson(res, 200, await snapshot());
    }
    if (action === "resetVotes") {
      await resetVotes();
      return sendJson(res, 200, await snapshot());
    }
    return sendJson(res, 400, { error: "Unknown action." });
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: "Something went wrong. Please try again." });
  }
}
