-- Enquiries can be written only by the server. Nobody can read them through the public key.
create type enquiry_status as enum ('new', 'in_progress', 'answered', 'closed');
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status enquiry_status not null default 'new',
  name text not null check (char_length(name) <= 120),
  email text not null check (char_length(email) <= 200),
  phone text not null default '',
  location text not null,
  type text not null,
  area text not null default '',
  budget text not null default '',
  timeline text not null,
  description text not null check (char_length(description) <= 4000),
  notes text not null default ''
);
create index enquiries_created on public.enquiries (created_at desc);
alter table public.enquiries enable row level security;
revoke all on public.enquiries from anon, authenticated;

-- at most five enquiries an hour from one email address
create function public.limit_enquiries() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.enquiries e where lower(e.email) = lower(new.email) and e.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many enquiries' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger limit_enquiries before insert on public.enquiries for each row execute function public.limit_enquiries();
