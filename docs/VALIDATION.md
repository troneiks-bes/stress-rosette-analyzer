# Validation

**Method.** Each case below is solved step by step, independently of the application code. The results are typed into [`js/validation-cases.js`](../js/validation-cases.js) as fixed numbers. The application's own functions then compute the same quantities, and the two are compared with a tolerance of ±0.005 (MPa, µε or degrees).

**Result: 85 of 85 comparisons pass** over 4 stress cases and 3 rosette cases.

Reproduce it:

- in the browser, open the **Validation** tab (computed live);
- on the command line, run `npm test`.

![Validation tab](screenshots/validation.png)

## Summary

| Case | Description | Key hand result | App result |
|---|---|---|---|
| S1 | Biaxial tension with positive shear | σ1 = 120.000, σ2 = 20.000, θp1 = 26.565, σx′ = 119.641, τx′y′ = −5.981 | σ1 = 120.000, σ2 = 20.000, θp1 = 26.565, σx′ = 119.641, τx′y′ = −5.981 |
| S2 | Compression and tension with negative shear (quadrant check) | σ1 = 85.000, σ2 = −45.000, θp1 = −78.690, σx′ = 71.651, τx′y′ = −39.462 | σ1 = 85.000, σ2 = −45.000, θp1 = −78.690, σx′ = 71.651, τx′y′ = −39.462 |
| S3 | Pure shear | σ1 = 60.000, σ2 = −60.000, θp1 = 45.000, σx′ = 60.000, τx′y′ = 0.000 | σ1 = 60.000, σ2 = −60.000, θp1 = 45.000, σx′ = 60.000, τx′y′ = 0.000 |
| S4 | Equal biaxial tension (no unique principal direction) | σ1 = 50.000, σ2 = 50.000, τmax (in-plane) = 0.000 | σ1 = 50.000, σ2 = 50.000, τmax (in-plane) = 0.000 |
| R1 | Rectangular rosette on steel | σ1 = 124.176, σ2 = 47.253, θp1 = 18.435 | σ1 = 124.176, σ2 = 47.253, θp1 = 18.435 |
| R2 | Delta rosette on aluminium | σ1 = 28.680, σ2 = −7.784, θp1 = −15.000 | σ1 = 28.680, σ2 = −7.784, θp1 = −15.000 |
| R3 | Physics check: steel bar in 100 MPa uniaxial tension | σ1 = 100.000, σ2 = 0.000, θp1 = 0.000 | σ1 = 100.000, σ2 = 0.000, θp1 = 0.000 |

## Two-dimensional stress cases

### S1. Biaxial tension with positive shear

**Inputs:** σx = 100, σy = 40, τxy = 40 MPa, θ = 30°

```text
Centre     C = (100 + 40)/2                         = 70 MPa
           (σx − σy)/2                              = 30 MPa
Radius     R = √(30² + 40²) = √2500                 = 50 MPa
Principal  σ1 = 70 + 50 = 120,   σ2 = 70 − 50       = 20 MPa
Angle      2θp1 = atan2(2·40, 100 − 40) = atan2(80, 60) = 53.130°
           θp1 = 26.565°,   θp2 = θp1 − 90°         = −63.435°
Max shear  τmax = R = 50 MPa,  on θs = θp1 − 45°    = −18.435°
Absolute   σ3 = 0 < σ2, so τabs = (120 − 0)/2       = 60 MPa

Plane θ = 30°:  cos 60° = 0.5,  sin 60° = 0.866025
σx′   = 70 + 30(0.5) + 40(0.866025) = 70 + 15 + 34.641 = 119.641 MPa
τx′y′ = −30(0.866025) + 40(0.5)     = −25.981 + 20     = −5.981 MPa
σy′   = (σx + σy) − σx′             = 140 − 119.641    = 20.359 MPa

Check (invariant):  σ1·σ2 = 2400  and  σx·σy − τxy² = 4000 − 1600 = 2400  ✓
```

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| σ1 | MPa | 120.000 | 120.000 | 0.0000 ✓ |
| σ2 | MPa | 20.000 | 20.000 | 0.0000 ✓ |
| θp1 | ° | 26.565 | 26.565 | 0.0001 ✓ |
| θp2 | ° | −63.435 | −63.435 | 0.0001 ✓ |
| τmax (in-plane) | MPa | 50.000 | 50.000 | 0.0000 ✓ |
| θs (τ = +τmax) | ° | −18.435 | −18.435 | 0.0001 ✓ |
| τ absolute max | MPa | 60.000 | 60.000 | 0.0000 ✓ |
| σx′ | MPa | 119.641 | 119.641 | 0.0000 ✓ |
| σy′ | MPa | 20.359 | 20.359 | 0.0000 ✓ |
| τx′y′ | MPa | −5.981 | −5.981 | 0.0002 ✓ |

### S2. Compression and tension with negative shear (quadrant check)

**Inputs:** σx = −40, σy = 80, τxy = −25 MPa, θ = 120°

This case checks compression, negative shear, an obtuse plane angle and the **quadrant** of the principal angle.

```text
C = (−40 + 80)/2 = 20 MPa,   (σx − σy)/2 = −60 MPa
R = √(60² + 25²) = √4225 = 65 MPa
σ1 = 20 + 65 = 85 MPa,   σ2 = 20 − 65 = −45 MPa
2θp1 = atan2(2·(−25), −40 − 80) = atan2(−50, −120)   (third quadrant)
     = −180° + 22.620° = −157.380°
θp1 = −78.690°,   θp2 = θp1 + 90° = 11.310°
  (A plain arctan(−50/−120)/2 = 11.310° would wrongly give the σ2 direction.)
τmax = 65 MPa,  θs = θp1 − 45° = −123.690° ≡ 56.310°
σ1 > 0 > σ2, so τabs = τmax = 65 MPa

Plane θ = 120°:  cos 240° = −0.5,  sin 240° = −0.866025
σx′   = 20 + (−60)(−0.5) + (−25)(−0.866025) = 20 + 30 + 21.651 = 71.651 MPa
τx′y′ = −(−60)(−0.866025) + (−25)(−0.5)     = −51.962 + 12.5   = −39.462 MPa
σy′   = 40 − 71.651                                             = −31.651 MPa
```

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| σ1 | MPa | 85.000 | 85.000 | 0.0000 ✓ |
| σ2 | MPa | −45.000 | −45.000 | 0.0000 ✓ |
| θp1 | ° | −78.690 | −78.690 | 0.0001 ✓ |
| θp2 | ° | 11.310 | 11.310 | 0.0001 ✓ |
| τmax (in-plane) | MPa | 65.000 | 65.000 | 0.0000 ✓ |
| θs (τ = +τmax) | ° | 56.310 | 56.310 | 0.0001 ✓ |
| τ absolute max | MPa | 65.000 | 65.000 | 0.0000 ✓ |
| σx′ | MPa | 71.651 | 71.651 | 0.0004 ✓ |
| σy′ | MPa | −31.651 | −31.651 | 0.0004 ✓ |
| τx′y′ | MPa | −39.462 | −39.462 | 0.0005 ✓ |

### S3. Pure shear

**Inputs:** σx = 0, σy = 0, τxy = 60 MPa, θ = 45°

```text
C = 0,  R = 60,  σ1 = +60,  σ2 = −60 MPa
2θp1 = atan2(120, 0) = 90°  →  θp1 = 45°,  θp2 = −45°
τmax = 60 MPa on θs = 0° (the original faces),  τabs = 60 MPa
θ = 45°:  σx′ = 60·sin 90° = 60,  σy′ = −60,  τx′y′ = 60·cos 90° = 0
```

Physical check: pure shear is equivalent to equal tension and compression on planes at 45°.

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| σ1 | MPa | 60.000 | 60.000 | 0.0000 ✓ |
| σ2 | MPa | −60.000 | −60.000 | 0.0000 ✓ |
| θp1 | ° | 45.000 | 45.000 | 0.0000 ✓ |
| θp2 | ° | −45.000 | −45.000 | 0.0000 ✓ |
| τmax (in-plane) | MPa | 60.000 | 60.000 | 0.0000 ✓ |
| θs (τ = +τmax) | ° | 0.000 | 0.000 | 0.0000 ✓ |
| τ absolute max | MPa | 60.000 | 60.000 | 0.0000 ✓ |
| σx′ | MPa | 60.000 | 60.000 | 0.0000 ✓ |
| σy′ | MPa | −60.000 | −60.000 | 0.0000 ✓ |
| τx′y′ | MPa | 0.000 | 0.000 | 0.0000 ✓ |

### S4. Equal biaxial tension (no unique principal direction)

**Inputs:** σx = 50, σy = 50, τxy = 0 MPa, θ = 25°

```text
C = 50,  R = 0  →  σ1 = σ2 = 50 MPa, τmax = 0
Mohr's circle is a point, so θp and θs are undefined (every direction is principal).
σ3 = 0, so τabs = (50 − 0)/2 = 25 MPa
For any θ:  σx′ = σy′ = 50 MPa,  τx′y′ = 0
```

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| σ1 | MPa | 50.000 | 50.000 | 0.0000 ✓ |
| σ2 | MPa | 50.000 | 50.000 | 0.0000 ✓ |
| θp1 | ° | undefined | undefined | – ✓ |
| θp2 | ° | undefined | undefined | – ✓ |
| τmax (in-plane) | MPa | 0.000 | 0.000 | 0.0000 ✓ |
| θs (τ = +τmax) | ° | undefined | undefined | – ✓ |
| τ absolute max | MPa | 25.000 | 25.000 | 0.0000 ✓ |
| σx′ | MPa | 50.000 | 50.000 | 0.0000 ✓ |
| σy′ | MPa | 50.000 | 50.000 | 0.0000 ✓ |
| τx′y′ | MPa | 0.000 | 0.000 | 0.0000 ✓ |

## Strain rosette cases

### R1. Rectangular rosette on steel

**Inputs:** rectangular rosette, εa = 500, εb = 450, εc = 100 µε; E = 200 GPa, ν = 0.30

```text
εx = εa = 500,   εy = εc = 100 µε
γxy = 2(450) − 500 − 100 = 300 µε
centre = 300,  (εx − εy)/2 = 200,  γxy/2 = 150,  R = √(200² + 150²) = 250 µε
ε1 = 550,  ε2 = 50,  γmax = ε1 − ε2 = 500 µε
2θp1 = atan2(300, 400) = 36.870°  →  θp1 = 18.435°
εz = −(0.3/0.7)(500 + 100) = −257.143 µε

E/(1 − ν²) = 200 000/0.91 = 219 780.22 MPa
σ1 = 219 780.22 × (550 + 0.3·50)·10⁻⁶  = 219 780.22 × 565·10⁻⁶ = 124.176 MPa
σ2 = 219 780.22 × (50 + 0.3·550)·10⁻⁶  = 219 780.22 × 215·10⁻⁶ = 47.253 MPa
σx = 219 780.22 × (500 + 0.3·100)·10⁻⁶ = 116.484 MPa
σy = 219 780.22 × (100 + 0.3·500)·10⁻⁶ = 54.945 MPa
G  = 200 000/2.6 = 76 923.08 MPa,   τxy = G × 300·10⁻⁶ = 23.077 MPa
τmax = (124.176 − 47.253)/2 = 38.462 MPa
σ2 > 0 = σ3, so τabs = 124.176/2 = 62.088 MPa

Back-substitution: ε(45°) = (εx + εy + γxy)/2 = (500 + 100 + 300)/2 = 450 = εb  ✓
```

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| εx | µε | 500.000 | 500.000 | 0.0000 ✓ |
| εy | µε | 100.000 | 100.000 | 0.0000 ✓ |
| γxy | µε | 300.000 | 300.000 | 0.0000 ✓ |
| ε1 | µε | 550.000 | 550.000 | 0.0000 ✓ |
| ε2 | µε | 50.000 | 50.000 | 0.0000 ✓ |
| θp1 | ° | 18.435 | 18.435 | 0.0001 ✓ |
| γmax | µε | 500.000 | 500.000 | 0.0000 ✓ |
| εz | µε | −257.143 | −257.143 | 0.0001 ✓ |
| σx | MPa | 116.484 | 116.484 | 0.0005 ✓ |
| σy | MPa | 54.945 | 54.945 | 0.0001 ✓ |
| τxy | MPa | 23.077 | 23.077 | 0.0001 ✓ |
| σ1 | MPa | 124.176 | 124.176 | 0.0002 ✓ |
| σ2 | MPa | 47.253 | 47.253 | 0.0003 ✓ |
| τmax (in-plane) | MPa | 38.462 | 38.462 | 0.0005 ✓ |
| τ absolute max | MPa | 62.088 | 62.088 | 0.0001 ✓ |

### R2. Delta rosette on aluminium

**Inputs:** delta rosette, εa = 400, εb = −200, εc = 100 µε; E = 70 GPa, ν = 0.33

```text
εx = εa = 400 µε
εy = (2·(−200) + 2·100 − 400)/3 = −600/3 = −200 µε
γxy = 2(−200 − 100)/√3 = −600/1.732051 = −346.410 µε
centre = 100,  (εx − εy)/2 = 300,  γxy/2 = −173.205,  R = √(90 000 + 30 000) = 346.410
ε1 = 446.410,  ε2 = −246.410,  γmax = 692.820 µε
2θp1 = atan2(−346.410, 600) = −30°  →  θp1 = −15°
εz = −(0.33/0.67)(400 − 200) = −98.507 µε

E/(1 − ν²) = 70 000/0.8911 = 78 554.60 MPa
σ1 = 78 554.60 × (446.410 − 0.33·246.410)·10⁻⁶ = 78 554.60 × 365.095·10⁻⁶ = 28.680 MPa
σ2 = 78 554.60 × (−246.410 + 0.33·446.410)·10⁻⁶ = 78 554.60 × (−99.095)·10⁻⁶ = −7.784 MPa
σx = 78 554.60 × (400 − 0.33·200)·10⁻⁶ = 26.237 MPa
σy = 78 554.60 × (−200 + 0.33·400)·10⁻⁶ = −5.342 MPa
G  = 70 000/2.66 = 26 315.79 MPa,   τxy = G × (−346.410)·10⁻⁶ = −9.116 MPa
τmax = (28.680 + 7.784)/2 = 18.232 MPa = τabs  (σ1 > 0 > σ2)

Back-substitution:  ε(60°)  = εx/4 + 3εy/4 + (√3/4)γxy = 100 − 150 − 150 = −200 = εb  ✓
                    ε(120°) = εx/4 + 3εy/4 − (√3/4)γxy = 100 − 150 + 150 =  100 = εc  ✓
```

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| εx | µε | 400.000 | 400.000 | 0.0000 ✓ |
| εy | µε | −200.000 | −200.000 | 0.0000 ✓ |
| γxy | µε | −346.410 | −346.410 | 0.0002 ✓ |
| ε1 | µε | 446.410 | 446.410 | 0.0002 ✓ |
| ε2 | µε | −246.410 | −246.410 | 0.0002 ✓ |
| θp1 | ° | −15.000 | −15.000 | 0.0000 ✓ |
| γmax | µε | 692.820 | 692.820 | 0.0003 ✓ |
| εz | µε | −98.507 | −98.507 | 0.0005 ✓ |
| σx | MPa | 26.237 | 26.237 | 0.0002 ✓ |
| σy | MPa | −5.342 | −5.342 | 0.0003 ✓ |
| τxy | MPa | −9.116 | −9.116 | 0.0001 ✓ |
| σ1 | MPa | 28.680 | 28.680 | 0.0001 ✓ |
| σ2 | MPa | −7.784 | −7.784 | 0.0004 ✓ |
| τmax (in-plane) | MPa | 18.232 | 18.232 | 0.0001 ✓ |
| τ absolute max | MPa | 18.232 | 18.232 | 0.0001 ✓ |

### R3. Physics check: steel bar in 100 MPa uniaxial tension

This case works **backwards from a known stress**, so it checks the whole chain against physics rather than against the same formulas.

A steel bar (E = 200 GPa, ν = 0.30) carries σx = 100 MPa of uniaxial tension.

```text
Strains it must produce:  εx = σ/E = 500 µε,   εy = −ν·εx = −150 µε,   γxy = 0
A rectangular rosette on it would read:
  εa = 500,   εb = (500 − 150)/2 = 175,   εc = −150 µε

Analysing those readings must give back σ1 = 100, σ2 = 0, θp1 = 0°:
γxy = 2(175) − 500 − (−150) = 0
ε1 = 500,  ε2 = −150,  γmax = 650 µε,  εz = −(0.3/0.7)(350) = −150 µε  (= −νσ/E ✓)
σ1 = 219 780.22 × (500 − 45)·10⁻⁶   = 219 780.22 × 455·10⁻⁶ = 100.000 MPa ✓
σ2 = 219 780.22 × (−150 + 150)·10⁻⁶ = 0 MPa ✓
τmax = τabs = 50 MPa
```

| Quantity | Unit | Hand (expected) | App (computed) | \|Difference\| |
|---|---|---:|---:|---:|
| εx | µε | 500.000 | 500.000 | 0.0000 ✓ |
| εy | µε | −150.000 | −150.000 | 0.0000 ✓ |
| γxy | µε | 0.000 | 0.000 | 0.0000 ✓ |
| ε1 | µε | 500.000 | 500.000 | 0.0000 ✓ |
| ε2 | µε | −150.000 | −150.000 | 0.0000 ✓ |
| θp1 | ° | 0.000 | 0.000 | 0.0000 ✓ |
| γmax | µε | 650.000 | 650.000 | 0.0000 ✓ |
| εz | µε | −150.000 | −150.000 | 0.0000 ✓ |
| σx | MPa | 100.000 | 100.000 | 0.0000 ✓ |
| σy | MPa | 0.000 | 0.000 | 0.0000 ✓ |
| τxy | MPa | 0.000 | 0.000 | 0.0000 ✓ |
| σ1 | MPa | 100.000 | 100.000 | 0.0000 ✓ |
| σ2 | MPa | 0.000 | 0.000 | 0.0000 ✓ |
| τmax (in-plane) | MPa | 50.000 | 50.000 | 0.0000 ✓ |
| τ absolute max | MPa | 50.000 | 50.000 | 0.0000 ✓ |

## Additional automated checks

Run by `npm test` on many pseudo-random inputs, using methods that do not share formulas with the app:

| Check | Independent method | File |
|---|---|---|
| Stress transformation | tensor rotation σ′ = Q σ Qᵀ | `tests/stress.test.js` |
| Invariants σx′ + σy′ and σx′σy′ − τ² | unchanged by rotation | `tests/stress.test.js` |
| Principal and max-shear angles | τ = 0 on principal planes; τ = ±τmax and σ = C on shear planes | `tests/stress.test.js` |
| Rosette closed forms | general 3 × 3 solution by Cramer's rule | `tests/rosette.test.js` |
| Rosette solution | back-substitution reproduces εa, εb, εc | `tests/rosette.test.js` |
| Principal stresses | from principal strains = from σx, σy, τxy | `tests/rosette.test.js` |
