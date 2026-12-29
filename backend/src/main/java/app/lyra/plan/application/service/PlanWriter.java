package app.lyra.plan.application.service;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.food.domain.Measure;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DietPlan;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;
import java.util.function.Function;

@Component
@RequiredArgsConstructor
class PlanWriter {

    private final PlanRepository planRepository;
    private final PlanFoodChecker foodChecker;
    private final CareAccessUseCase careAccess;

    DietPlan write(UserId owner, DietPlan plan, Function<UUID, List<Measure>> keptMeasures) {
        DietPlan checked = foodChecker.checked(owner, plan, keptMeasures);
        planRepository.save(owner, checked);
        return checked;
    }

    DietPlan writeChange(UserId owner, DietPlan stored, DietPlan changed) {
        DietPlan checked = foodChecker.checkedChange(owner, stored, changed);
        planRepository.save(owner, checked);
        return checked;
    }

    void requireNotManaged(UserId owner, DietPlan plan) {
        if (plan.isManagedThrough(careAccess.activeLinkOfClient(owner))) {
            throw new InvalidInputException("This plan is managed by your nutritionist. Duplicate it to make your own");
        }
    }
}
