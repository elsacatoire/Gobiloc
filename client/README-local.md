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

## Quality : Biome Linter Commands

### Format Files
To format the files automatically:

```bash
npx biome format --write .
```

### Lint Files
To lint the files:

```bash
npx biome lint .
```

### Run Format, Lint, and Apply Safe Fixes
To run format, lint, and apply safe corrections:

```bash
npx biome check --write .
```

### Check All Files for CI Environments
For running checks (format, lint, etc.) in CI environments:

```bash
npx biome ci .
```

---

Gobiloc team
