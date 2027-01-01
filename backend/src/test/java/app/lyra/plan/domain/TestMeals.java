package app.lyra.plan.domain;

import java.time.LocalTime;
import java.util.List;

public final class TestMeals {

    private TestMeals() {
    }

    public static PlannedMeal plannedMeal(String name, LocalTime time, List<PlannedItem> items, String notes) {
        return new PlannedMeal(name, time, items, notes, null, List.of());
    }

    public static PlanFileMeal planFileMeal(String name, LocalTime time, List<PlanFileItem> items, String notes) {
        return new PlanFileMeal(name, time, items, notes, null, List.of());
    }
}
