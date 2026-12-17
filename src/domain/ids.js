/**
 * Identifier generation, isolated so it can be replaced in one place.
 *
 * Legacy code used Date.now(), so two items created in the same millisecond
 * shared an id (LEGACY-BUG 5). RFC 4122 v4 UUIDs from the Web Crypto API are
 * collision-resistant and available in every supported browser and Node >= 19.
 */
export const newId = () => globalThis.crypto.randomUUID();
