import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const supabase = createClient(
  "Your Supabase URL",
  "Your Supabase Anon Key",
);
