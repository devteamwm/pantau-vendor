create or replace function public.mark_quote_revised(
  p_quote_id text,
  p_activity_id text,
  p_title text,
  p_actor text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_project_id text;
  target_category_id text;
begin
  select q."projectId", q."categoryId"
    into target_project_id, target_category_id
    from public.quotes q
    where q.id = p_quote_id
      and q."archivedAt" is null
      and q."vendorArchivedAt" is null;

  if not found then
    raise exception 'Penawaran tidak ditemukan atau berada di arsip.';
  end if;

  update public.quote_review_states
     set revised = true, "updatedAt" = now()
   where "quoteId" = p_quote_id and "onReview" = true;

  insert into public.review_activity
    (id, title, actor, "projectId", "categoryId", "quoteId", kind)
  values
    (p_activity_id, p_title, p_actor, target_project_id, target_category_id, p_quote_id, 'quote_revised');
end;
$$;

notify pgrst, 'reload schema';
