/* Parser-blocking fallback for the Supabase UMD CDN. */
if (!window.supabase || typeof window.supabase.createClient !== 'function') {
  document.write('<script src="https://unpkg.com/@supabase/supabase-js@2"><\\/script>');
}
