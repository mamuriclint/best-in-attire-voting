# Category Voting App

A mobile-friendly voting web app for events and contests with multiple award categories. Attendees vote from their own phones, and winners are revealed on the same page once voting closes.

## Screenshots

| Voting, step 1 | Category page | Winners reveal |
|---|---|---|
| ![Voting step 1](screenshots/voting-step1.jpg) | ![Category page](screenshots/voting-category.jpg) | ![Winners reveal](screenshots/winners.jpg) |

## How It Works

### Voting rules

- Each category has one winner, chosen by the most votes.
- Vote for one person per category.
- You may vote for yourself, but only in one category. A name picked in one category is greyed out in the other categories.
- One vote per person. Voters select their own name first, and the server rejects a second vote from the same name.

### Voter flow (public page)

A step-by-step wizard with a progress bar:

1. Voting guidelines + select your name
2. One page per category, each with its own image, description, and name dropdown
3. Review your picks, then submit

### Results (public page)

When the admin closes voting, the public page switches from the form to a winners reveal:

- All category winners in one row (mobile and desktop)
- Full-width fluid layout on desktop, sized for projecting on a big screen
- Vote tally under each winner, showing only names who received votes

### Admin page (`/admin`)

Protected by an admin PIN. The admin can:

- Paste and save the participant name list (one name per line)
- Open or close voting
- See the live tally per category with the current leader highlighted
- See who has voted (x of N)
- View the winners banner once voting is closed
- Export results to CSV (tally plus every vote with submission time)
- Reset all votes

## Customization

Categories, descriptions, and images are defined in the front-end code, so the app can be adapted to any event:

- Category names live in `api/_lib.js`
- Category descriptions and image keys live in `index.html`
- Category images are embedded in `images.js` as compressed JPEG data URIs, so the site needs no separate image hosting

## Tech Stack

- Plain HTML, CSS, and JavaScript, no framework, no build step
- [Vercel](https://vercel.com) serverless functions for the API (`/api`)
- [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (private store) for persistence
- Fredoka and Poppins fonts, playful pastel theme with background graphics

## Project Structure

```
├── index.html        # Public voting page (wizard + winners reveal)
├── admin.html        # Admin page (PIN protected)
├── images.js         # Category images, embedded as data URIs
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
- Each vote records the voter, their picks, and the submission timestamp.

## Server-Side Validation

The vote endpoint rejects ballots when:

- Voting is closed or not set up yet
- The voter or any pick is not on the participant list
- The number of picks does not match the number of categories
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

- Voter identity is name-based (select your own name), designed for a trusted event setting rather than a public election.
