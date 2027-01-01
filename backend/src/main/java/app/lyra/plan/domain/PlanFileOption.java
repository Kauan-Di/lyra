package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.util.List;

public record PlanFileOption(String name, List<PlanFileItem> items) {

    public PlanFileOption {
        if (items == null) {
            throw new InvalidInputException("A meal option needs at least one item");
        }
        items = List.copyOf(items);
    }
}
