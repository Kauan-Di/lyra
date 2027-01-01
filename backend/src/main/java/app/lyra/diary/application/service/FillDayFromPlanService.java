package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.FillDayFromPlanUseCase;
import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.NoActivePlanException;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.domain.DietPlan;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class FillDayFromPlanService implements FillDayFromPlanUseCase {

    private final GetActivePlanUseCase getActivePlan;
    private final FindFoodsByIdsUseCase findFoods;
    private final GetDiaryDayUseCase getDiaryDay;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    @Transactional
    public DiaryDay fillDay(UserId userId, LocalDate date, boolean eaten, boolean inPeriodOnly) {
        DietPlan plan = getActivePlan.getActivePlan(userId).orElseThrow(NoActivePlanException::new);
        if (inPeriodOnly && !plan.covers(date)) {
            return getDiaryDay.getDay(userId, date);
        }
        diaryEntryRepository.lockDay(userId, date);
        if (!diaryEntryRepository.findByDate(userId, date).isEmpty()) {
            return getDiaryDay.getDay(userId, date);
        }
        Map<UUID, Food> foods = findFoods.findByIds(userId, plan.foodIds());
        List<DiaryEntry> entries = plan.defaultSlots().stream()
                .map(slot -> PlanEntries.entryOf(slot, foods, date, eaten))
                .toList();
        diaryEntryRepository.addAll(userId, entries);
        return getDiaryDay.getDay(userId, date);
    }
}
