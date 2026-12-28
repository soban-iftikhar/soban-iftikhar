# How the city is drawn

Plain Node, no dependencies.

- `iso.mjs`: the isometric drawing kit
- `city.mjs`: turns a year of contributions into the city
- `build.mjs`: fetches the data and writes `dist/`. Runs daily in `.github/workflows/city.yml`
- `plates.mjs`: the project cards, the stack and the contact buttons. Run `node city/plates.mjs` after editing
- `glyphs.json`: letter outlines from [Archivo](https://github.com/Omnibus-Type/Archivo) and [Overpass](https://github.com/RedHatOfficial/Overpass), both under the SIL Open Font License 1.1
- `logos.json`: official logos from [Devicon](https://github.com/devicons/devicon) (MIT). The logos belong to their owners

To draw it locally: `GITHUB_TOKEN=$(gh auth token) node city/build.mjs`
