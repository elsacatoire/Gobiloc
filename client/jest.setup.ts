// Runs before each test file (setupFilesAfterEnv in jest.config.ts).

// The matchers on DOM nodes (toBeInTheDocument, toHaveTextContent…).
import "@testing-library/jest-dom";

// jsdom has no ResizeObserver, which the Radix checkbox uses to measure
// itself.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverStub;
