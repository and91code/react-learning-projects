export function assertOnline(): void {
  if (typeof navigator === "undefined" || !navigator.onLine) {
    throw new Error("An active internet connection is required.");
  }
}
