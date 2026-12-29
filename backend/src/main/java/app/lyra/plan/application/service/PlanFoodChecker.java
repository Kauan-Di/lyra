package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.UnaryOperator;

@Component
@RequiredArgsConstructor
class PlanFoodChecker {

    private final FindFoodsByIdsUseCase findFoods;
    private final FindMeasuresUseCase findMeasures;

    DietPlan checked(UserId userId, DietPlan plan, Function<UUID, List<Measure>> keptMeasures) {
        Map<UUID, Food> foods = findFoods.findByIds(userId, plan.foodIds());
        Map<UUID, List<HouseholdMeasure>> measures = findMeasures.findMeasures(userId, plan.foodIds());
        return withPortions(plan, portion -> {
            Measure measure = checkedMeasure(portion, foods, measures, keptMeasures);
            return counted(portion, portion.measure(), measure);
        });
    }

    DietPlan checkedChange(UserId userId, DietPlan stored, DietPlan changed) {
        Map<UUID, Food> foods = findFoods.findByIds(userId, changed.foodIds());
        Map<UUID, List<HouseholdMeasure>> measures = findMeasures.findMeasures(userId, changed.foodIds());
        Set<PlannedAlternative> untouched = stored.portions();
        return withPortions(changed, portion -> {
            if (untouched.contains(portion)) {
                return portion;
            }
            Measure measure = checkedMeasure(portion, foods, measures, foodId -> List.of(portion.measure()));
            return counted(portion, measure, measure);
        });
    }

    private static DietPlan withPortions(DietPlan plan, UnaryOperator<PlannedAlternative> check) {
        List<PlannedMeal> meals = plan.getMeals().stream()
                .map(meal -> new PlannedMeal(meal.name(), meal.time(),
                        meal.items().stream().map(item -> checkedItem(item, check)).toList(), meal.notes()))
                .toList();
        return plan.withContent(plan.getName(), plan.getTargets(), meals);
    }

    private static PlannedItem checkedItem(PlannedItem item, UnaryOperator<PlannedAlternative> check) {
        List<PlannedAlternative> alternatives = item.alternatives().stream().map(check).toList();
        PlannedAlternative own = check.apply(item.ownPortion());
        return new PlannedItem(own.foodId(), own.quantity(), own.measure(), alternatives);
    }

    private static Measure checkedMeasure(PlannedAlternative portion, Map<UUID, Food> foods,
                                          Map<UUID, List<HouseholdMeasure>> measures,
                                          Function<UUID, List<Measure>> keptMeasures) {
        Food food = foods.get(portion.foodId());
        checkUnit(food, portion.quantity());
        return storedMeasure(food, portion.measure(), measures, keptMeasures);
    }

    private static PlannedAlternative counted(PlannedAlternative portion, Measure countedBy, Measure measure) {
        return new PlannedAlternative(portion.foodId(),
                Measure.inWholesAndHalves(portion.quantity(), countedBy, measure), measure);
    }

    private static void checkUnit(Food food, Quantity quantity) {
        MeasurementUnit expected = food.getReferenceAmount().unit();
        if (quantity.unit() != expected) {
            throw new InvalidInputException("Quantity of " + food.getName() + " must be in " + expected);
        }
    }

    private static Measure storedMeasure(Food food, Measure requested, Map<UUID, List<HouseholdMeasure>> measures,
                                         Function<UUID, List<Measure>> keptMeasures) {
        if (requested == null) {
            return null;
        }
        return HouseholdMeasure.required(measures.getOrDefault(food.getId(), List.of()), keptMeasures.apply(food.getId()),
                food, requested.name());
    }
}
