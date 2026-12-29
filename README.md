# Mus SS26

Mobile web app for **mus**, the Spanish card game: scoreboard, casual matches, tournaments, statistics and rules. It installs on the phone's home screen and works offline.

**[Open the app](https://jorge-g-mateo.github.io/Mus-SS26/)** (interface in Spanish)

![Scoreboard](docs/scoreboard.png)

| Home | History | Results | Map |
| --- | --- | --- | --- |
| ![Home](docs/home.png) | ![History](docs/history.png) | ![Results](docs/results.png) | ![Map](docs/map.png) |

## Install / Instalar

**[jorge-g-mateo.github.io/Mus-SS26](https://jorge-g-mateo.github.io/Mus-SS26/)**

| | Español | English |
| --- | --- | --- |
| **iPhone** | Ábrelo en Safari → Compartir → Añadir a pantalla de inicio | Open it in Safari → Share → Add to Home Screen |
| **Android** | Ábrelo en Chrome → ⋮ → la opción que ponga «Instalar» o «Añadir a pantalla de inicio» → Instalar | Open it in Chrome → ⋮ → the option that says “Install” or “Add to Home screen” → Install |

Todo se guarda solo en tu móvil. Requiere iOS 16 o posterior en iPhone.<br>
Everything stays on your phone. iPhone needs iOS 16 or later.

## Why

SS26 is a group of friends who play mus. We used to lose time making pairs, drawing brackets and keeping score by hand, and nothing was kept afterwards.

This app does that work for us. It makes our matches and tournaments quicker to set up and a bit more formal, and it saves every result, so we can look back at who won, where and with whom.

## Features

- **Scoreboard:** landscape layout with points per round (*grande*, *chica*, *pares*, *juego*), *órdago* and undo.
- **Casual matches:** quick scoreboard, or saved with players, name and city.
- **Tournaments:** pairs, random draw, straight knockout or group stage first, with tables, automatic bracket and optional third-place match.
- **History and statistics:** rankings, pairs, records and search by name, city and date.
- **Map:** cities where matches were played, by country.
- **Rules and signals:** quick reference.
- **Backup:** export and restore all data as a file.

## How it works

- Plain HTML, CSS and JavaScript. No framework, no build step and no server.
- A service worker stores the app for offline use.
- Matches, photos and settings stay in the browser of each device. They are never uploaded.
- The only external request is an anonymous visit count with [GoatCounter](https://www.goatcounter.com/), without cookies. To remove it, empty `CODIGO` in `js/counter.js`.

## Structure

```text
.
├── index.html          Page markup
├── app.webmanifest     Name and icons for installation
├── sw.js               Offline support
├── css/                Styles, one file per area
├── js/                 Code, one file per area
│   ├── players.js      Initial list of players
│   ├── state.js        App state and helpers
│   ├── bracket.js      Draw, pairings and winners
│   ├── groups.js       Group stage: tables and qualifiers
│   ├── storage.js      Read, check and save data
│   ├── tournament.js   Tournament screen
│   ├── scoring.js      Match rules and points
│   ├── scoreboard.js   Scoreboard and casual matches
│   ├── match-setup.js  Match settings form
│   ├── photos.js       Profile photos
│   ├── cities.js       City search and location
│   ├── map-data.js     Country outlines
│   ├── map.js          Map: Europe, country and city
│   ├── records.js      Saved matches
│   ├── stats.js        Statistics and charts
│   ├── people.js       Home screen and profiles
│   ├── results.js      Result cards and filters
│   ├── history.js      History screens and backup
│   ├── app.js          Navigation and start-up
│   ├── android.js      Android back button
│   ├── counter.js      Anonymous visit counter
│   └── offline.js      Service worker registration
├── data/cities.json    Cities and coordinates
├── fonts/              Alfa Slab One and Rubik
├── icons/              App icons
└── docs/               Screenshots
```

The scripts are plain files that share one scope, so `index.html` loads them in order. When a file is added or renamed, update the lists in `index.html`, `sw.js` and `js/offline.js`.

## Data sources

- Spanish municipalities: [es-atlas](https://github.com/martgnz/es-atlas) (MIT)
- Other cities: [GeoNames](https://www.geonames.org/) (CC BY 4.0), modified
- Country outlines and city names: [Natural Earth](https://www.naturalearthdata.com/) (public domain)
- Fonts: Alfa Slab One and Rubik (SIL Open Font License)

## Author

Jorge García-Mateo
