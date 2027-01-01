package app.lyra.connector.adapter.in.mcp;

import app.lyra.plan.application.port.in.ActivatePlanUseCase;
import app.lyra.plan.application.port.in.CreatePlanUseCase;
import app.lyra.plan.application.port.in.EditPlanUseCase;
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
import java.util.List;
import java.util.UUID;
import java.util.function.UnaryOperator;

@Component
@RequiredArgsConstructor
class PlanWriteTools {

    private static final String AMOUNT = "Amount in the unit of the food: grams, milliliters or portions";

    private final ConnectorSettings settings;
    private final CreatePlanUseCase createPlan;
    private final ActivatePlanUseCase activatePlan;
    private final EditPlanUseCase editPlan;
    private final FoodQuantities quantities;
    private final PlanTools planTools;

    @McpTool(name = "create_plan", description = "Creates a new diet plan. It does not become active by itself",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    PlanTools.PlanView create(@McpToolParam(description = "Plan name") String name,
                              @McpToolParam(description = "Daily targets") DailyTargets dailyTargets,
                              @McpToolParam(description = "Meals in order; time is HH:mm") List<PlanInput.Meal> meals) {
        return ToolCalls.write("create_plan name=" + name, () -> planTools.view(createPlan.create(settings.owner(), name,
                dailyTargets, meals.stream().map(this::meal).toList(), null)));
    }

    @McpTool(name = "activate_plan", description = "Makes a plan the one in use",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    PlanTools.PlanView activate(@McpToolParam(description = "Plan id, from list_plans") String planId) {
        return ToolCalls.write("activate_plan plan=" + planId,
                () -> planTools.view(activatePlan.activate(settings.owner(), ToolCalls.id(planId))));
    }

    @McpTool(name = "replace_plan_item",
            description = "Swaps the food of one item of a meal, or changes its amount when both food ids are the same. "
                    + "Swapping with one of the alternatives makes the two trade places. An item with a household measure "
                    + "is rounded to half measures. Amounts are still sent in the unit of the food",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    PlanTools.PlanView replaceItem(@McpToolParam(description = "Plan id") String planId,
                                   @McpToolParam(description = "Meal name, as in the plan") String mealName,
                                   @McpToolParam(description = "Food id of the item to take out") String foodId,
                                   @McpToolParam(description = "Food id to put in its place") String newFoodId,
                                   @McpToolParam(description = AMOUNT) BigDecimal amount) {
        return edit("replace_plan_item", planId, mealName, plan -> {
            UUID food = ToolCalls.id(newFoodId);
            FoodQuantities.Measured measured = quantities.of(food, amount);
            return plan.withItemReplaced(mealName, ToolCalls.id(foodId), food, measured.quantity(), measured.measure());
        });
    }

    @McpTool(name = "add_plan_item", description = "Adds a food to a meal of a plan",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    PlanTools.PlanView addItem(@McpToolParam(description = "Plan id") String planId,
                               @McpToolParam(description = "Meal name, as in the plan") String mealName,
                               @McpToolParam(description = "Food id, from search_foods") String foodId,
                               @McpToolParam(description = AMOUNT) BigDecimal amount) {
        return edit("add_plan_item", planId, mealName, plan -> {
            UUID food = ToolCalls.id(foodId);
            FoodQuantities.Measured measured = quantities.of(food, amount);
            return plan.withItemAdded(mealName, food, measured.quantity(), measured.measure());
        });
    }

    @McpTool(name = "remove_plan_item", description = "Removes an item, with its alternatives, from a meal of a plan",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    PlanTools.PlanView removeItem(@McpToolParam(description = "Plan id") String planId,
                                  @McpToolParam(description = "Meal name, as in the plan") String mealName,
                                  @McpToolParam(description = "Food id of the item") String foodId) {
        return edit("remove_plan_item", planId, mealName,
                plan -> plan.withItemRemoved(mealName, ToolCalls.id(foodId)));
    }

    private PlanTools.PlanView edit(String tool, String planId, String mealName, UnaryOperator<DietPlan> change) {
        return ToolCalls.write(tool + " plan=" + planId + " meal=" + mealName,
                () -> planTools.view(editPlan.edit(settings.owner(), ToolCalls.id(planId), change)));
    }

    private PlannedMeal meal(PlanInput.Meal meal) {
        return new PlannedMeal(meal.name(), time(meal.time()),
                meal.items().stream().map(this::item).toList(), meal.notes(), null, List.of());
    }

    private PlannedItem item(PlanInput.Item item) {
        UUID food = ToolCalls.id(item.foodId());
        List<PlannedAlternative> alternatives = item.alternatives() == null
                ? List.of()
                : item.alternatives().stream().map(this::alternative).toList();
        FoodQuantities.Measured measured = quantities.of(food, item.amount());
        return new PlannedItem(food, measured.quantity(), measured.measure(), alternatives);
    }

    private PlannedAlternative alternative(PlanInput.Alternative alternative) {
        UUID food = ToolCalls.id(alternative.foodId());
        FoodQuantities.Measured measured = quantities.of(food, alternative.amount());
        return new PlannedAlternative(food, measured.quantity(), measured.measure());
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
