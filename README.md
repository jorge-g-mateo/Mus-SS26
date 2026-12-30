# Mus SS26

Mobile web app for **mus**, the Spanish card game: scoreboard, casual matches, tournaments, rules and, with an account, groups of friends who keep their matches and statistics together. It installs on the phone's home screen, and everything that needs no account works offline.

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

Sin cuenta, nada sale de tu móvil. Con cuenta, las partidas de tus grupos se guardan en la nube para verlas desde cualquier móvil. Requiere iOS 16 o posterior en iPhone.<br>
Without an account, nothing leaves your phone. With an account, your groups' matches are stored in the cloud so you can see them on any phone. iPhone needs iOS 16 or later.

**Versión 2.0:** empieza de cero. Al actualizarse, la app borra de cada móvil las partidas, torneos y fotos de la versión anterior, y no se pueden recuperar.<br>
**Version 2.0:** starts from scratch. When it updates, the app deletes the previous version's matches, tournaments and photos from each phone, and they cannot be recovered.

## Why

SS26 is a group of friends who play mus. We used to lose time making pairs, drawing brackets and keeping score by hand, and nothing was kept afterwards.

This app does that work for us. It makes our matches and tournaments quicker to set up and a bit more formal, and it saves every result, so we can look back at who won, where and with whom.

## Features

- **Quick play, no account:** a casual match or a tournament with the names typed in, offline. Only what is in progress is kept, so it is not lost if the app closes.
- **Scoreboard:** landscape layout with points per round (*grande*, *chica*, *pares*, *juego*), *órdago* and undo.
- **Tournaments:** pairs, random draw, straight knockout or group stage first, with tables, automatic bracket, optional third-place match and their own rules for the semi-finals and the final.
- **Online play, with an account:** groups of friends. You join a group by asking to enter or by invitation, and your profile (name and photo) is the same in all your groups. Friends, too.
- **Shared history:** every match of a group goes to the cloud. Each phone keeps a copy to play offline and uploads what is pending when it is back online.
- **Tournaments on several phones:** each match of the bracket can be played on a different phone, and everyone in the group sees the bracket move live.
- **History and statistics:** rankings, pairs, records and search by name, city and date. In your profile, your totals across all your groups and a ranking with your friends.
- **Map:** cities where matches were played, by country.
- **Rules and signals:** quick reference.

## Your data

- **Without an account:** everything stays in the browser of your phone. Photos in quick play are not uploaded.
- **With an account:**
  - Your email and password are kept by Firebase Authentication. The app never stores the password, and nobody else can see your email.
  - In the cloud (Firebase Cloud Firestore, in the EU) the app stores your profile name and photo, your groups and friends, and for each group its players, matches, tournaments, places and when each member last opened it.
  - A group's matches can only be seen by its members. Your name and photo can be seen by anyone who types your exact name; your groups and statistics, only by your friends.
- **To delete it:** in *Jugar online*, open a group to leave it, or go to *Perfil → Borrar la cuenta* to delete your account, profile and friends. The matches you played stay in each group's history under your player's name, without the account. To delete what is on your phone, uninstall the app or clear the site's data in the browser.

## How it works

- Plain HTML, CSS and JavaScript. No framework, no build step and no server of its own.
- A service worker stores the app for offline use.
- Accounts and groups use [Firebase](https://firebase.google.com/) (Authentication and Cloud Firestore). The SDK is copied into the repository at a fixed version and only loads in *Jugar online* and inside a group.
- The other external request is an anonymous visit count with [GoatCounter](https://www.goatcounter.com/), without cookies. To remove it, empty `CODIGO` in `js/counter.js`.

## Structure

```text
.
├── index.html          Page markup
├── app.webmanifest     Name and icons for installation
├── sw.js               Offline support
├── css/                Styles, one file per area
├── js/                 Code, one file per area
│   ├── state.js        App state, where you are and helpers
│   ├── bracket.js      Draw, pairings and winners
│   ├── groups.js       Group stage: tables and qualifiers
│   ├── storage.js      Read, check and save data
│   ├── grupo.js        A group: its matches in the cloud and offline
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
│   ├── people.js       Tournament home, past tournaments and profiles
│   ├── results.js      Result cards and filters
│   ├── history.js      History screens and managing matches
│   ├── app.js          Navigation and start-up
│   ├── home.js         Home screen and quick play
│   ├── cuenta.js       Online play: account, profile, groups and friends
│   ├── nube.js         Connection with Firebase
│   ├── firebase-13.5.1/ Firebase SDK, fixed version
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
- [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk) (Apache 2.0)

## Author

Jorge García-Mateo
