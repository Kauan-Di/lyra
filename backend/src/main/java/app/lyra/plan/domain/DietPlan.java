package app.lyra.plan.domain;

import java.util.Optional;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import lombok.EqualsAndHashCode;
import lombok.Getter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.UnaryOperator;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Getter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class DietPlan {

    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_FOODS = 300;

    @EqualsAndHashCode.Include
    private final UUID id;
    private final String name;
    private final DailyTargets targets;
    private final List<PlannedMeal> meals;
    private final boolean active;
    private final PlanPeriod period;
    private final UUID careLinkId;

    public DietPlan(UUID id, String name, DailyTargets targets, List<PlannedMeal> meals, boolean active, PlanPeriod period) {
        this(id, name, targets, meals, active, period, null);
    }

    public DietPlan(UUID id, String name, DailyTargets targets, List<PlannedMeal> meals, boolean active, PlanPeriod period,
                    UUID careLinkId) {
        if (id == null || name == null || targets == null || meals == null) {
            throw new InvalidInputException("id, name, targets and meals are required");
        }
        String trimmed = name.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException("Plan name must have between 1 and " + MAX_NAME_LENGTH + " characters");
        }
        if (meals.isEmpty()) {
            throw new InvalidInputException("A plan needs at least one meal");
        }
        if (meals.stream().map(PlannedMeal::name).distinct().count() != meals.size()) {
            throw new InvalidInputException("Meal names must be different inside a plan");
        }
        requireAtMostMaxFoods(meals.stream()
                .flatMap(meal -> meal.itemsOfAllOptions().stream())
                .mapToInt(item -> 1 + item.alternatives().size())
                .sum());
        this.id = id;
        this.name = trimmed;
        this.targets = targets;
        this.meals = List.copyOf(meals);
        this.active = active;
        this.period = period;
        this.careLinkId = careLinkId;
    }

    public static DietPlan create(String name, DailyTargets targets, List<PlannedMeal> meals) {
        return new DietPlan(UUID.randomUUID(), name, targets, meals, false, null);
    }

    static void requireAtMostMaxFoods(int foods) {
        if (foods > MAX_FOODS) {
            throw new InvalidInputException("A plan can have at most " + MAX_FOODS + " foods, alternatives included");
        }
    }

    public DietPlan withContent(String newName, DailyTargets newTargets, List<PlannedMeal> newMeals) {
        return new DietPlan(id, newName, newTargets, newMeals, active, period, careLinkId);
    }

    public void requireOptionsSent(boolean optionsSent) {
        if (!optionsSent && meals.stream().anyMatch(PlannedMeal::hasOptions)) {
            throw new InvalidInputException("This plan has meal options that this version of the app does not know. Update the app to change it");
        }
    }

    public DietPlan withItemReplaced(String mealName, UUID foodId, UUID newFoodId, Quantity quantity,
                                     Measure measure) {
        return withMeal(mealName, meal -> meal.withItemReplaced(foodId, newFoodId, quantity, measure));
    }

    public DietPlan withItemAdded(String mealName, UUID foodId, Quantity quantity, Measure measure) {
        return withMeal(mealName, meal -> meal.withItemAdded(foodId, quantity, measure));
    }

    public DietPlan withItemRemoved(String mealName, UUID foodId) {
        return withMeal(mealName, meal -> meal.withItemRemoved(foodId));
    }

    private DietPlan withMeal(String mealName, UnaryOperator<PlannedMeal> change) {
        PlannedMeal found = meals.stream().filter(meal -> meal.name().equals(mealName)).findFirst()
                .orElseThrow(() -> new InvalidInputException("The plan has no meal named " + mealName));
        if (found.hasOptions()) {
            throw new InvalidInputException("The meal " + mealName + " has options, change it in the app");
        }
        return withContent(name, targets, meals.stream()
                .map(meal -> meal.name().equals(mealName) ? change.apply(meal) : meal)
                .toList());
    }

    public DietPlan withPeriod(PlanPeriod newPeriod) {
        return new DietPlan(id, name, targets, meals, active, newPeriod, careLinkId);
    }

    public boolean covers(LocalDate date) {
        return period != null && period.covers(date);
    }

    public List<PlannedSlot> defaultSlots() {
        List<PlannedSlot> slots = new ArrayList<>();
        for (PlannedMeal meal : meals) {
            addSlots(slots, meal.name(), meal.optionName(), meal.items());
        }
        return slots;
    }

    public List<PlannedSlot> slots() {
        List<PlannedSlot> slots = defaultSlots();
        for (PlannedMeal meal : meals) {
            for (MealOption option : meal.otherOptions()) {
                addSlots(slots, meal.name(), option.name(), option.items());
            }
        }
        return slots;
    }

    public List<PlannedSlot> slotsOf(String mealName, String optionName) {
        return slots().stream()
                .filter(slot -> slot.mealName().equals(mealName) && optionName.equals(slot.optionName()))
                .toList();
    }

    private static void addSlots(List<PlannedSlot> slots, String mealName, String optionName, List<PlannedItem> items) {
        for (PlannedItem item : items) {
            slots.add(new PlannedSlot(slots.size(), mealName, optionName, item));
        }
    }

    public Set<UUID> foodIds() {
        return meals.stream()
                .flatMap(meal -> meal.itemsOfAllOptions().stream())
                .flatMap(item -> Stream.concat(Stream.of(item.foodId()), item.alternatives().stream().map(PlannedAlternative::foodId)))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    public Set<PlannedAlternative> portions() {
        return meals.stream()
                .flatMap(meal -> meal.itemsOfAllOptions().stream())
                .flatMap(item -> Stream.concat(Stream.of(item.ownPortion()), item.alternatives().stream()))
                .collect(Collectors.toSet());
    }

    public List<Measure> storedMeasuresOf(UUID foodId) {
        List<Measure> stored = new ArrayList<>();
        for (PlannedMeal meal : meals) {
            for (PlannedItem item : meal.itemsOfAllOptions()) {
                if (item.foodId().equals(foodId) && item.measure() != null) {
                    stored.add(item.measure());
                }
                for (PlannedAlternative alternative : item.alternatives()) {
                    if (alternative.foodId().equals(foodId) && alternative.measure() != null) {
                        stored.add(alternative.measure());
                    }
                }
            }
        }
        return stored;
    }

    public DietPlan managedThrough(UUID linkId) {
        return new DietPlan(id, name, targets, meals, active, period, linkId);
    }

    public boolean isManagedThrough(Optional<UUID> activeLink) {
        return careLinkId != null && activeLink.filter(careLinkId::equals).isPresent();
    }

    public DietPlan activated() {
        return new DietPlan(id, name, targets, meals, true, period, careLinkId);
    }

    public DietPlan deactivated() {
        return new DietPlan(id, name, targets, meals, false, period, careLinkId);
    }
}
