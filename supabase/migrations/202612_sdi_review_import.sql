-- Requires 202610_project_content.sql. Adds private review metadata to the existing import ledger.
-- The migration itself imports no data and leaves all membership, storage, and RLS policies intact.
begin;

alter table public.content_import_items
  add column if not exists review_revisions jsonb not null default '{}';

create or replace function public.review_project_drafts(
  items jsonb, revision text, operation text default 'preview',
  expected_signature text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb;
  item_key text;
  item_identity text;
  target public.entries%rowtype;
  history public.content_import_items%rowtype;
  stored jsonb;
  matched uuid[];
  field text;
  field_path text[];
  field_value jsonb;
  depth integer;
  target_json jsonb;
  changed_json jsonb;
  prior_values jsonb;
  proposal jsonb;
  patch jsonb;
  item_signature text;
  result_item jsonb;
  plan jsonb := '[]';
  signature text;
  seen_keys text[] := '{}';
  seen_identities text[] := '{}';
  seen_targets uuid[] := '{}';
  created integer := 0;
  staged integer := 0;
  applied integer := 0;
  legacy_result jsonb;
  allowed_fields constant text :=
    '^(title|summary|body|review_state|provenance|sources|specs\.(rpm|speed|load|footprint)|details\.(stage|objectives|rows|functions|options|decisions|event_date|event_end_date|calculation|sd1_key|presentation\.(why_intro|why_cards|bogie_caption|bogie_note)|progress\.(status|term|as_of|objective|focus|next_milestone|accomplishments|activities|challenges|tasks)))$';
begin
  if public.can_edit() is not true then
    raise exception 'Editor or admin membership required' using errcode = '42501';
  end if;
  if coalesce(operation, '') not in ('preview', 'stage', 'apply', 'publish') or
    coalesce(revision, '') !~ '^[a-z0-9][a-z0-9_-]{0,63}$' then
    raise exception 'Use a supported review action and a stable bundle revision';
  end if;
  if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 150 or
    octet_length(items::text) > 2097152 then
    raise exception 'Provide 1 to 150 review items under 2 MB';
  end if;

  if operation <> 'preview' then
    perform pg_advisory_xact_lock(hashtext('pbt-project-review-import'));
  end if;

  for item in select value from jsonb_array_elements(items) loop
    item_key := item->>'import_key';
    if coalesce(item_key, '') !~ '^pbt:[a-z0-9:_-]{1,150}$' or item_key = any(seen_keys) then
      raise exception 'Invalid or duplicate import key';
    end if;
    seen_keys := array_append(seen_keys, item_key);

    if coalesce(length(trim(item->>'title')), 0) not between 1 and 180 or
      coalesce(item->>'kind', '') not in ('tester','bearing','suspension','project','research','update') or
      item->>'status' is distinct from 'draft' or item->>'visibility' is distinct from 'team' or
      coalesce(item->>'review_state', '') not in ('confirmed','preliminary','pending','completed','planned') or
      jsonb_typeof(item->'summary') is distinct from 'string' or length(item->>'summary') > 1000 or
      jsonb_typeof(item->'body') is distinct from 'string' or
      jsonb_typeof(item->'details') is distinct from 'object' then
      raise exception 'Invalid team-only draft: %', item_key;
    end if;
    if jsonb_typeof(item->'provenance') is distinct from 'array' or jsonb_array_length(item->'provenance') = 0 then
      raise exception 'Provenance required: %', item_key;
    end if;
    if exists (
      select 1 from jsonb_array_elements(item->'provenance') c
      where jsonb_typeof(c) <> 'object' or coalesce(c->>'document', '') = '' or
        coalesce(c->>'locator', '') = '' or
        (coalesce(c->>'url', '') <> '' and c->>'url' !~* '^https?://')
    ) then
      raise exception 'Each source citation needs a document, location, and valid optional URL: %', item_key;
    end if;
    if jsonb_typeof(coalesce(item->'update_fields', '[]')) is distinct from 'array' then
      raise exception 'Invalid update field list: %', item_key;
    end if;

    if item #> '{details,sd1_key}' is not null and
      item #>> '{details,sd1_key}' is distinct from item_key then
      raise exception 'Structured content identity must match the import key: %', item_key;
    end if;
    item_identity := case
      when item #>> '{details,presentation,kind}' in ('home', 'overview') then
        'presentation:' || (item #>> '{details,presentation,kind}')
      when item #>> '{details,progress,type}' = 'summary' then 'progress:summary'
      else concat_ws(':', item->>'kind', coalesce(item->>'section', ''),
        lower(regexp_replace(trim(item->>'title'), '[[:space:]]+', ' ', 'g')))
    end;
    if item_identity = any(seen_identities) then
      raise exception 'Multiple proposed records share an identity: %', item_key;
    end if;
    seen_identities := array_append(seen_identities, item_identity);

    proposal := '{}';
    for field in select value from jsonb_array_elements_text(coalesce(item->'update_fields', '[]')) loop
      field_value := item #> string_to_array(field, '.');
      if field is null or field !~ allowed_fields or proposal ? field or
        field_value is null or field_value = 'null' then
        raise exception 'Invalid, duplicate, or missing update field % for %', field, item_key;
      end if;
      proposal := proposal || jsonb_build_object(field, field_value);
    end loop;

    item_signature := encode(sha256(convert_to(item::text, 'UTF8')), 'hex');
    result_item := jsonb_build_object('key', item_key, 'title', item->>'title');
    select * into history from public.content_import_items where import_key = item_key;
    stored := history.review_revisions->revision;
    if found then
      if history.entry_id is null then
        plan := plan || (result_item || jsonb_build_object('action', 'deleted',
          'reason', 'The previously imported entry was deleted. It will not be restored.'));
        continue;
      end if;
      matched := array[history.entry_id];
    else
      -- An exact key takes priority. Without one, match only a unique, recognizable record.
      select array_agg(e.id order by e.id) into matched
      from public.entries e
      where not e.demo and e.kind = item->>'kind'
        and (e.section = coalesce(item->>'section', '') or
          (e.section = '' and e.kind = 'update' and item->>'section' = 'progress'))
        and (
          e.details->>'sd1_key' = item_key
          or
          (item #>> '{details,presentation,kind}' in ('home', 'overview') and
            e.details #>> '{presentation,kind}' = item #>> '{details,presentation,kind}')
          or
          (item #>> '{details,progress,type}' = 'summary' and
            e.details #>> '{progress,type}' = 'summary' and
            e.details #> '{progress,archived}' is distinct from 'true'::jsonb)
          or
          (item->>'kind' = 'update' and
            coalesce(item #>> '{details,progress,type}', 'milestone') = 'milestone' and
            coalesce(e.details #>> '{progress,type}', 'milestone') = 'milestone' and
            item #>> '{details,event_date}' = e.details->>'event_date' and
            coalesce(item #>> '{details,event_end_date}', item #>> '{details,event_date}') =
              coalesce(e.details->>'event_end_date', e.details->>'event_date'))
          or
          lower(regexp_replace(trim(e.title), '[[:space:]]+', ' ', 'g')) =
            lower(regexp_replace(trim(item->>'title'), '[[:space:]]+', ' ', 'g'))
        );
    end if;

    if coalesce(cardinality(matched), 0) = 0 then
      plan := plan || (result_item || jsonb_build_object('action', 'create'));
      continue;
    elsif cardinality(matched) > 1 then
      plan := plan || (result_item || jsonb_build_object('action', 'ambiguous',
        'reason', 'Multiple existing records match. Resolve the duplicate records before importing this item.'));
      continue;
    end if;

    if operation = 'preview' then
      select * into target from public.entries where id = matched[1];
    else
      select * into target from public.entries where id = matched[1] for update;
    end if;
    if not found then raise exception 'A target changed. Preview the bundle again.'; end if;
    if target.id = any(seen_targets) then
      raise exception 'More than one bundle item targets the same record: %', target.title;
    end if;
    seen_targets := array_append(seen_targets, target.id);
    result_item := result_item || jsonb_build_object(
      'entry_id', target.id, 'target_title', target.title,
      'status', target.status, 'visibility', target.visibility
    );

    if stored is not null and stored->>'signature' is distinct from item_signature then
      plan := plan || (result_item || jsonb_build_object('action', 'conflict',
        'reason', 'The bundle differs from this saved revision. Load the original bundle or use a new revision.'));
      continue;
    elsif stored->>'state' in ('created', 'applied') then
      plan := plan || (result_item || jsonb_build_object('action', 'applied',
        'reason', case when stored->>'state' = 'created' then 'Draft already created.'
                       else 'Updates for this revision were already applied.' end));
      continue;
    elsif target.kind <> item->>'kind' or target.demo or
      target.details #> '{progress,archived}' = 'true'::jsonb then
      plan := plan || (result_item || jsonb_build_object('action', 'conflict',
        'reason', 'The target is archived, is demonstration data, or has a different content type.'));
      continue;
    end if;

    target_json := to_jsonb(target);
    patch := '{}';
    prior_values := '{}';
    for field, field_value in select key, value from jsonb_each(coalesce(stored->'patch', proposal)) loop
      field_path := string_to_array(field, '.');
      if stored is not null or target_json #> field_path is distinct from field_value then
        patch := patch || jsonb_build_object(field, field_value);
        prior_values := prior_values || jsonb_build_object(field, target_json #> field_path);
      end if;
    end loop;

    if stored is not null and stored->'before' is distinct from prior_values then
      plan := plan || (result_item || jsonb_build_object('action', 'conflict',
        'reason', 'A selected field was edited after staging. Review the current record before preparing a new revision.',
        'before', prior_values, 'patch', patch));
    elsif patch = '{}' then
      plan := plan || (result_item || jsonb_build_object('action', 'unchanged',
        'reason', 'No changes were selected for this record or the values already match.'));
    else
      plan := plan || (result_item || jsonb_build_object(
        'action', case when stored is null then 'update' else 'pending' end,
        'before', prior_values, 'patch', patch, 'item_signature', item_signature
      ));
    end if;
  end loop;

  signature := encode(sha256(convert_to(jsonb_build_object(
    'revision', revision, 'items', items, 'plan', plan
  )::text, 'UTF8')), 'hex');
  if operation = 'preview' then
    return jsonb_build_object('items', plan, 'signature', signature,
      'created', created, 'staged', staged, 'applied', applied);
  end if;
  if signature is distinct from expected_signature then
    raise exception 'The review plan has changed. Preview the bundle again before approving.';
  end if;

  for result_item in select value from jsonb_array_elements(plan) loop
    item_key := result_item->>'key';
    if operation = 'stage' and result_item->>'action' = 'create' then
      select value into item from jsonb_array_elements(items) where value->>'import_key' = item_key;
      legacy_result := public.import_project_drafts(jsonb_build_array(item));
      if (legacy_result->>'inserted')::integer <> 1 then
        raise exception 'An import key was claimed while reviewing. Preview the bundle again.';
      end if;
      item_signature := encode(sha256(convert_to(item::text, 'UTF8')), 'hex');
      update public.content_import_items
        set review_revisions = review_revisions || jsonb_build_object(revision,
          jsonb_build_object('state', 'created', 'signature', item_signature))
        where import_key = item_key;
      created := created + 1;
    elsif operation = 'stage' and result_item->>'action' = 'update' then
      insert into public.content_import_items(import_key, entry_id, review_revisions)
      values (item_key, (result_item->>'entry_id')::uuid, jsonb_build_object(revision, jsonb_build_object(
        'state', 'pending', 'signature', result_item->>'item_signature',
        'before', result_item->'before', 'patch', result_item->'patch'
      )))
      on conflict (import_key) do update
        set review_revisions = public.content_import_items.review_revisions || excluded.review_revisions
        where public.content_import_items.entry_id = excluded.entry_id;
      if not found then raise exception 'An import target changed. Preview the bundle again.'; end if;
      staged := staged + 1;
    elsif result_item->>'action' = 'pending' and
      ((operation = 'apply' and result_item->>'status' = 'draft') or
       (operation = 'publish' and result_item->>'status' = 'published')) then
      select to_jsonb(e) into changed_json from public.entries e where id = (result_item->>'entry_id')::uuid;
      for field, field_value in select key, value from jsonb_each(result_item->'patch') loop
        field_path := string_to_array(field, '.');
        for depth in 1..cardinality(field_path) - 1 loop
          if jsonb_typeof(changed_json #> field_path[1:depth]) is distinct from 'object' then
            changed_json := jsonb_set(changed_json, field_path[1:depth], '{}');
          end if;
        end loop;
        changed_json := jsonb_set(changed_json, field_path, field_value);
      end loop;
      update public.entries set
        title = changed_json->>'title',
        summary = changed_json->>'summary',
        body = changed_json->>'body',
        review_state = changed_json->>'review_state',
        provenance = changed_json->'provenance',
        sources = changed_json->'sources',
        specs = changed_json->'specs',
        details = changed_json->'details'
        where id = (result_item->>'entry_id')::uuid;
      update public.content_import_items
        set review_revisions = jsonb_set(review_revisions, array[revision, 'state'], '"applied"')
        where import_key = item_key;
      applied := applied + 1;
    end if;
  end loop;

  return public.review_project_drafts(items, revision, 'preview') ||
    jsonb_build_object('created', created, 'staged', staged, 'applied', applied);
end
$$;

revoke all on function public.review_project_drafts(jsonb, text, text, text) from public, anon;
grant execute on function public.review_project_drafts(jsonb, text, text, text) to authenticated;
notify pgrst, 'reload schema';
commit;
