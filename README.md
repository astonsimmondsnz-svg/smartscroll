# SmartScroll

A feed you can scroll instead of Instagram, where every post teaches you something.

## Start it

```
npm start
```

Then open http://localhost:5180. The first start on a new computer needs `npm install` first, and takes about a minute to collect posts. After that it opens at once and looks for new posts every three hours while it runs. Press Ctrl+C to stop it.

## The tabs

- **Feed:** a page you scroll, mixing every kind of post. A tapped video opens full screen.
- **Reels:** one video per screen, endlessly.
- **Explore:** topics, search and today's news.
- **You:** saved posts, time spent, your topic mix, settings, and "Pick topics again" to see the sign-up.

## What's in the feed

| Post | From |
|---|---|
| Short videos | YouTube Shorts from the channels in `content/channels.json` |
| Cards | Written and drawn for this app, in `content/cards/` |
| Short text posts | Written for this app, in `content/cards/notes.ts` |
| AI demos | Clips attached to new papers on Hugging Face |
| News | Science, space, history and AI sites, listed in `scripts/fetch-feed.mjs` |
| Pictures, on this day | NASA and Wikipedia |

Likes, saved posts and history stay in the browser you use. Use **You > Save a backup** before switching browser or phone.

## Changing things

- **Channels:** add or remove a line in `content/channels.json`. The id is the part of a channel's address that starts with `UC`. `mixed` means it covers several subjects; `strict` means only videos whose title says what they explain get in. `closed` means no new videos, only ones already chosen.
- **New videos:** every video is chosen by hand and listed in `content/picked.json`. New ones wait until someone looks: `npm run pick` makes pictures of them, and `npm run pick -- 0-3,7` puts those numbers in and leaves out the rest. View and like counts aren't used, because YouTube's rules don't allow it.
- **Nothing gross:** `isGross`, `HEAVY` and `BLEAK` in `scripts/text.mjs` keep out dissection, gore, surgery, parasites, disasters and deaths. Talking about death, mummies and skeletons is fine. They read titles and descriptions, not the pictures, so a new channel needs looking at before it is added.
- **Labels:** `content/labels.json` holds subjects chosen by hand for each video, and `"x"` for ones left out. They beat the automatic ones.
- **Quick refresh:** `ONLY=videos npm run feed` collects only videos.
- **Check-in messages:** `src/lib/messages.ts`.
- **What gets left out** (violence, adverts, papers only researchers can read): `scripts/text.mjs`.
- **YouTube key (free):** reads each channel's list through YouTube's official route. Without it, a public feed is used, which is sometimes down. Put `YOUTUBE_API_KEY=...` in a file called `.env`.

## Checks

| Command | What it checks |
|---|---|
| `npm test` | Feed mix, check-ins, content rules |
| `npm run check:cards` | Every card's source and pictures still exist |
| `node e2e/people.mjs` | 600-post sessions for different people |
| `node e2e/home.mjs <folder> [parts]` | Sign-up and the Feed tab. Parts: signup, scroll, steady, watch, actions |
| `node e2e/feed.mjs <folder> [parts]` | Reels. Parts: swipes, actions, flicks, video, desktop |
| `node e2e/screens.mjs <folder>` | Explore, Saved and You |
| `node e2e/look.mjs <folder>` | Pictures of a walk through the app |
| `node e2e/checkin.mjs <folder>` | The stop and the question |
| `node e2e/cards.mjs <folder> 390 844` | A picture of every card, and that it fits |
| `node e2e/bugs.mjs <folder>` | Bugs that were fixed once stay fixed |
| `node e2e/offline.mjs <folder>` | Opening with no internet |

The browser checks need `npm start` running (offline starts its own). They save pictures into the folder you name. Run no more than three at once: on a busy computer, swipes get dropped and checks fail that would otherwise pass.

## Before sharing it with other people

- The see-through layer over videos (`src/posts/Video.tsx`) makes swiping work, and the title and buttons sit on top of YouTube's player. The player is also made taller than its frame so that YouTube's own title, info boxes and Shorts logo fall outside it (`.video .frame` in `src/styles.css`). Check all of these against YouTube's rules; the last one will probably have to go.
- Message `d10` in `src/lib/messages.ts` is personal to the first user.
