# 3D-bibliotheek

Modellen voor overgangen en animaties op de Schultheis-site: Loveli-producten en kappersspullen.
Alles is in code gemodelleerd met three.js, op ware grootte en met één set materialen, zodat ze naast
elkaar als één familie ogen. Elk model staat ook als GLB in `models/`, voor Blender, Spline of een
andere 3D-tool.

Bekijken: open `3d/index.html` direct in de browser, of ga op de site naar `/3d/`. Daar draait elk
model rond, beweegt het bij hover en kun je het in een viewer van alle kanten bekijken.

## De modellen

| Model | Bestand | Beweging (knooppunt in de GLB) |
| --- | --- | --- |
| Loveli deodorant 75 ml | `loveli-deodorant.glb` | Dop eraf (`capPivot`) |
| Loveli shampoo 200 ml | `loveli-shampoo.glb` | Klepje open (`capHinge`) |
| Loveli.men shampoo 200 ml | `loveli-men-shampoo.glb` | Klepje open (`capHinge`) |
| Loveli conditioner 200 ml (tube) | `loveli-conditioner.glb` | |
| Loveli leave-in conditioner 100 ml (tube) | `loveli-leave-in.glb` | |
| Loveli haarolie 30 ml met pipet | `loveli-hair-oil.glb` | Pipet eruit (`dropper`) |
| Loveli droogshampoo 40 g (strooibus) | `loveli-dry-shampoo.glb` | Dop eraf (`capPivot`) |
| Loveli lippenbalsem 10 ml | `loveli-lip-balm.glb` | Deksel eraf (`lidPivot`) |
| Loveli face mist 100 ml | `loveli-face-mist.glb` | Kapje eraf (`overcapPivot`) |
| Kappersschaar 6 inch | `salon-schaar.glb` | Open (`bladeA`, `bladeB`) |
| Knipkam met logo | `salon-kam.glb` | |
| Ronde borstel | `salon-ronde-borstel.glb` | |
| Paddle-borstel | `salon-paddle-borstel.glb` | |
| Föhn | `salon-fohn.glb` | |
| Stijltang met logo | `salon-stijltang.glb` | Open (`armFrontHinge`, `armBackHinge`) |
| Tondeuse | `salon-tondeuse.glb` | |
| Waterverstuiver | `salon-spuitfles.glb` | Trekker in (`trigger`) |
| Handspiegel | `salon-handspiegel.glb` | |
| Verfkom met kwast | `salon-verfkom.glb` | Kwast eruit (`brush`) |
| Sectieklem | `salon-sectieklem.glb` | Open (`jawTopHinge`, `jawBottomHinge`) |
| Kappersstoel | `salon-kappersstoel.glb` | Omhoog en draaien (`seat`) |

`models/index.json` zet dezelfde gegevens op een rij, met de maten in meters.

## Afspraken

- Maten in meters, zoals glTF dat verwacht. In tools die in centimeters werken schaal je ×100.
- Y is omhoog, de mooiste kant (het etiket) kijkt naar +z.
- Het midden van het model ligt in de oorsprong, zodat het mooi om zijn as draait.
- Een knooppunt met een beweging draait of schuift om zijn eigen oorsprong: daar zit het scharnier.

## In de site gebruiken

### Als code (voor overgangen die meebewegen met scrollen)

Zo is ook het deootje op de homepage gemaakt. Importeer uit `3d/src/index.js` en bundel met esbuild:

```js
import { ready, create } from './3d/src/index.js';

await ready();                          // lettertype en logo's laden
const shampoo = create('loveli-shampoo');
scene.add(shampoo);

// t van 0 (rust) tot 1, bijvoorbeeld uit de scrollpositie
shampoo.userData.pose.apply(t);
```

Elk model heeft in `userData`:

- `size`: breedte, hoogte en diepte in meters;
- `view`: `{ yaw, pitch }`, de kijkhoek waarin het model het mooist is;
- `pose`: alleen bij modellen met een beweging, `{ label, apply(t) }`.

Bundelen, zoals voor de homepage:

```sh
npx esbuild jouw-bestand.js --bundle --minify --format=iife --loader:.png=dataurl --loader:.woff2=dataurl --outfile=jouw-bestand.min.js
```

### Als GLB

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltf = await new GLTFLoader().loadAsync('3d/models/salon-schaar.glb');
scene.add(gltf.scene);
gltf.scene.getObjectByName('bladeA').rotation.z = -.15;   // schaar een stukje open
```

In Blender of Spline animeer je dezelfde knooppunten uit de tabel hierboven.

## Bestanden

| Pad | Inhoud |
| --- | --- |
| `index.html` | De showcase |
| `library.js` | Gebundelde showcase met three.js (gebouwd uit `src/`) |
| `models/` | Elk model als GLB, plus `index.json` |
| `src/index.js` | Lijst van alle modellen, `ready()` en `create(id)` |
| `src/models/loveli.js` | De Loveli-producten |
| `src/models/salon.js` | De kappersspullen en de stoel |
| `src/materials.js` | De gedeelde materialen en kleuren (inkt, mosgroen, Loveli-roze) |
| `src/labels.js` | Etiketten in Loveli-stijl en het Schultheis-logo, getekend op canvas |
| `src/util.js` | Hulpfuncties: profielen met afgeronde hoeken, parametrische vormen, uitzetten |
| `src/showcase.js` | De code achter de showcase |
| `src/export-entry.js`, `tools/export-glb.mjs` | Maken de GLB-bestanden |

## Opnieuw bouwen

```sh
cd 3d
npm install
npm run build      # library.js voor de showcase
npm run export     # alle GLB-bestanden en models/index.json
```

Voor het exporteren is Playwright met Chromium nodig: `npm i -D playwright && npx playwright install chromium`.
Eén model opnieuw: `node tools/export-glb.mjs salon-schaar`.

## Bronnen

- **three.js** r186 (MIT).
- **Montserrat** (SIL Open Font License), via `@fontsource/montserrat`, voor de tekst op de etiketten.
- **Loveli-logo** van loveli.care, **Schultheis-logo** van schultheis.nl (beide in `img/`).
- De modellen zelf zijn in deze repo gemaakt, naar de echte verpakkingen en gereedschappen.
