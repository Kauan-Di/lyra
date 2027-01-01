package app.lyra.diary.application.service;

import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.domain.Food;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedSlot;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

final class PlanEntries {

    private PlanEntries() {
    }

    static DiaryEntry entryOf(PlannedSlot slot, Map<UUID, Food> foods, LocalDate date, boolean eaten) {
        PlannedItem item = slot.item();
        return DiaryEntry.fromPlan(foods.get(item.foodId()), date, slot.mealName(), slot.optionName(), item.quantity(),
                item.measure(), slot.number(), eaten);
    }
}
