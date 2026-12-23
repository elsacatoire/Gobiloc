# Run the Project

## Installation

First, install the project dependencies:

```bash
npm install
```

Then, build the project:

```bash
npm run build
```

## Running the Project

To start the development server, use one of the following commands:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Once the server is running, open [http://localhost:3000](http://localhost:3000) to view and interact with the app.

This project is developed with a mobile-first approach. Although accessible on larger screens, it is optimized for smartphones.

## Tests

### Run tests Jest
Few unit frontend tests are present, in order to run them:

```bash
npm run test
```

## Quality: scripts

Every check has a script in `package.json`:

```bash
npm run typecheck      # TypeScript, no output files
npm run lint           # ESLint (next lint)
npm run format         # Biome: format, sort imports and apply safe fixes
npm run format:check   # Biome: same checks without writing, as in CI
npm run test           # Jest
npm run build          # production build
npm run check          # all of the above, in that order
```

From the repository root, `make check` runs these and the backend checks.
