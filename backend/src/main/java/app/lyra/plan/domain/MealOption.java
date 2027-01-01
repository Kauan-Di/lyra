package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.util.List;

public record MealOption(String name, List<PlannedItem> items) {

    private static final int MAX_NAME_LENGTH = 50;

    public MealOption {
        name = validName(name);
        if (items == null || items.isEmpty()) {
            throw new InvalidInputException("A meal option needs at least one item");
        }
        items = List.copyOf(items);
    }

    static String validName(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException("Meal option name must have between 1 and " + MAX_NAME_LENGTH + " characters");
        }
        return trimmed;
    }
}
