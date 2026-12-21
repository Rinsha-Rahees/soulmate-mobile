import * as ExpoCrypto from 'expo-crypto';

// Hermes on the SDK 51 native builds may not provide Web Crypto. Provide
// cryptographically secure random values for Supabase's PKCE verifier.
if (!globalThis.crypto) {
  Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
}
if (typeof globalThis.crypto.getRandomValues !== 'function') {
  Object.defineProperty(globalThis.crypto, 'getRandomValues', {
    value: ExpoCrypto.getRandomValues,
    configurable: true,
  });
}
