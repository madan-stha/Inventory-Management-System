/**
 * Whether visitors can open the app without an account (DEMO_MODE=true). All
 * business data is then replaced with fresh sample data once a day.
 */
export const isDemoOn = () => process.env.DEMO_MODE === "true";
