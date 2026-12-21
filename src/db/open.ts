/** Demo mode shows the sample sign-in accounts. The server seeds sample data only when it runs with DEMO_MODE=1. */
export const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE === '1';
/** Shown in the UI: where the data lives. */
export const activeDatabaseName = 'Cloud database (shared)';
