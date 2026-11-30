# Parametric Bubble Keychain

[العربية — الشرح بالعربي](README.ar.md)

An offline desktop app for rounded bubble names: **keychains with a ring** or **stickers without a ring**. Includes **Bagel Fat One Regular**, adjustable rounded geometry, fast fixed previews, interactive 3D, and STL / color 3MF export.

**Windows v1.0.0:** download the portable ZIP from [Releases](https://github.com/music-dj/parametric-bubble-keychain/releases/latest), extract the complete folder, and run **ParametricBubbleKeychain.exe**. No Node.js installation is needed for this version. Keep the supporting files beside the EXE.

![English editor and keychain mode](docs/app.png)

## Features

- **Product type:** Keychain (with ring) or Sticker (no ring). Ring controls hide for stickers.
- **Fast static image:** about **0.53 seconds** for the default name on the development computer. Choose **Angled / Side / Top**. Timing varies with the name and computer.
- **Interactive 3D:** rotate and zoom the full-quality model.
- **Manual generation:** edit settings, then press **Generate**; editing does not rebuild automatically.
- **Persistence:** generation remembers valid settings. **Save settings** also remembers the selected fixed view.
- **STL and color 3MF:** exports always build full quality, even from fast mode. Default full-quality generation took about **20 seconds** on the development computer.
- All modeling and export run locally without an online service.

### Sticker mode

![Rounded name without a key ring](docs/sticker.png)

### Rounded geometry

![Angled view of rounded letters and backing](docs/model.png)

## Run from source

Install [Node.js](https://nodejs.org/) with npm, then run:

```sh
git clone https://github.com/music-dj/parametric-bubble-keychain.git
cd parametric-bubble-keychain
npm install
npm start
```

After installing dependencies, Windows users can also double-click **Start-Bubble-Beta.cmd**. Development and verification used Windows x64 and Node.js 24; other platforms have not been verified.

1. Enter **Name** and choose **Product type**.
2. Adjust the controls, choose a preview mode, then press **Generate**.
3. Use **Angled / Side / Top** for fixed views; drag and scroll in interactive mode.
4. Select **Export color 3MF** or **Export STL**. Open 3MF as a **project** in the slicer to preserve material assignments. STL does not store colors.

**Load saved** and **Reset defaults** stage settings until Generate is pressed. Sticker mode creates ring-free printed geometry; it does not add adhesive or generate a paper sticker.

## Controls and defaults

| Group | Controls | Defaults |
|---|---|---|
| Text | Product type, name, font, text size, letter spacing | Keychain, Music, Bagel Fat One, 16 mm, 0.95 |
| Geometry | Padding, base thickness | 3.5 mm, 2.7 mm |
| Base edge | Base edge radius, edge levels | 4 mm, 100 |
| Bubble relief | Text relief, bubble radius, relief levels | 0.2 mm, 3 mm, 200 |
| Colors | Base color, text color, two colors | `#F8A4D8`, `#FFFFFF`, enabled |
| Key ring | Outer/inner diameter, position X / Y | 10 mm, 4 mm, −3.5 / 9 |

As in the reference, ring position values scale by **text size / 20**: at 16 mm the physical ring center is −2.8 / 7.2 mm in text coordinates. Base edge radius is internally limited to 90% of base thickness, keeping a flat underside. Thin letters can reach a lower peak as the rounded profile closes.

## Validation and examples

Reconstructed from a user-supplied 3MF and settings screenshots. The original reference file is **not distributed** here.

- Generated dimensions: approximately **67.762 × 23.621 × 5.900 mm**; reference: **67.759 × 23.617 × 5.910 mm**.
- Area overlap exceeded **99%** for seven compared horizontal sections. This does not mean identical triangle topology.
- Checked closed surfaces, one connected keychain, ring bore, both exports, one/two materials, invalid parameters, both product types, manual generation, fixed views, interactive 3D, and persistence.
- Physical printing has not been tested.

Reports and images: [`docs/`](docs/). Full-quality generated examples: [`examples/`](examples/).

```sh
npm test
npm start -- --verify
```

The UI check uses isolated test settings and temporary exports under `work/`.

## Licensing and implementation

Application code: [MIT](LICENSE). The **unmodified font** is separately licensed under [SIL OFL 1.1](assets/OFL.txt), permitting redistribution with software when its copyright and license accompany it. Copyright 2022 The Bagel Fat Project Authors. [Original font source](https://github.com/google/fonts/tree/main/ofl/bagelfatone).

Built with Electron, Three.js, Manifold, OpenType.js, HarfBuzz.js, and fflate. Dependencies retain their own licenses; see [third-party notices](THIRD_PARTY_NOTICES.md).

For source reviewers: the local renderer uses compatibility mode (`sandbox: false`) with Node integration disabled, context isolation enabled, and navigation/new windows blocked. This lowers renderer isolation.
