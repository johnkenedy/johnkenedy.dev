# johnkenedy.dev

My portfolio: [johnkenedy.dev](https://johnkenedy.dev). Plain HTML pages with real Jetpack Compose running inside them, compiled to WebAssembly.

The Kotlin source of the Compose parts is in [johnkenedy.dev-compose](https://github.com/johnkenedy/johnkenedy.dev-compose). This repository holds the pages and the published build.

## What's in here

| Path | What it is |
|---|---|
| `index.html` | Home page |
| `resume.html`, `files/` | Résumé, as a page and as a PDF |
| `lunde/` | Privacy policy and account deletion pages for Lunde, my Norwegian learning app |
| `sixravens/` | Privacy policy and account deletion pages for Six Ravens, my interview practice app |
| `phones.js` | The drawn phones in the showroom |
| `drawn.css`, `drawn.js` | The hand-drawn look: paper, ink outlines and lines that move like hand animation |
| `common.css`, `common.js` | Styles and motion shared by the inner pages |
| `composeApp.js`, `*.wasm`, `composeResources/` | The Compose build. Generated, so change it in the Compose repository |

## Run it locally

There is no build step for the pages. WebAssembly has to come from a server, so opening the file directly is not enough:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish

GitHub Pages serves the `main` branch. A merge into `main` is live a few minutes later.
