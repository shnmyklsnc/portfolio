<p align="center">
  <a href="https://shan-seneca-portfolio.web.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/office-dark.gif">
      <img src="docs/office-light.gif" width="100%" alt="A pixel office. Small workers take task cards from a board, work at desks, pass a review and put the finished cards on a shelf.">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://shan-seneca-portfolio.web.app"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/button-portfolio-dark.png"><img src="docs/button-portfolio-light.png" height="44" alt="Portfolio"></picture></a>
</p>

This is the source of my portfolio, [shan-seneca-portfolio.web.app](https://shan-seneca-portfolio.web.app).
It is plain HTML, CSS and JavaScript, with no framework and no build step.
The scenes are drawn in code on a canvas.

## The scenes

Each one is a mockup with made-up data, and you can play with all of them on the site.

<table>
  <tr>
    <td width="50%" valign="top"><a href="https://shan-seneca-portfolio.web.app/#crew"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/pool-dark.gif"><img src="docs/pool-light.gif" width="400" alt="Laptops take tasks from a shared queue. One reaches its limit and another goes on with its task."></picture></a><br><code>pool.js</code>: a processor pool with task migration and Lamport clocks</td>
    <td width="50%" valign="top"><a href="https://shan-seneca-portfolio.web.app/#grading"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/grader-dark.gif"><img src="docs/grader-light.gif" width="400" alt="A paper moves from the grader to a reviewer and then to the teacher, with a red flag on it."></picture></a><br><code>grader.js</code>: a grader that catches a hidden prompt injection</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><a href="https://shan-seneca-portfolio.web.app/#zendesk"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/ticket-dark.gif"><img src="docs/ticket-light.gif" width="400" alt="A Zendesk ticket. A scheduled private note posts itself and the status changes to Pending."></picture></a><br><code>ticket.js</code>: a Zendesk ticket with two sidebar apps</td>
    <td width="50%" valign="top"><a href="https://shan-seneca-portfolio.web.app/#birdview"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/birdview-dark.gif"><img src="docs/birdview-light.gif" width="400" alt="Pixel people in a camera view, and the same people as a heatmap on the floor plan."></picture></a><br><code>birdview.js</code>: a camera view mapped to a floor plan with a homography</td>
  </tr>
</table>

There are four more: `office.js` is the office above, `building.js` is the experience section as a building with an elevator, `campus.js` is the walk from one school to the next and `classapp.js` is homework that goes up in parts while a backup runs.
`pixel.js` draws the small people and holds the helpers that every scene shares.

The [music page](https://shan-seneca-portfolio.web.app/music) has its own: `choir.js` sings a chorale in four parts, `compare.js`, `stage.js` and `cue.js` are small copies of three MuseScore plugins, and `register.js` is an anniversary desk.
`sound.js` makes every sound with Web Audio, and `building.js` draws the floors of `floors-work.js` or `floors-music.js`.
`dock.js` is the like and the mute button in the corner. The likes are one number in Firebase's Realtime Database, read as a stream; `database.rules.json` lets a visitor add one and nothing else.

## Run it

Open `public/index.html` in a browser, or serve the folder:

```sh
npx serve public
```

The check opens the page at four sizes in light and dark mode, then uses every demo:

```sh
npm install
npx playwright install chromium
npm test
```

| Command | Result |
|---|---|
| `npm test -- <folder>` | runs the check and saves pictures of every size |
| `node tests/look.mjs <folder> [width] [light\|dark]` | close-up pictures of each part |
| `node tests/share.mjs` | draws the pictures for shared links |
| `node tests/readme.mjs [scene]` | records the GIFs in `docs/` (needs ffmpeg) |
| `npx firebase-tools deploy --only hosting` | publishes the site |
