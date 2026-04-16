# text-visual-diff

Compare HTML source against plain text and highlight the differences.

## Commands

After making any changes, run the following to verify your work:

```sh
npm run check
npm run build
npm test
```

- `npm run check` — formats, lints, and applies safe fixes via Biome
- `npm run build` — type-checks with `tsc --noEmit`, bundles with Vite, copies theme CSS
- `npm test` — runs all unit tests with Vitest
- `npm run lint` — checks formatting and lint rules without writing fixes
- `npm run format` — formats files in place via Biome
- `npm run docs` — generates API docs with TypeDoc (output in `docs/`)

## Comment maintenance

Whenever you update a function — whether changing its signature, behaviour, or
return values — update its JSDoc comment at the same time. Public API types
and functions in `src/index.ts`, `src/react.ts`, and `src/stimulus.ts` must
always have accurate JSDoc that describes what the function does, its
parameters, and its return value. After updating comments, re-run
`npm run docs` to regenerate the markdown documentation.
