/** FAST Code account password login. Admin login stays on /admin. */

export const FAST_CODE_ACCOUNT_SESSION_COOKIE = "fast_code_account_session";

/** Absolute session lifetime: 7 days. */
export const FAST_CODE_ACCOUNT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

/** Set/reset password links expire after 24 hours. */
export const FAST_CODE_PASSWORD_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export const FAST_CODE_PASSWORD_MIN_LENGTH = 10;
export const FAST_CODE_PASSWORD_MAX_LENGTH = 200;

export const FAST_CODE_LOGIN_MAX_FAILURES = 5;
export const FAST_CODE_LOGIN_LOCK_MS = 15 * 60 * 1000;

export const FAST_CODE_EMAIL_MAX_PER_WINDOW = 5;
export const FAST_CODE_EMAIL_WINDOW_MS = 60 * 60 * 1000;

export const ACCOUNT_LOGIN_PATH = "/account/login";
export const ACCOUNT_FORGOT_PATH = "/account/forgot";
export const ACCOUNT_SET_PASSWORD_PATH = "/account/set-password";
export const ACCOUNT_CHANGE_PASSWORD_PATH = "/account/change-password";

export const BCRYPT_COST = 12;

export const SAMPLE_FAST_CODE = "rm22";
export const SAMPLE_ACCOUNT_EMAIL = "sample.rm22@example.com";
export const SAMPLE_SET_PASSWORD_TOKEN = "sample-set-password-token-rm22-local-only";
