ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'staff';
UPDATE public.admins SET role = 'owner';
ALTER TABLE public.admins ADD CONSTRAINT admins_role_check CHECK (role IN ('owner', 'staff'));

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from auth.users u
    join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and a.role = 'owner'
  )
$function$;

CREATE OR REPLACE FUNCTION public.is_staff()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from auth.users u
    join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and a.role in ('owner', 'staff')
  )
$function$;
REVOKE EXECUTE ON FUNCTION public.is_staff() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated, service_role;

-- The panel must always keep at least one owner.
CREATE OR REPLACE FUNCTION public.admins_keep_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner' or lower(new.email) <> lower(old.email)) then
    if not exists (select 1 from public.admins where role = 'owner' and email <> old.email) then
      raise exception 'No se puede quitar a la última dueña';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $function$;
DROP TRIGGER IF EXISTS admins_keep_owner ON public.admins;
CREATE TRIGGER admins_keep_owner BEFORE UPDATE OR DELETE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.admins_keep_owner();

-- Staff may read these tables; only owners write them directly (one policy per command).
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['clients','appointments','services','staff','rewards','feedback','checkins'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Admins manage ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((select public.is_staff()))', 'Team reads ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()))', 'Owners insert ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()))', 'Owners update ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((select public.is_admin()))', 'Owners delete ' || t, t);
  END LOOP;
END $$;