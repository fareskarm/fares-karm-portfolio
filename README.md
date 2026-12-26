# Fares Karm, portfolio

The portfolio of Fares Karm, senior multidisciplinary designer, and the dashboard that runs it.

**[See the site](https://fares-karm.web.app)** · **[Try the dashboard](https://fares-karm.web.app/control)** (press "Open local demo": it works on a copy that stays in your browser)

![The opening scene of the site](docs/hero.webp)

## The site

- **An opening film.** Seven scenes, one camera move: scrolling takes you from a scout tent, through a lens, to a billboard in the city.
- **Ten sections** after it, in a dark and a light theme, drawn again for the phone.
- **Page not found** has twelve designs, each one played with the mouse.
- **No internet?** The site stays and offers seven small games.

| | |
|---|---|
| ![The site on a phone](docs/phone.webp) | ![Twelve designs of the 404 page](docs/not-found.webp) |
| ![The offline games](docs/offline.webp) | ![Ten designs of the sign-in page](docs/sign-in.webp) |

## The dashboard

Everything a visitor sees is edited without touching code: text, pictures, projects, the film, the order of the sections, colours, fonts and effects. An edit is a draft first, can be previewed, and goes live on one button. Older versions can be brought back.

![The projects screen of the dashboard](docs/dashboard.webp)

Many parts have more than one design to pick from, or to draw at random for each visitor:

| Part | Designs |
|---|---|
| Each section, the header, the footer | 6 looks each |
| Sign-in page | 10 |
| Coming-soon page | 10 |
| 404 page | 12 |
| Loading screen | 18 |
| Theme of the whole site | 6 |

It also has members with roles, a media library, a visit counter that uses no cookies, and tracking tools that load only after the visitor agrees.

## Built with

React 19, TypeScript, Vite and Tailwind CSS. Firebase for hosting, sign-in and data, Cloudinary for uploaded pictures.

Designed and directed by Fares Karm. The code was written with [Claude Code](https://claude.com/claude-code). The photographs of the film were made with AI tools under his direction, with his own work placed in them.

## Run it

```
npm install
npm run dev
```

With no settings the site runs on the content in `src/content/`, and the dashboard (`/control`) opens as a local demo. To connect a Firebase project of your own, copy `.env.example` to `.env.local` and fill it in.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-check and build into `dist/` |
| `npm run preview` | Serve the built site |
| `npm run lint` | Check the code |

## Where things are

- `src/components/`: the page, its film (`hero/`) and its sections
- `src/content/`: the built-in content, and the shape of everything the dashboard edits
- `src/control/`: the dashboard
- `src/notfound/`, `src/offline/`: the 404 designs and the offline games
- `firestore.rules`, `storage.rules`: who may read and write what

## Rights

© Fares Karm. All rights reserved. The code is here to be read. The name, logo, photographs, artwork and case studies may not be reused, and the logos of clients belong to their owners. See [LICENSE](LICENSE).
