-- Partes diárias do telemóvel (app de obra nova): o que a equipa preenche fica em «dados»;
-- o n.º (CAT - n) só é dado quando a parte é aprovada no PC (Produção › Partes diárias › Do telemóvel).
-- Estados usados: enviada = por validar · validada = aprovada · devolvida = eliminada (motivo em «comentario»).
alter table public.partes_diarias add column if not exists dados jsonb;
alter table public.partes_diarias add column if not exists pd_num text;
