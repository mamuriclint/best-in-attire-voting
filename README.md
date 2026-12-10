# Best in Attire Voting

A mobile-friendly voting web app for a company Year End Party "Best in Attire" contest. Attendees vote from their own phones, and winners are revealed on the same page once voting closes.

**Live site:** https://best-in-attire-voting.vercel.app

## Categories

1. **Bida ang Saya** — iconic Filipino childhood figure or favorite character
2. **Batang 90s/2000s Realness** — nostalgic neighborhood kid aesthetic
3. **Birthday Celebrant Realness** — the birthday kid of the hour

## Voting Rules

- Each category has one winner, chosen by the most votes.
- Vote for one person per category.
- You may vote for yourself, but only in one category. A name picked in one category is greyed out in the other two.
- One vote per person. Voters select their own name first, and the server rejects a second vote from the same name.

## How It Works

### Voter flow (public page)

A step-by-step wizard with a progress bar:

1. Voting guidelines + select your name
2. Category 1 — poster, description, name dropdown
3. Category 2 — poster, description, name dropdown
4. Category 3 — poster, description, name dropdown
5. Review your picks, then submit

### Results (public page)

When the admin closes voting, the public page switches from the form to a winners reveal:

- All three category winners in one row (mobile and desktop)
- Full-width fluid layout on desktop, sized for projecting on a big screen
- Vote tally under each winner, showing only names who received votes

### Admin page (`/admin`)

Protected by an admin PIN. The admin can:

- Paste and save the participant name list (one name per line)
- Open or close voting
- See the live tally per category with the current leader highlighted
- See who has voted (x of N)
- View the winners banner once voting is closed
- Export results to CSV (tally plus every vote with submission time in Manila time)
- Reset all votes

## Tech Stack

- Plain HTML, CSS, and JavaScript — no framework, no build step
- [Vercel](https://vercel.com) serverless functions for the API (`/api`)
- [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (private store) for persistence
- Poppins font, cream/navy/orange party theme

## Project Structure

```
├── index.html        # Public voting page (wizard + winners reveal)
├── admin.html        # Admin page (PIN protected)
├── images.js         # Category posters, embedded as data URIs
├── vercel.json       # Routing config
└── api/
    ├── _lib.js       # Shared helpers: config, votes, tally
    ├── state.js      # GET public state; includes results when voting is closed
    ├── vote.js       # POST a vote, with server-side validation
    └── admin.js      # Admin actions: login/tally, setNames, setOpen, resetVotes
```

## Data Model

- `config.json` in Blob storage holds the participant names and whether voting is open.
- Each vote is stored as its own private blob under `votes/<sha256(voter)>.json`, written with overwrite disabled, so a duplicate vote from the same name is rejected at the storage layer too.
- Each vote records the voter, their three picks, and the submission timestamp.

## Server-Side Validation

The vote endpoint rejects ballots when:

- Voting is closed or not set up yet
- The voter or any pick is not on the participant list
- There are not exactly three picks
- The same name appears in more than one category
- The voter has already voted

## Environment Variables

| Variable | Purpose |
|---|---|
| `ADMIN_PIN` | PIN required to access the admin page and admin API |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob access token (set automatically when a Blob store is connected) |

## Deployment

The app deploys on Vercel's free Hobby tier:

1. Import this repository into Vercel.
2. Create a private Blob store and connect it to the project.
3. Set the `ADMIN_PIN` environment variable.
4. Deploy. Every push to `main` auto-deploys.

## Notes

- Category posters are embedded in `images.js` as compressed JPEG data URIs so the site needs no separate image hosting.
- Voter identity is name-based (select your own name), designed for a trusted party setting rather than a public election.
