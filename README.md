<h1 align="center">Solmara · Chasing the Sun</h1>

<p align="center">Follow a gold sun through five paintings, from a navigator’s fingertips at dawn to the night sky over the Aegean.</p>

<p align="center"><a href="https://djordje3002.github.io/Solmara/"><strong>Start the voyage ↗</strong></a> &nbsp; · &nbsp; Canvas 2D · Scroll animation · Web Audio</p>

[![The dawn painting with a navigator reaching up toward a gold sun above the Aegean](plate-dawn.webp)](https://djordje3002.github.io/Solmara/)

## Find the thread between paintings

At noon, drag the brass rings and watch them pass in front of and behind the sun. Then scroll slowly backward into morning. The same grain pattern retraces the transition, so the edge of the painting follows your hand.

## Explore the five paintings

| Chapter | What to try |
| --- | --- |
| I · Dawn | Move the pointer to shift the layers. Select the sun to follow it. |
| II · Morning | Turn the medallion over to see Selene’s crescent. |
| III · Noon | Drag the brass rings horizontally, or focus the instrument and use the arrow keys. |
| IV · Dusk | Look for birds over the ship and glints of light on the sea. |
| V · Night | Switch between Lyra, Cygnus, and Orion. Select the constellation to trace it again. |

<p align="center">
  <img src="plate-morning.webp" width="49%" alt="Two hands reaching for a gold solar medallion">
  <img src="plate-noon.webp" width="49%" alt="A brass armillary sphere surrounded by clouds">
</p>

Scroll, swipe, or use the arrow keys and Page Up or Page Down. The chapter menu and the five stops at the bottom of the screen offer direct navigation. Home and End jump to the first and last paintings. The ocean sound starts only when you turn it on. The menu includes a **Reduce motion** switch that initially follows your system preference.

## How it works

- **Painting** · Seven original AI-generated images, including transparent figures, clouds and a gold medallion, are composited with hand-coded geometry. The layout changes with the orientation of the screen.
- **Transitions** · The renderer builds a field of seeded grain and uses it as an alpha mask. Each chapter has a different reveal shape. Reversing scroll rolls the reveal back through the same field.
- **Instrument** · Projected rings are drawn in two passes around a central sun, with animated markers and tick marks. The instrument and constellations are artistic interpretations.
- **Sound** · Two bands of filtered noise rise and fall at different rates through the Web Audio API. No recorded music, external audio service or autoplay.
- **Runtime** · HTML, CSS and JavaScript. No build step, third-party scripts, tracking or network APIs. All artwork is served from this repository.

![Lyra above the painted night coastline](plate-sky.webp)

## Run locally

```sh
git clone https://github.com/Djordje3002/Solmara.git
cd Solmara
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080). You can also open `index.html` directly in a browser with WebP support.

| File | Purpose |
| --- | --- |
| `index.html` | Chapter text, controls and navigation |
| `style.css` | Type, responsive layout and menu transitions |
| `painting.js` | Canvas scenes, projection, star maps and transition masks |
| `journey.js` | Scroll timing, input, motion preferences and audio |
| `*.webp` | Artwork and four README plates rendered by the scene code |

## Publish

GitHub Pages serves the repository root on `main`. Changes to the site can be published with a commit to that branch. All asset paths are relative so the project also works under a different site path.

[Start the voyage ↗](https://djordje3002.github.io/Solmara/) · [More interactive projects](https://github.com/Djordje3002#03--creative-development--3d)
