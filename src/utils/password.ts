const CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';

/** A random password; each character is uniform over the charset (bytes past the last whole multiple are redrawn). */
export const generatePassword = (length: number = 16): string => {
  // Bytes at or above this limit would favour the first characters of the charset.
  const limit = 256 - (256 % CHARSET.length);
  let password = '';
  while (password.length < length) {
    const byte = crypto.getRandomValues(new Uint8Array(1))[0]!;
    if (byte < limit) password += CHARSET[byte % CHARSET.length];
  }
  return password;
};
