package app.lyra.plan.application.service;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.plan.application.port.in.ReplacePlanUseCase;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class ReplacePlanService implements ReplacePlanUseCase {

    private final PlanRepository planRepository;
    private final PlanFoodChecker foodChecker;
    private final CareAccessUseCase careAccess;

    @Override
    @Transactional
    public DietPlan replace(UserId userId, UUID id, String name, DailyTargets targets, List<PlannedMeal> meals,
                            PlanPeriod period) {
        planRepository.lockPlanChanges(userId);
        DietPlan plan = planRepository.findById(userId, id).orElseThrow(() -> new PlanNotFoundException(id));
        if (plan.isManagedThrough(careAccess.activeLinkOfClient(userId))) {
            throw new InvalidInputException("This plan is managed by your nutritionist. Duplicate it to make your own");
        }
        DietPlan changed = foodChecker.checked(userId, plan.withContent(name, targets, meals).withPeriod(period),
                plan::storedMeasuresOf);
        planRepository.save(userId, changed);
        return changed;
    }
}
