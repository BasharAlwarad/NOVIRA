// Fixed test-only values. The backend started by playwright.config.ts gets
// these instead of the real secrets; they mean nothing anywhere else.
export const BACKEND_URL = 'http://localhost:5081';
export const FRONTEND_URL = 'http://localhost:3001';
export const E2E_ADMIN_KEY = 'e2e-admin-key-not-a-secret';
export const E2E_WEBHOOK_SECRET = 'whsec_e2e_not_a_secret';
