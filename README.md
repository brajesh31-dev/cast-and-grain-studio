# Cast & Grain — Object Studies

![Original Cast & Grain composite concept drawing](src/assets/cover.svg)

A fictional independent industrial-object research studio, implemented as an original multipage static website template. Four small objects each have an independent form study, assembly view and detail drawing. The design relies on graphite green, warm paper, ochre and technical cobalt annotation strokes. The collection uses an editorial serif paired with compact catalogue labels and broad product boards, not a generic portfolio grid.

This is not an actual studio, manufacturer, commercial catalogue or native Framer project. No real customers, commissions, sales metrics, endorsements, products for sale or measured engineering performance are claimed. The drawings explain design intent and are not construction, fit, load or manufacturing specifications.

## Contents

- [Collection](#collection)
- [Start locally](#start-locally)
- [Interaction](#interaction)
- [Edit the template](#edit-the-template)
- [Accessibility and privacy](#accessibility-and-privacy)
- [Verification and deployment](#verification-and-deployment)
- [Provenance](#provenance)

## Collection

| Study | Context | Material | Design question |
|---|---|---|---|
| Rest | Desk | Cork | How much form is needed to create a visible resting place? |
| Orbit | Desk | Aluminium | Can a circular mass suggest a grip without additional ornament? |
| Span | Shelf | Wood | Can a vertical plane create order without becoming dominant? |
| Tess | Shelf | Aluminium | How does repetition transform a shallow perimeter? |

Fourteen original SVG assets include twelve separate concept views, the composite cover and favicon. Their geometry and shading are authored directly with vector paths. The views are intentionally different: form establishes silhouette, assembly separates conceptual layers and detail enlarges the visual material junction. A comparison route presents the objects' individual tradeoffs without claiming which is objectively superior.

The home route introduces the fictional exhibition and links studies; the object index offers category, material and free-text filtering; each detail has three views and an independent design narrative; the comparison board lets a reader select two distinct entries; Studio explains the research approach; Privacy describes the local-only boundaries; a custom no-index 404 returns a reader to the index.

## Start locally

Python 3 standard library and Node 24 are used for generation and tests. The deployed site itself has no third-party runtime dependencies.

```sh
python3 tools/art.py
python3 tools/build.py
python3 tools/verify.py --deterministic
node tools/model-check.mjs
node tools/interaction-check.mjs
python3 tools/preview-check.py
```

The source base URL is a GitHub project path. To serve directly at the root of a local static server, temporarily set the catalogue base URL to a root URL, regenerate and restore the intended deployment value before committing. The real-browser runner mounts the exact configured project prefix on a loopback server.

## Interaction

The index uses an AND intersection of use, material and case-insensitive trimmed text. Empty results display a clear reset action. Initial query parameters can set valid filter values, which makes existing links to a filtered study useful; the app never writes filter text to the URL, network or storage. The detail viewer uses native labelled buttons with tab semantics, one roving focus target, arrow navigation with wrapping, Home/End and matching panels. Without JavaScript all three captioned illustrations remain readable.

The comparison board uses native selects. It rejects duplicate selection as a distinct pair and shows a meaningful one-object message. No selection, one selection and two selections are intentional states; Clear resets both. The model filters unknown slugs and limits the display to two distinct objects. Neither comparison nor filters store user values.

```mermaid
flowchart LR
    A[Native index filters] --> B[Pure AND model]
    B --> C[Visible cards / result count]
    D[View tab or arrow key] --> E[One active panel]
    F[Two object selects] --> G[Distinct bounded model]
    G --> H[Visible comparison / status]
```

## Edit the template

The catalogue file `src/catalog.json` supplies stable slugs, title, number, context, material, summary and independently written design question, approach, tradeoff, detail and three captions. The art source `tools/art.py` produces each slug's form, assembly and detail assets. A new case must have all three authored images and an original substantive question and tradeoff; do not recycle generic prose or recolour one image. Add its material or use to the builder's filter options, and review the model and fixtures for the altered roster.

Edit the source rather than hand-editing generated files. The base URL changes all internal project prefixes and metadata; regenerate and verify route consistency. The typography is native system serif and sans stacks. No dependency installation or font redistribution is included.

## Accessibility and privacy

Each route has one H1, main landmark and skip link. Visible focus, native form controls, accessible labels and live result/status text support keyboard reading. Mobile navigation is toggled by a button and Escape returns focus. The comparison controls are hidden when JavaScript is unavailable; the full original cards remain visible. The three-view control similarly enhances a full static set. Images have dimensions and concept-specific explanatory alt text. Reduced-motion preference removes the modest card transition. Responsive columns collapse into single-column layouts and no art requires text embedded inside an image.

The site contains no forms that submit, accounts, analytics, remote media, audio, booking, payment or external data sharing. A restrictive CSP forbids network connections, forms and embedded objects. No browser storage is used. Platform access logs, if any, are independent of the template.

## Verification and deployment

The static validator checks canonical routes, sitemap, local resources, labels, ARIA references, noindex 404, CSP, SVG security and all four three-view sets. Two fresh builds are byte-compared with the generated site. The pure model test exercises intersection, empty result, duplicate/unknown comparisons and stage bounds. The synthetic DOM test executes the actual app module and checks real state changes; it is not a layout/browser test. The HTTP preview compares all generated bytes. A separate genuine CDP browser suite uses already-installed Chrome at 930, 390 and 320 pixels, normal and reduced motion, real keyboard, pointer and touch, and rejects missing resources, external requests, downloads and runtime errors.

The [verified live source preview](https://brajesh31-dev.github.io/cast-and-grain-studio/) uses pinned GitHub Actions Pages, static verification and CodeQL workflows. Deployment is a separate job gated by exact verified output and hosted browser success. No release, registry package or licence grant is made.

At exact source commit `1f08b0bff5e9bb9e7700f7f1064f712484ac9285`, the [actual hosted browser job](https://github.com/brajesh31-dev/cast-and-grain-studio/actions/runs/52243658487/job/161558663631) logged 60 successful route/viewport/motion checks; intersecting filters, deep link, native tabs/keyboard/touch, comparison duplicate/reset, 404 and no external requests/downloads/errors. [Pages](https://github.com/brajesh31-dev/cast-and-grain-studio/actions/runs/52243658487) deployed successfully on attempt two after Pages was enabled; [CodeQL](https://github.com/brajesh31-dev/cast-and-grain-studio/actions/runs/52243658512) succeeded. All 29 directly reachable generated files matched exact bytes and an unknown route returned genuine HTTP 404. Live visual review confirmed Rest’s keyboard ArrowRight moved from Form to the independently drawn Assembly view and choosing Rest/Orbit rendered the correct Cork/Aluminium comparison. All four open security alert lists were empty. Original source preview only; no licence grant or registry publication.

## Provenance

All illustrations and text are original fictional demonstration materials. No proprietary template, third-party assets or commercial product designs are reproduced. See [NOTICE.md](NOTICE.md), [Editor guide](docs/EDITOR.md), [Design](docs/DESIGN.md), [Interactions](docs/INTERACTION.md), [Accessibility](docs/ACCESSIBILITY.md), [Testing](docs/TESTING.md) and [Deployment](docs/DEPLOYMENT.md).
