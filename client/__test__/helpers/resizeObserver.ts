// jsdom has no ResizeObserver, which the Radix checkbox uses to measure
// itself: a test that renders one imports this file.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverStub;
