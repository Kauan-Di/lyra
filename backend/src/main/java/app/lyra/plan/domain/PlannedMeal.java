package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;

public record PlannedMeal(String name, LocalTime time, List<PlannedItem> items, String notes, String optionName,
                          List<MealOption> otherOptions) {

    private static final int MAX_NAME_LENGTH = 50;
    private static final int MAX_NOTES_LENGTH = 500;
    private static final int MAX_OPTIONS = 5;

    public PlannedMeal {
        name = name == null ? "" : name.trim();
        if (name.isEmpty() || name.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException("Meal name must have between 1 and " + MAX_NAME_LENGTH + " characters");
        }
        if (items == null || items.isEmpty()) {
            throw new InvalidInputException("A meal needs at least one item");
        }
        items = List.copyOf(items);
        notes = notes == null || notes.isBlank() ? null : notes.trim();
        if (notes != null && notes.length() > MAX_NOTES_LENGTH) {
            throw new InvalidInputException("Meal notes must have at most " + MAX_NOTES_LENGTH + " characters");
        }
        otherOptions = otherOptions == null ? List.of() : List.copyOf(otherOptions);
        optionName = validOptionName(optionName, otherOptions);
    }

    public PlannedMeal(String name, LocalTime time, List<PlannedItem> items, String notes) {
        this(name, time, items, notes, null, List.of());
    }

    private static String validOptionName(String optionName, List<MealOption> otherOptions) {
        if (otherOptions.isEmpty()) {
            if (optionName != null) {
                throw new InvalidInputException("A meal with a single option cannot name it");
            }
            return null;
        }
        String validName = MealOption.validName(optionName);
        if (1 + otherOptions.size() > MAX_OPTIONS) {
            throw new InvalidInputException("A meal can have at most " + MAX_OPTIONS + " options");
        }
        Set<String> names = new HashSet<>(Set.of(validName));
        if (!otherOptions.stream().map(MealOption::name).allMatch(names::add)) {
            throw new InvalidInputException("Option names must be different inside a meal");
        }
        return validName;
    }

    public boolean hasOptions() {
        return !otherOptions.isEmpty();
    }

    public List<String> optionNames() {
        return hasOptions()
                ? Stream.concat(Stream.of(optionName), otherOptions.stream().map(MealOption::name)).toList()
                : List.of();
    }

    public List<PlannedItem> itemsOfAllOptions() {
        return Stream.concat(items.stream(), otherOptions.stream().flatMap(option -> option.items().stream())).toList();
    }

    public PlannedMeal withEachItem(UnaryOperator<PlannedItem> change) {
        List<MealOption> changedOptions = otherOptions.stream()
                .map(option -> new MealOption(option.name(), option.items().stream().map(change).toList()))
                .toList();
        return new PlannedMeal(name, time, items.stream().map(change).toList(), notes, optionName, changedOptions);
    }

    PlannedMeal withItemReplaced(UUID foodId, UUID newFoodId, Quantity quantity, Measure measure) {
        int position = positionOf(foodId);
        if (!newFoodId.equals(foodId)) {
            requireAbsent(newFoodId);
        }
        List<PlannedItem> changed = new ArrayList<>(items);
        changed.set(position, items.get(position).replacedBy(newFoodId, quantity, measure));
        return withItems(changed);
    }

    PlannedMeal withItemAdded(UUID foodId, Quantity quantity, Measure measure) {
        requireAbsent(foodId);
        List<PlannedItem> changed = new ArrayList<>(items);
        changed.add(new PlannedItem(foodId, quantity, measure, List.of()));
        return withItems(changed);
    }

    PlannedMeal withItemRemoved(UUID foodId) {
        List<PlannedItem> changed = new ArrayList<>(items);
        changed.remove(positionOf(foodId));
        return withItems(changed);
    }

    private PlannedMeal withItems(List<PlannedItem> newItems) {
        return new PlannedMeal(name, time, newItems, notes, optionName, otherOptions);
    }

    private void requireAbsent(UUID foodId) {
        if (items.stream().anyMatch(item -> item.foodId().equals(foodId))) {
            throw new InvalidInputException("The meal already has this food");
        }
    }

    private int positionOf(UUID foodId) {
        List<PlannedItem> found = items.stream().filter(item -> item.foodId().equals(foodId)).toList();
        if (found.size() != 1) {
            throw new InvalidInputException(found.isEmpty()
                    ? "The meal has no item with this food"
                    : "The meal has this food more than once, change it in the app");
        }
        return items.indexOf(found.getFirst());
    }
}
