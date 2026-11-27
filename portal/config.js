/*
  Staff portal configuration.

  Leave both values empty to run in DEMO MODE: sample data, stored only in
  this browser. Never enter real student data in demo mode.

  To go live, create a free Supabase project (https://supabase.com), run
  portal/supabase/schema.sql in its SQL editor, then paste the project URL
  and the "anon public" key below (Project Settings → API).
  The anon key is safe to publish: access is controlled by the row-level
  security rules in schema.sql.
*/
window.RVHSS_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  academicYear: '2026-27'
};
