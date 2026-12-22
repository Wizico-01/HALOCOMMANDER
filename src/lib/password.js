// Client-side policy check (UX only). The SAME rules are enforced again on the server
// in supabase/functions/_shared/password.ts - the server is the authority.
export function validateNewPassword(password, email = "") {
  if (typeof password !== "string" || password.length < 10) return "Use at least 10 characters.";
  if (password.length > 72) return "Use at most 72 characters.";
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (classes < 3) return "Mix at least 3 of: lowercase, uppercase, numbers, symbols.";
  const local = String(email).split("@")[0].toLowerCase();
  if (local.length >= 4 && password.toLowerCase().includes(local)) return "Password must not contain your email name.";
  return null;
}
