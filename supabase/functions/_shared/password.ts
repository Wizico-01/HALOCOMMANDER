// 56 symbols, no look-alikes (0 O 1 l I). 256 % 56 != 0, so we use rejection sampling: no modulo bias.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

export function randomChars(n: number, fill: (b: Uint8Array) => void = (b) => crypto.getRandomValues(b)): string {
  const limit = 256 - (256 % ALPHABET.length);
  let out = "";
  while (out.length < n) {
    const buf = new Uint8Array(Math.min(Math.max(n * 2, 16), 4096)); // getRandomValues is capped at 65,536 bytes
    fill(buf);
    for (const b of buf) if (b < limit && out.length < n) out += ALPHABET[b % ALPHABET.length];
  }
  return out;
}

export function companySlug(name: string): string {
  const s = name.normalize("NFKD").replace(/[^A-Za-z0-9]/g, "").slice(0, 14);
  return s || "Company";
}

// "SecureMove@2026-" + 8 cryptographically random characters (~46 bits), guaranteed to contain
// lowercase, uppercase and a digit so it passes strict Auth password rules.
// (8 random characters instead of the 4 in the spec's example: the company name and year are guessable,
//  so the random part must carry the strength.)
export function generateTempPassword(companyName: string, year = new Date().getUTCFullYear()): string {
  for (;;) {
    const r = randomChars(8);
    if (/[a-z]/.test(r) && /[A-Z]/.test(r) && /[0-9]/.test(r)) return `${companySlug(companyName)}@${year}-${r}`;
  }
}

// Same policy as src/lib/password.js. The server is the authority.
export function validateNewPassword(password: unknown, email = ""): string | null {
  if (typeof password !== "string" || password.length < 10) return "Use at least 10 characters.";
  if (password.length > 72) return "Use at most 72 characters.";
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (classes < 3) return "Mix at least 3 of: lowercase, uppercase, numbers, symbols.";
  const local = email.split("@")[0].toLowerCase();
  if (local.length >= 4 && password.toLowerCase().includes(local)) return "Password must not contain your email name.";
  return null;
}
