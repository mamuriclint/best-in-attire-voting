import { CATEGORIES, getConfig, getVote, saveVote, sendJson, readBody } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed." });
  try {
    const body = await readBody(req);
    const voter = typeof body.voter === "string" ? body.voter.trim() : "";
    const picks = Array.isArray(body.picks)
      ? body.picks.map((p) => (typeof p === "string" ? p.trim() : ""))
      : [];

    const config = await getConfig();
    if (!config.names.length) {
      return sendJson(res, 400, { error: "Voting is not set up yet." });
    }
    if (!config.votingOpen) {
      return sendJson(res, 400, { error: "Voting is closed." });
    }
    if (!config.names.includes(voter)) {
      return sendJson(res, 400, { error: "Please pick your name from the list." });
    }
    if (picks.length !== CATEGORIES.length || picks.some((p) => !p)) {
      return sendJson(res, 400, { error: "Please pick one name for each category." });
    }
    for (const pick of picks) {
      if (!config.names.includes(pick)) {
        return sendJson(res, 400, { error: `"${pick}" is not on the participant list.` });
      }
    }
    if (new Set(picks.map((p) => p.toLowerCase())).size !== picks.length) {
      return sendJson(res, 400, {
        error: "Each category needs a different name. A name can only be picked once.",
      });
    }
    const existing = await getVote(voter);
    if (existing) {
      return sendJson(res, 409, { error: "You have already voted. Thank you!" });
    }
    try {
      await saveVote({ voter, picks, votedAt: new Date().toISOString() });
    } catch (err) {
      const again = await getVote(voter);
      if (again) {
        return sendJson(res, 409, { error: "You have already voted. Thank you!" });
      }
      throw err;
    }
    return sendJson(res, 200, { ok: true });
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: "Your vote could not be saved. Please try again." });
  }
}
