import { CATEGORIES, getConfig, listVotes, tallyVotes, sendJson } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return sendJson(res, 405, { error: "Method not allowed." });
  try {
    const config = await getConfig();
    const votes = config.names.length ? await listVotes() : [];
    return sendJson(res, 200, {
      categories: CATEGORIES,
      names: config.names,
      votingOpen: config.votingOpen,
      votedNames: votes.map((v) => v.voter),
      votedCount: votes.length,
      results: !config.votingOpen && votes.length
        ? tallyVotes(config.names, votes).map((section) => ({
            category: section.category,
            winners: section.rows.filter((r) => section.leaders.includes(r.name)),
            tally: section.rows,
          }))
        : null,
      ballots: !config.votingOpen && votes.length
        ? votes.map((v) => ({ voter: v.voter, picks: v.picks, votedAt: v.votedAt }))
        : null,
    });
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: "Could not load the voting form. Please try again." });
  }
}
