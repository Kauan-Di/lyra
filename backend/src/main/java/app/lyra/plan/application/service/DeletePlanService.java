package app.lyra.plan.application.service;

import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.application.port.in.DeletePlanUseCase;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
class DeletePlanService implements DeletePlanUseCase {

    private final PlanRepository planRepository;
    private final PlanWriter writer;

    @Override
    @Transactional
    public void delete(UserId userId, UUID id) {
        planRepository.lockPlanChanges(userId);
        DietPlan plan = planRepository.findById(userId, id).orElseThrow(() -> new PlanNotFoundException(id));
        writer.requireNotManaged(userId, plan);
        planRepository.delete(userId, id);
    }
}
