package app.lyra.diary.domain;

import java.util.List;

public record PlanMeal(String name, String notes, List<String> options) {

    public PlanMeal {
        options = List.copyOf(options);
    }
}
