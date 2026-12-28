alter table diet_plan add column care_link_id uuid references care_link (id) on delete set null;
