package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.ChooseMealOptionUseCase;
import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.MealNotFoundException;
import app.lyra.diary.domain.MealOptionNotFoundException;
import app.lyra.diary.domain.NoActivePlanException;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedSlot;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
class ChooseMealOptionService implements ChooseMealOptionUseCase {

    private final GetActivePlanUseCase getActivePlan;
    private final FindFoodsByIdsUseCase findFoods;
    private final GetDiaryDayUseCase getDiaryDay;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    @Transactional
    public DiaryDay choose(UserId userId, LocalDate date, String mealName, String optionName) {
        String meal = required(mealName, "The meal name is required");
        String option = required(optionName, "The option name is required");
        DietPlan plan = getActivePlan.getActivePlan(userId).orElseThrow(NoActivePlanException::new);
        List<PlannedSlot> slots = plan.slotsOf(meal, option);
        if (slots.isEmpty()) {
            throw new MealOptionNotFoundException(meal, option);
        }
        diaryEntryRepository.lockDay(userId, date);
        List<DiaryEntry> current = diaryEntryRepository.findByDate(userId, date).stream()
                .filter(entry -> entry.cameFromMeal(meal))
                .toList();
        if (current.isEmpty()) {
            throw new MealNotFoundException(date, meal);
        }
        if (!isAlreadyChosen(current, option)) {
            current.forEach(entry -> diaryEntryRepository.deleteById(userId, entry.getId()));
            diaryEntryRepository.addAll(userId, entriesOf(userId, date, slots));
        }
        return getDiaryDay.getDay(userId, date);
    }

    private List<DiaryEntry> entriesOf(UserId userId, LocalDate date, List<PlannedSlot> slots) {
        Set<UUID> foodIds = slots.stream().map(slot -> slot.item().foodId()).collect(Collectors.toSet());
        Map<UUID, Food> foods = findFoods.findByIds(userId, foodIds);
        return slots.stream().map(slot -> PlanEntries.entryOf(slot, foods, date, false)).toList();
    }

    private static boolean isAlreadyChosen(List<DiaryEntry> current, String option) {
        return current.stream().allMatch(entry -> option.equals(entry.getPlanned().orElseThrow().optionName()));
    }

    private static String required(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new InvalidInputException(message);
        }
        return value.trim();
    }
}
