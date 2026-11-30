# TapeBounty X kit

Profile assets and post cards, in English and Chinese. Figures on the cards (gate counts, BEM amounts, test counts)
are read from `demo-video/assets/footage/final-netlist.json` and the November 30 security review, not invented for
the post.

```
profile/
  avatar-400.png     Profile picture (400x400)
  header-en.png      Header, English account (1500x500)
  header-zh.png      Header, Chinese account (1500x500)
en/  1-launch … 7-call.png   English post cards (1600x900)
zh/  1-launch … 7-call.png   Chinese post cards (1600x900)
```

`POSTS.md` has the matching tweet text for each card, plus bio copy and a short reusable tagline. Fill in `[video]`
and `[repo]` there once those links exist.

## Rebuild

```bash
npm install     # fetches Noto Serif/Sans SC
npm run cards   # renders everything into en/, zh/, profile/
```

Edit the copy, figures or layout in `cards.mjs` (the `T` object holds the English/Chinese text; the race and agent
cards pull their numbers from the JSON file above). Generated PNGs aren't committed if you add `*/\*.png` to
`.gitignore` after reviewing them; as shipped they're committed so the kit is usable without a rebuild.
