// Test-only MFA enrollment: roles that must use MFA are seeded as enrolled with a known secret, so tests can
// produce real codes. Uses the per-run random MFA_ENCRYPTION_KEY (never the real one).
import { currentStep, encryptSecret, hashRecovery, mfaRequired, totp } from "../src/lib/auth/mfa.ts";
import type { Role } from "../src/lib/auth/roles.ts";

export const TEST_TOTP_SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
export const TEST_RECOVERY = "ABCD-EFGH";
export const codeNow = () => totp(TEST_TOTP_SECRET, currentStep());

export const enrolled = () => ({ mfa: { enabled: true, secret: encryptSecret(TEST_TOTP_SECRET), recoveryHashes: [hashRecovery(TEST_RECOVERY)], lastStep: 0, enabledAt: new Date() } });
export const mfaFor = (role: Role) => (mfaRequired(role) ? enrolled() : {});
