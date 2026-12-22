import { supabase } from "../supabase.js";

// Calls an Edge Function with the signed-in user's token.
// Returns { data, error } where error is always a plain, human-readable string.
export async function callFn(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return { data, error: null };
  let message = "Something went wrong. Please try again.";
  try {
    if (error.context && typeof error.context.json === "function") {
      const j = await error.context.json();
      if (j && typeof j.error === "string") message = j.error;
    } else if (error.message) {
      message = error.message;
    }
  } catch { /* keep generic message */ }
  return { data: null, error: message };
}