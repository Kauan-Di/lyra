package app.lyra.connector.adapter.in.mcp;

import app.lyra.plan.application.port.in.ActivatePlanUseCase;
import app.lyra.plan.application.port.in.CreatePlanUseCase;
import app.lyra.plan.application.port.in.GetPlanUseCase;
import app.lyra.plan.application.port.in.ReplacePlanUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;

@Component
@RequiredArgsConstructor
class PlanWriteTools {

    private static final String AMOUNT = "Amount in the unit of the food: grams, milliliters or portions";

    private final ConnectorSettings settings;
    private final CreatePlanUseCase createPlan;
    private final ActivatePlanUseCase activatePlan;
    private final GetPlanUseCase getPlan;
    private final ReplacePlanUseCase replacePlan;
    private final FoodQuantities quantities;
    private final PlanTools planTools;

    @McpTool(name = "create_plan", description = "Creates a new diet plan. It does not become active by itself",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    PlanTools.PlanView create(@McpToolParam(description = "Plan name") String name,
                              @McpToolParam(description = "Daily targets") DailyTargets dailyTargets,
                              @McpToolParam(description = "Meals in order; time is HH:mm") List<PlanInput.Meal> meals) {
        return ToolCalls.answer(() -> planTools.view(createPlan.create(settings.owner(), name, dailyTargets,
                meals.stream().map(this::meal).toList(), null)));
    }

    @McpTool(name = "activate_plan", description = "Makes a plan the one in use",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    PlanTools.PlanView activate(@McpToolParam(description = "Plan id, from list_plans") String planId) {
        return ToolCalls.answer(() -> planTools.view(activatePlan.activate(settings.owner(), ToolCalls.id(planId))));
    }

    @McpTool(name = "replace_plan_item", description = "Swaps the food of one item of a meal, keeping its alternatives",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    PlanTools.PlanView replaceItem(@McpToolParam(description = "Plan id") String planId,
                                   @McpToolParam(description = "Meal name, as in the plan") String mealName,
                                   @McpToolParam(description = "Food id of the item to take out") String foodId,
                                   @McpToolParam(description = "Food id to put in its place") String newFoodId,
                                   @McpToolParam(description = AMOUNT) BigDecimal amount) {
        return ToolCalls.answer(() -> changeMeal(planId, mealName, items -> {
            int position = positionOf(items, ToolCalls.id(foodId));
            UUID food = ToolCalls.id(newFoodId);
            List<PlannedAlternative> alternatives = items.get(position).alternatives().stream()
                    .filter(alternative -> !alternative.foodId().equals(food))
                    .toList();
            items.set(position, new PlannedItem(food, quantities.of(food, amount), alternatives));
        }));
    }

    @McpTool(name = "add_plan_item", description = "Adds a food to a meal of a plan",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    PlanTools.PlanView addItem(@McpToolParam(description = "Plan id") String planId,
                               @McpToolParam(description = "Meal name, as in the plan") String mealName,
                               @McpToolParam(description = "Food id, from search_foods") String foodId,
                               @McpToolParam(description = AMOUNT) BigDecimal amount) {
        return ToolCalls.answer(() -> changeMeal(planId, mealName, items -> {
            UUID food = ToolCalls.id(foodId);
            items.add(new PlannedItem(food, quantities.of(food, amount)));
        }));
    }

    @McpTool(name = "remove_plan_item", description = "Removes an item, with its alternatives, from a meal of a plan",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    PlanTools.PlanView removeItem(@McpToolParam(description = "Plan id") String planId,
                                  @McpToolParam(description = "Meal name, as in the plan") String mealName,
                                  @McpToolParam(description = "Food id of the item") String foodId) {
        return ToolCalls.answer(() -> changeMeal(planId, mealName,
                items -> items.remove(positionOf(items, ToolCalls.id(foodId)))));
    }

    private synchronized PlanTools.PlanView changeMeal(String planId, String mealName, Consumer<List<PlannedItem>> change) {
        DietPlan plan = getPlan.getPlan(settings.owner(), ToolCalls.id(planId));
        if (plan.getMeals().stream().noneMatch(meal -> meal.name().equals(mealName))) {
            throw new InvalidInputException("The plan has no meal named " + mealName);
        }
        List<PlannedMeal> meals = plan.getMeals().stream()
                .map(meal -> meal.name().equals(mealName) ? changed(meal, change) : meal)
                .toList();
        return planTools.view(replacePlan.replace(settings.owner(), plan.getId(), plan.getName(), plan.getTargets(),
                meals, plan.getPeriod()));
    }

    private static PlannedMeal changed(PlannedMeal meal, Consumer<List<PlannedItem>> change) {
        List<PlannedItem> items = new ArrayList<>(meal.items());
        change.accept(items);
        return new PlannedMeal(meal.name(), meal.time(), items, meal.notes());
    }

    private static int positionOf(List<PlannedItem> items, UUID foodId) {
        List<PlannedItem> found = items.stream().filter(item -> item.foodId().equals(foodId)).toList();
        if (found.size() != 1) {
            throw new InvalidInputException(found.isEmpty()
                    ? "The meal has no item with this food"
                    : "The meal has this food more than once, change it in the app");
        }
        return items.indexOf(found.getFirst());
    }

    private PlannedMeal meal(PlanInput.Meal meal) {
        return new PlannedMeal(meal.name(), time(meal.time()),
                meal.items().stream().map(this::item).toList(), meal.notes());
    }

    private PlannedItem item(PlanInput.Item item) {
        UUID food = ToolCalls.id(item.foodId());
        List<PlannedAlternative> alternatives = item.alternatives() == null
                ? List.of()
                : item.alternatives().stream().map(this::alternative).toList();
        return new PlannedItem(food, quantities.of(food, item.amount()), alternatives);
    }

    private PlannedAlternative alternative(PlanInput.Alternative alternative) {
        UUID food = ToolCalls.id(alternative.foodId());
        return new PlannedAlternative(food, quantities.of(food, alternative.amount()));
    }

    private static LocalTime time(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalTime.parse(value);
        } catch (DateTimeParseException cause) {
            throw new InvalidInputException("Meal times must be written as HH:mm");
        }
    }
}
