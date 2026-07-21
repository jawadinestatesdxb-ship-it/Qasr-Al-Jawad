import { createClient } from "@supabase/supabase-js";

// Replace these two placeholders with your real project values.
// Find them in Supabase: Settings → API
//   - Project URL
//   - anon public key
const SUPABASE_URL = "https://yspdxpkfqiirnetgvrlq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_e9yeJUEnyXDKKseqSLyBmQ_69CuQTLT";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
