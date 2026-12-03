// Turning passwords into hashes (and checking them) with bcrypt.
// We never store or return the real password, only its hash.
import bcrypt from "bcryptjs";

/** How much work bcrypt does per hash (higher = slower to guess, slower to check). */
const ROUNDS = 10;

/** Turn a password into a hash to store in the database. */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ROUNDS);
}

/** True if the password matches the stored hash (used at login). */
export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
