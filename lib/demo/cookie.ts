/**
 * Marks a visitor who is trying the app without an account. Readable from the
 * middleware and the browser, so it carries no data: a forged value only ever
 * unlocks the built-in sample data.
 */
export const DEMO_COOKIE = "jobly-demo";
export const DEMO_APPS_COOKIE = "jobly-demo-apps";
export const DEMO_RESUME_COOKIE = "jobly-demo-resume";
