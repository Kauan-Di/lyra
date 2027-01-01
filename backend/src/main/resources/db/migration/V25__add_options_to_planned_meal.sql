create table planned_meal_option (
    id           uuid        primary key,
    meal_id      uuid        not null references planned_meal (id) on delete cascade,
    option_order integer     not null,
    name         varchar(50) not null,
    unique (meal_id, option_order)
);

alter table planned_item
    add column option_order integer not null default 0;
