-- Run in Supabase SQL Editor to inspect current public-schema columns.
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('scans', 'scan_results')
order by table_name, ordinal_position;
