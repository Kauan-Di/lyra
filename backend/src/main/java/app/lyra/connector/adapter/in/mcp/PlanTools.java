package app.lyra.connector.adapter.in.mcp;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.application.port.in.GetPlanUseCase;
import app.lyra.plan.application.port.in.ListPlansUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class PlanTools {

    private final ConnectorSettings settings;
    private final GetActivePlanUseCase getActivePlan;
    private final GetPlanUseCase getPlan;
    private final ListPlansUseCase listPlans;
    private final FindFoodsByIdsUseCase findFoods;
    private final CareAccessUseCase careAccess;

    @McpTool(name = "get_active_plan", description = "The diet plan in use now: daily targets, meals, items and their alternatives. A plan managed by a nutritionist cannot be changed by the user",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false, openWorldHint = false))
    PlanView activePlan() {
        return ToolCalls.answer(() -> view(getActivePlan.getActivePlan(settings.owner())
                .orElseThrow(() -> new NotFoundException("There is no active plan"))));
    }

    @McpTool(name = "list_plans", description = "All diet plans of the user, saying which one is active",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false, openWorldHint = false))
    List<PlanSummary> plans() {
        return ToolCalls.answer(() -> {
            Optional<UUID> link = careAccess.activeLinkOfClient(settings.owner());
            return listPlans.listPlans(settings.owner()).stream()
                    .map(plan -> new PlanSummary(plan.getId(), plan.getName(), plan.isActive(), plan.isManagedThrough(link)))
                    .toList();
        });
    }

    @McpTool(name = "get_plan", description = "One diet plan by its id",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false, openWorldHint = false))
    PlanView plan(@McpToolParam(description = "Plan id, from list_plans") String planId) {
        return ToolCalls.answer(() -> view(getPlan.getPlan(settings.owner(), ToolCalls.id(planId))));
    }

    private PlanView view(DietPlan plan) {
        Map<UUID, Food> foods = findFoods.findByIds(settings.owner(), plan.foodIds());
        boolean managed = plan.isManagedThrough(careAccess.activeLinkOfClient(settings.owner()));
        return new PlanView(plan.getId(), plan.getName(), plan.isActive(), managed, plan.getPeriod(), plan.getTargets(),
                plan.getMeals().stream().map(meal -> mealView(meal, foods)).toList());
    }

    private static MealView mealView(PlannedMeal meal, Map<UUID, Food> foods) {
        return new MealView(meal.name(), meal.time(), meal.notes(),
                meal.items().stream().map(item -> itemView(item, foods)).toList());
    }

    private static ItemView itemView(PlannedItem item, Map<UUID, Food> foods) {
        Food food = foods.get(item.foodId());
        return new ItemView(item.foodId(), food.getName(), item.quantity(), item.measure(),
                food.getReferenceAmount(), food.getNutrients(),
                item.alternatives().stream().map(alternative -> alternativeView(alternative, foods)).toList());
    }

    private static AlternativeView alternativeView(PlannedAlternative alternative, Map<UUID, Food> foods) {
        Food food = foods.get(alternative.foodId());
        return new AlternativeView(alternative.foodId(), food.getName(), alternative.quantity(), alternative.measure(),
                food.getReferenceAmount(), food.getNutrients());
    }

    record PlanSummary(UUID id, String name, boolean active, boolean managedByNutritionist) {
    }

    record PlanView(UUID id, String name, boolean active, boolean managedByNutritionist, PlanPeriod period,
                    DailyTargets dailyTargets, List<MealView> meals) {
    }

    record MealView(String name, LocalTime time, String notes, List<ItemView> items) {
    }

    record ItemView(UUID foodId, String food, Quantity quantity, Measure measure, Quantity nutrientsPer,
                    Nutrients nutrients, List<AlternativeView> alternatives) {
    }

    record AlternativeView(UUID foodId, String food, Quantity quantity, Measure measure, Quantity nutrientsPer,
                           Nutrients nutrients) {
    }
}
