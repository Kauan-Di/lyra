alter table diary_entry
    add column planned_meal_name   varchar(50),
    add column planned_option_name varchar(50);

update diary_entry set planned_meal_name = meal_name where planned_slot is not null;

alter table diary_entry
    add constraint diary_entry_planned_meal_check check (
        (planned_meal_name is null) = (planned_slot is null)
            and (planned_option_name is null or planned_slot is not null));

drop index diary_entry_user_id_entry_date_planned_slot_idx;

create index diary_entry_user_id_entry_date_idx on diary_entry (user_id, entry_date);
