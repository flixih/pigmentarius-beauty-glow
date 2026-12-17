
create table public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.admins to authenticated;
grant all on public.admins to service_role;
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from auth.users u
    join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  )
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

create policy "Admins manage admins" on public.admins for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.admins (email) values ('roylnrl2006@gmail.com');

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  phone text not null unique,
  email text,
  language text not null default 'es' check (language in ('es','en')),
  birthday_month int check (birthday_month between 1 and 12),
  wants_conversation text not null default 'depends' check (wants_conversation in ('chatty','quiet','depends')),
  sms_opt_in boolean not null default false,
  sms_opt_in_at timestamptz,
  sms_opted_out_at timestamptz,
  source text not null default 'website' check (source in ('website','walk-in','referral','instagram')),
  first_visit_at timestamptz,
  last_visit_at timestamptz,
  visit_count int not null default 0,
  stamps int not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  services text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name_es text not null,
  name_en text not null,
  category text not null check (category in ('hair_color','keratin','cut','brows','microblading','permanent_makeup','nails','waxing','laser','facial')),
  rebook_after_days int not null default 42,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  staff_id uuid references public.staff(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  start_at timestamptz,
  end_at timestamptz,
  status text not null default 'requested' check (status in ('requested','confirmed','cancelled','rescheduling','arrived','completed','no_show')),
  confirmed_by_client boolean not null default false,
  reminder_sent_at timestamptz,
  review_request_sent_at timestamptz,
  completed_at timestamptz,
  preferred_date date,
  preferred_window text check (preferred_window in ('morning','midday','afternoon')),
  notes text,
  created_by text not null default 'staff' check (created_by in ('client','staff')),
  created_at timestamptz not null default now()
);
create index appointments_client_idx on public.appointments (client_id, start_at desc);
create index appointments_start_idx on public.appointments (start_at);
create index appointments_status_idx on public.appointments (status);
create index appointments_staff_idx on public.appointments (staff_id);
create index appointments_service_idx on public.appointments (service_id);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  type text not null check (type in ('second_visit','loyalty','birthday','winback','manual')),
  description text not null default '',
  value_type text not null check (value_type in ('percent','amount')),
  value numeric not null,
  code text not null unique,
  expires_at timestamptz,
  redeemed_at timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index rewards_client_idx on public.rewards (client_id, created_at desc);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id) on delete set null,
  client_id uuid not null references public.clients(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  owner_followed_up boolean not null default false,
  created_at timestamptz not null default now()
);
create index feedback_client_idx on public.feedback (client_id);
create index feedback_appointment_idx on public.feedback (appointment_id);

create table public.sms_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  phone text not null,
  direction text not null check (direction in ('out','in')),
  body text not null,
  type text not null default 'other' check (type in ('confirmation','reminder','review','second_visit','loyalty','rebook','winback','birthday','campaign','welcome','owner_alert','other')),
  status text not null check (status in ('queued','sent','failed','received')),
  twilio_sid text,
  error text,
  send_after timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index sms_client_idx on public.sms_messages (client_id, created_at desc);
create index sms_status_idx on public.sms_messages (status, created_at);

create table public.sms_templates (
  key text primary key,
  body_es text not null,
  body_en text not null,
  updated_at timestamptz not null default now()
);

create table public.settings (
  id boolean primary key default true check (id),
  second_visit_value numeric not null default 15,
  second_visit_value_type text not null default 'percent' check (second_visit_value_type in ('percent','amount')),
  second_visit_valid_days int not null default 30,
  stamps_for_reward int not null default 5,
  loyalty_reward_value numeric not null default 15,
  loyalty_reward_value_type text not null default 'amount' check (loyalty_reward_value_type in ('percent','amount')),
  loyalty_valid_days int not null default 90,
  birthday_reward_value numeric not null default 10,
  birthday_reward_value_type text not null default 'percent' check (birthday_reward_value_type in ('percent','amount')),
  winback_after_days int not null default 60,
  winback_value numeric not null default 10,
  winback_value_type text not null default 'percent' check (winback_value_type in ('percent','amount')),
  winback_valid_days int not null default 21,
  quiet_hours_start time not null default '09:00',
  quiet_hours_end time not null default '19:00',
  owner_alert_phone text,
  google_review_url text not null default 'https://search.google.com/local/writereview?placeid=ChIJr6bU3BSwAowRq9NaOYQ_8uw',
  salon_phone text not null default '(787) 826-1684',
  salon_address text not null default 'Plaza del Valle Mall, Suite 1, Añasco',
  booking_link text not null default 'https://pigmentariuspr.com/reservar',
  sms_from_number text,
  inbound_webhook_token text not null default replace(gen_random_uuid()::text, '-', '')
);
insert into public.settings (id) values (true);

do $$
declare t text;
begin
  foreach t in array array['clients','staff','services','appointments','rewards','feedback','sms_messages','sms_templates','settings'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Admins manage %s" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t, t);
  end loop;
end $$;

insert into public.services (name_es, name_en, category, rebook_after_days, sort_order) values
 ('Corte de Cabello','Haircut','cut',42,1),
 ('Coloración','Hair Color','hair_color',42,2),
 ('Highlights & Balayage','Highlights & Balayage','hair_color',42,3),
 ('Keratina','Keratin Treatment','keratin',90,4),
 ('Botox Capilar','Hair Botox','keratin',90,5),
 ('Cirugía Plástica Capilar','Hair Repair Treatment','keratin',90,6),
 ('Brazilian Blowout','Brazilian Blowout','keratin',90,7),
 ('Microblading','Microblading','microblading',45,8),
 ('Diseño de Cejas','Brow Design','brows',21,9),
 ('Sombreado de Cejas (Ombré)','Brow Shading (Ombré)','permanent_makeup',45,10),
 ('Wax de Cejas','Brow Wax','waxing',28,11),
 ('Maquillaje Permanente Labios','Permanent Lip Makeup','permanent_makeup',45,12),
 ('Delineado Permanente','Permanent Eyeliner','permanent_makeup',45,13),
 ('Láser · Rostro Completo','Laser · Full Face','laser',35,14),
 ('Láser · Bigote','Laser · Upper Lip','laser',35,15),
 ('Láser · Mentón','Laser · Chin','laser',35,16),
 ('Láser · Axilas','Laser · Underarms','laser',35,17),
 ('Láser · Piernas Completas','Laser · Full Legs','laser',35,18),
 ('Láser · Zona Bikini','Laser · Bikini Area','laser',35,19),
 ('Láser · Brazilian','Laser · Brazilian','laser',35,20),
 ('Láser · Cuerpo Completo','Laser · Full Body','laser',35,21),
 ('Shellac / Gel','Shellac / Gel','nails',14,22),
 ('Pedicura','Pedicure','nails',14,23),
 ('Facial Rejuvenecedor','Rejuvenating Facial','facial',30,24);

insert into public.sms_templates (key, body_es, body_en) values
 ('welcome','¡Hola {{name}}! Bienvenida al Club Pigmentarius 💕 Cada visita te da 1 sello ⭐ y con {{stamps_goal}} sellos te ganas una recompensa. También te avisamos de tus citas y regalitos. — Pigmentarius','Hi {{name}}! Welcome to Club Pigmentarius 💕 Every visit earns 1 stamp ⭐ and {{stamps_goal}} stamps get you a reward. We''ll also text you about your appointments and treats. — Pigmentarius'),
 ('owner_new_request','Nueva solicitud de cita: {{name}} ({{client_phone}}) · {{service}} · {{date}} {{window}}. Confírmala en el panel.','New booking request: {{name}} ({{client_phone}}) · {{service}} · {{date}} {{window}}. Confirm it in the admin panel.'),
 ('confirmation','¡Hola {{name}}! Tu cita de {{service}} está confirmada para el {{date}} a las {{time}}. Te esperamos en {{address}}. — Pigmentarius','Hi {{name}}! Your {{service}} appointment is confirmed for {{date}} at {{time}}. See you at {{address}}. — Pigmentarius'),
 ('reminder','Hola {{name}}, te recordamos tu cita de {{service}} mañana {{date}} a las {{time}}. Responde SI para confirmar o NO si necesitas cambiarla. — Pigmentarius','Hi {{name}}, a reminder of your {{service}} appointment tomorrow {{date}} at {{time}}. Reply SI to confirm or NO if you need to change it. — Pigmentarius'),
 ('reminder_yes','¡Gracias {{name}}! Tu cita quedó confirmada. Nos vemos pronto 💕 — Pigmentarius','Thank you {{name}}! Your appointment is confirmed. See you soon 💕 — Pigmentarius'),
 ('reminder_no','No hay problema, {{name}}. Para cambiar tu cita entra a {{link}} o llámanos al {{phone}}. — Pigmentarius','No problem, {{name}}. To change your appointment go to {{link}} or call us at {{phone}}. — Pigmentarius'),
 ('owner_reschedule','{{name}} ({{client_phone}}) necesita cambiar su cita de {{service}} del {{date}} a las {{time}}.','{{name}} ({{client_phone}}) needs to change her {{service}} appointment on {{date}} at {{time}}.'),
 ('review_ask','Hola {{name}}, gracias por visitarnos hoy 💕 ¿Cómo te fue hoy? Responde del 1 al 5. — Pigmentarius','Hi {{name}}, thank you for visiting us today 💕 How did it go? Reply with a number from 1 to 5. — Pigmentarius'),
 ('review_thanks','¡Gracias por tu opinión, {{name}}! Llevas {{stamps}} de {{stamps_goal}} ⭐. Si quieres contar tu experiencia en Google: {{review_url}} — Pigmentarius','Thank you for your feedback, {{name}}! You have {{stamps}} of {{stamps_goal}} ⭐. If you''d like to share your experience on Google: {{review_url}} — Pigmentarius'),
 ('owner_low_rating','⚠️ {{name}} ({{client_phone}}) calificó su visita con {{rating}} de 5. Llámala hoy.','⚠️ {{name}} ({{client_phone}}) rated her visit {{rating}} out of 5. Call her today.'),
 ('second_visit','{{name}}, gracias por tu primera visita 💕 Vuelve antes del {{expires}} y recibe {{value}} de descuento con el código {{code}}. — Pigmentarius','{{name}}, thank you for your first visit 💕 Come back before {{expires}} and get {{value}} off with code {{code}}. — Pigmentarius'),
 ('second_visit_reminder','{{name}}, tu {{value}} de descuento ({{code}}) vence el {{expires}}. Reserva aquí: {{link}} — Pigmentarius','{{name}}, your {{value}} off ({{code}}) expires on {{expires}}. Book here: {{link}} — Pigmentarius'),
 ('loyalty','¡{{name}}, completaste tus sellos! ⭐ Te ganaste {{value}} de descuento en tu próxima visita. Código: {{code}} (válido hasta el {{expires}}). — Pigmentarius','{{name}}, you filled your stamp card! ⭐ You earned {{value}} off your next visit. Code: {{code}} (valid until {{expires}}). — Pigmentarius'),
 ('rebook','Hola {{name}}, ya te toca tu {{service}} 💕 Reserva aquí: {{link}} o llámanos al {{phone}}. — Pigmentarius','Hi {{name}}, it''s time for your {{service}} 💕 Book here: {{link}} or call us at {{phone}}. — Pigmentarius'),
 ('birthday','¡Feliz mes de cumpleaños, {{name}}! 🎂 Te regalamos {{value}} de descuento durante todo el mes. Código: {{code}}. — Pigmentarius','Happy birthday month, {{name}}! 🎂 Enjoy {{value}} off all month long. Code: {{code}}. — Pigmentarius'),
 ('winback','{{name}}, te extrañamos 💕 Vuelve antes del {{expires}} y recibe {{value}} de descuento con el código {{code}}. Reserva: {{link}} — Pigmentarius','{{name}}, we miss you 💕 Come back before {{expires}} and get {{value}} off with code {{code}}. Book: {{link}} — Pigmentarius'),
 ('manual_reward','{{name}}, tienes un regalito 💕 {{value}} de descuento con el código {{code}} (válido hasta el {{expires}}). — Pigmentarius','{{name}}, a little gift for you 💕 {{value}} off with code {{code}} (valid until {{expires}}). — Pigmentarius'),
 ('optout_confirm','Listo, no recibirás más mensajes de Pigmentarius. Para volver, responde ALTA.','Done, you won''t receive more messages from Pigmentarius. To rejoin, reply START.'),
 ('optin_confirm','¡Bienvenida de vuelta! Volverás a recibir mensajes del Club. — Pigmentarius','Welcome back! You''ll receive Club messages again. — Pigmentarius'),
 ('help','Pigmentarius Hair & Brow Salon · {{phone}} · {{address}}. Responde STOP para no recibir más mensajes.','Pigmentarius Hair & Brow Salon · {{phone}} · {{address}}. Reply STOP to opt out.'),
 ('stop_footer','Responde STOP para no recibir más mensajes.','Reply STOP to opt out.');
