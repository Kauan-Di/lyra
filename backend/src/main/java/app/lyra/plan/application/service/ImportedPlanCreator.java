package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.AddMissingMeasuresUseCase;
import app.lyra.food.application.port.in.FindOrCreateCustomFoodsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.plan.application.port.in.CreatePlanUseCase;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.MealOption;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlanFileMeal;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class ImportedPlanCreator {

    private final FindOrCreateCustomFoodsUseCase findOrCreateCustomFoods;
    private final AddMissingMeasuresUseCase addMissingMeasures;
    private final CreatePlanUseCase createPlan;

    @Transactional
    public DietPlan create(UserId userId, PlanFile file, Map<PlanFileFood, UUID> sharedFoodIds) {
        Map<PlanFileFood, UUID> foodIds = new HashMap<>(sharedFoodIds);
        foodIds.putAll(customFoodIds(userId, file));
        addMissingMeasures.addMissing(userId, measuresOf(file, foodIds));
        List<PlannedMeal> meals = file.meals().stream()
                .map(meal -> plannedMealOf(meal, foodIds))
                .toList();
        return createPlan.create(userId, file.name(), file.targets(), meals, null);
    }

    private Map<PlanFileFood, UUID> customFoodIds(UserId userId, PlanFile file) {
        Map<PlanFileFood, Food> candidates = new LinkedHashMap<>();
        for (PlanFileFood.Custom custom : file.customFoods()) {
            candidates.put(custom, Food.custom(custom.name(), custom.referenceAmount(), custom.nutrients()));
        }
        Map<Food, Food> storedByCandidate = findOrCreateCustomFoods.findOrCreate(userId, candidates.values());
        Map<PlanFileFood, UUID> foodIds = new HashMap<>();
        candidates.forEach((inFile, candidate) -> foodIds.put(inFile, storedByCandidate.get(candidate).getId()));
        return foodIds;
    }

    private static List<HouseholdMeasure> measuresOf(PlanFile file, Map<PlanFileFood, UUID> foodIds) {
        List<HouseholdMeasure> measures = new ArrayList<>();
        file.meals().stream().flatMap(meal -> meal.itemsOfAllOptions().stream()).forEach(item -> {
            addMeasure(measures, foodIds.get(item.food()), item.measure());
            item.alternatives().forEach(alternative -> addMeasure(measures, foodIds.get(alternative.food()), alternative.measure()));
        });
        return measures;
    }

    private static void addMeasure(List<HouseholdMeasure> measures, UUID foodId, Measure measure) {
        if (measure != null) {
            measures.add(HouseholdMeasure.create(foodId, measure));
        }
    }

    private static PlannedMeal plannedMealOf(PlanFileMeal meal, Map<PlanFileFood, UUID> foodIds) {
        List<MealOption> otherOptions = meal.otherOptions().stream()
                .map(option -> new MealOption(option.name(), plannedItemsOf(option.items(), foodIds)))
                .toList();
        return new PlannedMeal(meal.name(), meal.time(), plannedItemsOf(meal.items(), foodIds), meal.notes(), meal.optionName(),
                otherOptions);
    }

    private static List<PlannedItem> plannedItemsOf(List<PlanFileItem> items, Map<PlanFileFood, UUID> foodIds) {
        return items.stream().map(item -> plannedItemOf(item, foodIds)).toList();
    }

    private static PlannedItem plannedItemOf(PlanFileItem item, Map<PlanFileFood, UUID> foodIds) {
        List<PlannedAlternative> alternatives = item.alternatives().stream()
                .map(alternative -> new PlannedAlternative(foodIds.get(alternative.food()), alternative.quantity(), alternative.measure()))
                .toList();
        return new PlannedItem(foodIds.get(item.food()), item.quantity(), item.measure(), alternatives);
    }
}
