package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.Alternative;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.Macros;
import app.lyra.diary.domain.PlanMeal;
import app.lyra.diary.domain.PlanSlot;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedSlot;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
class GetDiaryDayService implements GetDiaryDayUseCase {

    private final GetActivePlanUseCase getActivePlan;
    private final FindFoodsByIdsUseCase findFoods;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    public DiaryDay getDay(UserId userId, LocalDate date) {
        Optional<DietPlan> plan = getActivePlan.getActivePlan(userId);
        Optional<Macros> targets = plan.map(active -> toMacros(active.getTargets()));
        Map<Integer, PlanSlot> planSlots = plan.map(active -> planSlotsOf(userId, active)).orElse(Map.of());
        List<PlanMeal> planMeals = plan.map(GetDiaryDayService::planMealsOf).orElse(List.of());
        return new DiaryDay(date, diaryEntryRepository.findByDate(userId, date), targets, planSlots, planMeals);
    }

    private Map<Integer, PlanSlot> planSlotsOf(UserId userId, DietPlan plan) {
        List<PlannedSlot> slots = plan.slots();
        Set<UUID> alternativeFoodIds = slots.stream()
                .flatMap(slot -> slot.item().alternatives().stream())
                .map(PlannedAlternative::foodId)
                .collect(Collectors.toSet());
        if (alternativeFoodIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, Food> foods = findFoods.findByIds(userId, alternativeFoodIds);
        Map<Integer, PlanSlot> planSlots = new HashMap<>();
        for (PlannedSlot slot : slots) {
            PlannedItem item = slot.item();
            if (!item.alternatives().isEmpty()) {
                List<Alternative> alternatives = item.alternatives().stream()
                        .map(alternative -> Alternative.of(foods.get(alternative.foodId()), alternative.quantity(), alternative.measure()))
                        .toList();
                planSlots.put(slot.number(), new PlanSlot(item.foodId(), alternatives));
            }
        }
        return planSlots;
    }

    private static List<PlanMeal> planMealsOf(DietPlan plan) {
        return plan.getMeals().stream()
                .map(meal -> new PlanMeal(meal.name(), meal.notes(), meal.optionNames()))
                .toList();
    }

    private static Macros toMacros(DailyTargets targets) {
        return new Macros(targets.kcal(), targets.protein(), targets.carbohydrate(), targets.fat());
    }
}
