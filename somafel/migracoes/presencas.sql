-- Quem está online: só a última vez (hora, obra e ecrã) por pessoa e aparelho. Cada um escreve a sua linha; só o administrador lê as dos outros.
create table public.presencas (
  pessoa_id uuid not null references public.pessoas(id) on delete cascade,
  aparelho text not null check (aparelho in ('pc','telemovel')),
  organizacao_id uuid not null,
  obra_id uuid references public.obras(id) on delete set null,
  ecra text not null default '' check (length(ecra) <= 120),
  visto_em timestamptz not null default now(),
  ativo_em timestamptz not null default now(),
  primary key (pessoa_id, aparelho)
);
alter table public.presencas enable row level security;
revoke all on public.presencas from anon, authenticated;
grant select, insert, update on public.presencas to authenticated;
create policy presencas_select on public.presencas for select to authenticated
  using (organizacao_id = (select privado.minha_org()) and ((select privado.e_admin()) or pessoa_id = (select auth.uid())));
create policy presencas_insert on public.presencas for insert to authenticated
  with check (pessoa_id = (select auth.uid()) and organizacao_id = (select privado.minha_org()));
create policy presencas_update on public.presencas for update to authenticated
  using (pessoa_id = (select auth.uid())) with check (pessoa_id = (select auth.uid()) and organizacao_id = (select privado.minha_org()));
create index presencas_obra on public.presencas(obra_id);
create function public.marca_presenca(p_aparelho text, p_obra uuid, p_ecra text, p_parado int default 0)
returns void language sql security invoker set search_path = '' as $$
  insert into public.presencas as x (pessoa_id, aparelho, organizacao_id, obra_id, ecra, visto_em, ativo_em)
  values (auth.uid(), p_aparelho, privado.minha_org(), p_obra, left(coalesce(p_ecra,''),120), now(), now() - make_interval(secs => greatest(0, least(coalesce(p_parado,0), 86400))))
  on conflict (pessoa_id, aparelho) do update set organizacao_id = excluded.organizacao_id, obra_id = excluded.obra_id, ecra = excluded.ecra, visto_em = excluded.visto_em, ativo_em = excluded.ativo_em
$$;
revoke all on function public.marca_presenca(text, uuid, text, int) from public, anon;
grant execute on function public.marca_presenca(text, uuid, text, int) to authenticated;
