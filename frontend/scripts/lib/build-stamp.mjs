/**
 * What the app shows about its own build: the version, and the day it was built.
 * The deploy passes `#<run> (<commit>)`; the app shows it without the `#`.
 */
export function buildStamp(version, now = new Date()) {
  return {
    buildVersion: (version ?? '').replace(/^#/, ''),
    builtOn: now.toISOString().slice(0, 10),
  };
}
