create table professional_profile (
    user_id    uuid        primary key references app_user (id) on delete cascade,
    crn        varchar(10) not null,
    crn_region smallint    not null check (crn_region between 1 and 11),
    created_at timestamptz not null default now()
);
