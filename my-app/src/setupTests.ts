import '@testing-library/jest-dom/vitest';

// jsdom does not implement scrolling; pages call it when the page number changes.
window.scrollTo = (() => {}) as typeof window.scrollTo;
