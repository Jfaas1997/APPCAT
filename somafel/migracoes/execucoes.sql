-- Registo do executado no telemóvel (por poste e montagem), validação e aprovação do material.
alter table public.obra_pessoas add column if not exists permissoes text[] not null default '{}';
create policy op_update on public.obra_pessoas for update to authenticated
  using ((select privado.e_admin()) and privado.org_da_obra(obra_id) = (select privado.minha_org()))
  with check ((select privado.e_admin()) and privado.org_da_obra(obra_id) = (select privado.minha_org()));

create or replace function privado.pode_registar_exec(o uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select coalesce((select p.papel in ('administrador','diretor','encarregado')
      or exists (select 1 from public.obra_pessoas op where op.obra_id = o and op.pessoa_id = p.id and 'registar_executado' = any(op.permissoes))
    from public.pessoas p where p.id = (select auth.uid()) and p.ativo), false)
$$;

create table public.execucoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete cascade,
  tarefa_id uuid references public.plano_tarefas(id) on delete set null,
  data date not null,
  estrutura text not null,
  elemento text not null,
  rotulo text, descricao text,
  q_proj numeric not null default 1,
  pct numeric not null default 100 check (pct > 0 and pct <= 100),
  nota text,
  fotos text[] not null default '{}',
  mat jsonb,
  registado_por uuid references public.pessoas(id) on delete set null,
  registado_em timestamptz not null default now(),
  estado text not null default 'por_validar' check (estado in ('por_validar','validado','devolvido')),
  validado_por uuid references public.pessoas(id) on delete set null,
  validado_em timestamptz,
  comentario text,
  mat_estado text not null default 'por_aprovar' check (mat_estado in ('por_aprovar','aprovado')),
  mat_aprovado jsonb,
  mat_aprovado_por uuid references public.pessoas(id) on delete set null,
  mat_aprovado_em timestamptz,
  medicao_em timestamptz,
  materiais_em timestamptz
);
create index execucoes_obra on public.execucoes (obra_id, estado);
alter table public.execucoes enable row level security;
create policy ex_select on public.execucoes for select to authenticated
  using (privado.vejo_obra(obra_id) and ((select privado.e_gestor()) or registado_por = (select auth.uid())));
create policy ex_insert on public.execucoes for insert to authenticated
  with check (privado.vejo_obra(obra_id) and registado_por = (select auth.uid()) and privado.pode_registar_exec(obra_id)
              and (estado = 'por_validar' or (select privado.e_gestor())));
create policy ex_update on public.execucoes for update to authenticated
  using ((select privado.e_gestor()) and privado.vejo_obra(obra_id))
  with check ((select privado.e_gestor()) and privado.vejo_obra(obra_id));
create policy ex_delete on public.execucoes for delete to authenticated
  using ((select privado.e_admin()) and privado.vejo_obra(obra_id));
