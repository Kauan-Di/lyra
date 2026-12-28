package app.lyra.plan.application.service;

import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DietPlan;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class PlanActivation {

    private final PlanRepository planRepository;

    DietPlan activate(UserId userId, DietPlan plan) {
        if (plan.isActive()) {
            return plan;
        }
        planRepository.findActive(userId).ifPresent(current -> planRepository.save(userId, current.deactivated()));
        DietPlan activated = plan.activated();
        planRepository.save(userId, activated);
        return activated;
    }
}
