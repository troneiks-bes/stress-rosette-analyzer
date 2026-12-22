# 2D Stress & Strain Rosette Analyser

An interactive web application for two-dimensional stress analysis and strain rosette reduction (EMT 5203 Experimental Stress Analysis practical exercise).

**Live app:** `https://YOUR-USERNAME.github.io/stress-rosette-analyzer/` *(replace with your link after deploying)*

It is plain HTML, CSS and JavaScript with no libraries and no build step. All calculations run in the browser.

![Stress analysis tab](docs/screenshots/stress.png)

## Features

**Two-dimensional stress analysis**
- Inputs: σx, σy, τxy (MPa) and an arbitrary plane angle θ.
- Outputs: principal stresses and directions, maximum in-plane shear stress and its planes, absolute maximum shear stress, and σx′, σy′, τx′y′ on the selected plane.
- Mohr's circle you can drag, a rotated stress element you can drag, and a plot of stress against θ. All three stay in step.

**Strain rosette analysis**
- Rectangular (0°, 45°, 90°) and delta (0°, 60°, 120°) rosettes with three measured strains, E and ν.
- Outputs: εx, εy, γxy, εz, principal strains and directions, principal stresses (plane stress).
- Gauge layout with principal directions, Mohr's circle of strain, a virtual gauge at any angle and a principal stress element.

Both tabs show the working with numbers substituted.

![Strain rosette tab](docs/screenshots/rosette.png)

## Run it

- Open `index.html` in a browser, **or** serve the folder: `python3 -m http.server 8000` and visit <http://localhost:8000>.
- Run the tests with `npm test` (Node 18 or newer; nothing to install).

## Sign conventions

| Quantity | Positive when |
|---|---|
| Normal stress σ, normal strain ε | tension / elongation |
| Shear stress τxy | it acts toward +y on the face whose outward normal is +x (and toward +x on the +y face) |
| Shear strain γxy (engineering) | the right angle between the +x and +y axes becomes smaller |
| Angles θ, φ | counter-clockwise from +x. θ is the angle to the outward normal x′ of the plane |

- Principal directions are reported in (−90°, 90°]. θp1 always belongs to σ1 (the algebraically larger value).
- **Mohr's circle:** σ to the right, **τ positive downward**. The x-face is the point (σx, τxy), and a rotation θ of the element is a rotation 2θ of the point *in the same direction*. The strain circle plots ε against γ/2 the same way.
- Units: stress in MPa, angles in degrees, strain in µε (10⁻⁶), E in GPa.

## Equations

### Stress transformation

From force equilibrium of a wedge cut from the element at angle θ:

```math
\sigma_{x'} = \frac{\sigma_x+\sigma_y}{2} + \frac{\sigma_x-\sigma_y}{2}\cos 2\theta + \tau_{xy}\sin 2\theta
```
```math
\sigma_{y'} = \frac{\sigma_x+\sigma_y}{2} - \frac{\sigma_x-\sigma_y}{2}\cos 2\theta - \tau_{xy}\sin 2\theta
```
```math
\tau_{x'y'} = -\frac{\sigma_x-\sigma_y}{2}\sin 2\theta + \tau_{xy}\cos 2\theta
```

### Principal stresses, maximum shear and Mohr's circle

Eliminating θ gives a circle, (σx′ − C)² + τx′y′² = R², with

```math
C = \frac{\sigma_x+\sigma_y}{2}, \qquad R = \sqrt{\left(\frac{\sigma_x-\sigma_y}{2}\right)^2 + \tau_{xy}^2}
```
```math
\sigma_{1,2} = C \pm R, \qquad \theta_{p1} = \tfrac{1}{2}\,\mathrm{atan2}(2\tau_{xy},\ \sigma_x-\sigma_y), \qquad \theta_{p2} = \theta_{p1} \pm 90^\circ
```

- Maximum in-plane shear: τmax = R, on θs = θp1 − 45° (positive sense), where σ = C.
- Absolute maximum shear: in plane stress σ3 = 0, so τabs = [max(σ1, 0) − min(σ2, 0)] / 2.
- `atan2` is used instead of `arctan` so that the angle lands in the correct quadrant.
- If R = 0 the circle is a point: every direction is principal and θp is reported as undefined.

### Strain rosettes

A gauge at angle φ measures only the normal strain along its own axis:

```math
\varepsilon(\phi) = \varepsilon_x\cos^2\phi + \varepsilon_y\sin^2\phi + \gamma_{xy}\sin\phi\cos\phi
```

Writing this once per gauge and solving the three equations gives:

| Rosette | εx | εy | γxy |
|---|---|---|---|
| Rectangular 0/45/90 | εa | εc | 2εb − εa − εc |
| Delta 0/60/120 | εa | (2εb + 2εc − εa) / 3 | 2(εb − εc) / √3 |

```math
\varepsilon_{1,2} = \frac{\varepsilon_x+\varepsilon_y}{2} \pm \sqrt{\left(\frac{\varepsilon_x-\varepsilon_y}{2}\right)^2 + \left(\frac{\gamma_{xy}}{2}\right)^2}, \qquad \theta_p = \tfrac{1}{2}\,\mathrm{atan2}(\gamma_{xy},\ \varepsilon_x-\varepsilon_y)
```

### Hooke's law in plane stress

```math
\sigma_1 = \frac{E}{1-\nu^2}\left(\varepsilon_1+\nu\varepsilon_2\right), \qquad \sigma_2 = \frac{E}{1-\nu^2}\left(\varepsilon_2+\nu\varepsilon_1\right)
```

σx and σy follow the same form using εx and εy; τxy = G·γxy with G = E / [2(1 + ν)]. The out-of-plane strain is εz = −ν(εx + εy)/(1 − ν), which is not zero even though σz is. The principal stress directions coincide with the principal strain directions because the material is isotropic.

Unit conversion used in the code: σ [MPa] = (E [GPa] × 1000) × ε [µε] × 10⁻⁶.

## Assumptions and limitations

- Homogeneous, isotropic, linear-elastic material; small strains; static loading.
- Plane stress: the rosette is on a traction-free surface (σz = τxz = τyz = 0).
- All three gauges see the same, uniform strain state.
- Readings are already corrected for temperature, transverse sensitivity and lead-wire effects.
- Gauge a is aligned with +x. If it is bonded at another angle to your reference axis, add that angle to the reported directions.
- There is no yield or failure check; results apply only while the material stays elastic.
- Accepted material constants: E > 0 and −1 < ν ≤ 0.5.

## Validation

Expected values were worked out step by step, independently of the code, and stored as fixed numbers. The app computes its own values, and 85 of 85 comparisons agree within ±0.005. Summary (stresses in MPa):

| Case | Inputs | Expected (hand) | Computed (app) | Match |
|---|---|---|---|:---:|
| **S1** | σx = 100, σy = 40, τxy = 40 MPa; θ = 30° | σ1 = 120<br>σ2 = 20<br>θp1 = 26.565°<br>σx′ = 119.641<br>τx′y′ = −5.981 | σ1 = 120<br>σ2 = 20<br>θp1 = 26.565°<br>σx′ = 119.641<br>τx′y′ = −5.981 | ✓ |
| **S2** | σx = −40, σy = 80, τxy = −25 MPa; θ = 120° | σ1 = 85<br>σ2 = −45<br>θp1 = −78.69°<br>σx′ = 71.651<br>τx′y′ = −39.462 | σ1 = 85<br>σ2 = −45<br>θp1 = −78.69°<br>σx′ = 71.651<br>τx′y′ = −39.462 | ✓ |
| **S3** | σx = 0, σy = 0, τxy = 60 MPa; θ = 45° | σ1 = 60<br>σ2 = −60<br>θp1 = 45°<br>σx′ = 60<br>τx′y′ = 0 | σ1 = 60<br>σ2 = −60<br>θp1 = 45°<br>σx′ = 60<br>τx′y′ = 0 | ✓ |
| **S4** | σx = 50, σy = 50, τxy = 0 MPa; θ = 25° | σ1 = 50<br>σ2 = 50<br>θp1 = undefined<br>τmax = 0 | σ1 = 50<br>σ2 = 50<br>θp1 = undefined<br>τmax = 0 | ✓ |
| **R1** | rectangular; εa, εb, εc = 500, 450, 100 µε; E = 200 GPa; ν = 0.3 | σ1 = 124.176<br>σ2 = 47.253<br>θp1 = 18.435° | σ1 = 124.176<br>σ2 = 47.253<br>θp1 = 18.435° | ✓ |
| **R2** | delta; εa, εb, εc = 400, −200, 100 µε; E = 70 GPa; ν = 0.33 | σ1 = 28.68<br>σ2 = −7.784<br>θp1 = −15° | σ1 = 28.68<br>σ2 = −7.784<br>θp1 = −15° | ✓ |
| **R3** | rectangular; εa, εb, εc = 500, 175, −150 µε; E = 200 GPa; ν = 0.3 | σ1 = 100<br>σ2 = 0<br>θp1 = 0° | σ1 = 100<br>σ2 = 0<br>θp1 = 0° | ✓ |

**Full working and every compared quantity: [docs/VALIDATION.md](docs/VALIDATION.md).** The same comparison runs live in the app's Validation tab and in `npm test`, which also checks the formulas against tensor rotation and a general 3 × 3 rosette solution.

## Project structure

```text
index.html               page layout
css/style.css            styling
js/stress-core.js        stress transformation and principal values (pure functions)
js/rosette-core.js       rosette reduction and Hooke's law (pure functions)
js/validation-cases.js   hand-calculated expected values
js/mohr-circle.js        interactive Mohr's circle (stress and strain)
js/stress-element.js     rotating stress element
js/transform-plot.js     stress against plane angle
js/rosette-view.js       gauge layout drawing
js/svg-utils.js          drawing and number-format helpers
js/app.js                connects inputs, calculations and graphics
tests/                   automated tests (node:test)
docs/                    validation report and screenshots
```

## Deploy with GitHub Pages

1. Push these files to a **public** GitHub repository, with `index.html` at the top level.
2. In the repository open **Settings → Pages**, choose **Deploy from a branch**, then branch `main` and folder `/ (root)`, and save.
3. After a minute or two the app is live at `https://<username>.github.io/<repository>/`.
