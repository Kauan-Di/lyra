create table care_invite (
    code_hash       char(64)    primary key,
    nutritionist_id uuid        not null references app_user (id) on delete cascade,
    expires_at      timestamptz not null,
    used_at         timestamptz
);

create table care_link (
    id              uuid        primary key,
    nutritionist_id uuid        not null references app_user (id) on delete cascade,
    client_id       uuid        not null references app_user (id) on delete cascade,
    accepted_at     timestamptz not null,
    ended_at        timestamptz,
    check (nutritionist_id <> client_id)
);

create unique index care_link_single_active_per_client_idx on care_link (client_id) where ended_at is null;
create index care_link_nutritionist_idx on care_link (nutritionist_id);
