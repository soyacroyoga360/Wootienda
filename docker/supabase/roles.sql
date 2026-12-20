-- La imagen supabase/postgres crea estos roles sin la contraseña que usan
-- auth, rest y storage. Se ejecuta solo al crear la base por primera vez.
\set pgpass `echo "$POSTGRES_PASSWORD"`

ALTER USER authenticator WITH PASSWORD :'pgpass';
ALTER USER supabase_auth_admin WITH PASSWORD :'pgpass';
ALTER USER supabase_storage_admin WITH PASSWORD :'pgpass';
