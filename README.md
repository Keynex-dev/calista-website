# CALISTA, 90's Culture, Volume 01

A scroll film for the brand's Volume 01 release. The page is a cassette: you fall into it on the cover,
Side A is the clothes, the tape is turned over, Side B is the people, and at the end you can rewind it.

## Run it

    npm install
    npm run dev       # http://localhost:5199
    npm run build     # finished site in dist/
    npm run preview   # look at the finished site on http://localhost:5198

`dist/` is plain files. Upload it to any host, at the root of a domain or in a sub-folder.
GitHub publishes the static files in `dist/` on https://vertxgg.github.io/calista-website/ after every upload
to `main` (`.github/workflows/static.yml`). Run `npm run build` before uploading a change, or the live site stays the same. If the address changes, change it in `og:image` in `index.html` too,
because WhatsApp and Facebook need the full address for the preview picture.

## Change it

| What | Where |
| --- | --- |
| Pieces, prices, colours, fabric, shop links | `src/data/products.js`, and the captions in `index.html` |
| Instagram pictures on the wheel | `src/data/posts.js`, pictures in `public/img/ig/` |
| All other text | `index.html` |
| Colours, type sizes, scroll speed | top of `src/styles/base.css` (`--pace`: lower is faster) |
| Order and timing of a scene | `src/scenes/<name>.js`, its length is `--len` in `src/styles/<name>.css` |

## How it works

Every section is a **scene**: a tall block with one full-screen stage pinned inside it, and a GSAP timeline
driven by the scroll position (`src/lib/scene.js`). For one beat two scenes are pinned on top of each other,
and the first one hands the second its shape:

1. `dive` cover, through the cassette's reel, into the tape
2. `lineup` the taut tape opens into the studio, one tracking shot past six groups
3. `split` into an orange tee, which has a grey side
4. `polo` 1-9-9-0 in four colours, who can be turned around
5. `flip` the four colours are the bars on the cassette label, the cassette is turned over
6. `film` the still on Side B starts playing
7. `pictures` through a camera lens, a phone, a record and a watch
8. `story` the watch is a tape counter: 1990, 2023, 2025, 2026, 0000
9. `wheel` through the last zero to the Instagram picture disc
10. `foot` the disc rolls away and leaves the shop's details

`src/gl/` is the 3D cassette and tape (three.js, loaded separately). Without WebGL a paper card takes its place.
`src/ui/` holds the loader, the menu, the product card, the cursor and the small tape deck.

- **Less motion:** with "reduce motion" switched on, the same page is a normal, still page with native scrolling.
  It also appears if the script fails to load.
- **Two layouts**: everything up to a 6:5 shape (phones, upright tablets, half-screen browser windows) gets the upright
  one with its own crops and captions, everything wider gets the other. Turning the screen reloads the page into the other
  version. The switch is `(max-aspect-ratio: 6/5)` in the CSS files, `index.html` and `src/lib/util.js`; change it in all of them.
- **Phone bars**: on upright screens text and buttons stay above `--floor` (see `base.css`), so a phone's own bars and the
  small tape deck never cover them.
- **Browsers:** tested in Chrome only. Going by the features it uses, it needs Chrome or Edge 108, Safari 16.4 or Firefox 121,
  or newer.
- **Keyboard:** Tab walks through the film, and each scene comes on stage when something in it is focused.
