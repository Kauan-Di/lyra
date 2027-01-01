package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalTime;
import java.util.List;
import java.util.stream.Stream;

public record PlanFileMeal(String name, LocalTime time, List<PlanFileItem> items, String notes, String optionName,
                           List<PlanFileOption> otherOptions) {

    public PlanFileMeal {
        if (items == null) {
            throw new InvalidInputException("A meal needs at least one item");
        }
        items = List.copyOf(items);
        otherOptions = otherOptions == null ? List.of() : List.copyOf(otherOptions);
    }

    public PlanFileMeal(String name, LocalTime time, List<PlanFileItem> items, String notes) {
        this(name, time, items, notes, null, List.of());
    }

    public List<PlanFileItem> itemsOfAllOptions() {
        return Stream.concat(items.stream(), otherOptions.stream().flatMap(option -> option.items().stream())).toList();
    }
}
