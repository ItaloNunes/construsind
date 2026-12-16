alter table public.leads add column if not exists whatsapp_conversou boolean;
comment on column public.leads.whatsapp_conversou is 'Contato que seguiu para o WhatsApp: true = mensagem chegou, false = não chegou, null = ainda não conferido';
