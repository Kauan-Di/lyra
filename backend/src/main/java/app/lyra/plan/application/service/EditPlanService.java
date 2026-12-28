package app.lyra.plan.application.service;

import app.lyra.plan.application.port.in.EditPlanUseCase;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.function.UnaryOperator;

@Service
@RequiredArgsConstructor
class EditPlanService implements EditPlanUseCase {

    private final PlanRepository planRepository;
    private final PlanWriter writer;

    @Override
    @Transactional
    public DietPlan edit(UserId userId, UUID id, UnaryOperator<DietPlan> change) {
        planRepository.lockPlanChanges(userId);
        DietPlan plan = planRepository.findById(userId, id).orElseThrow(() -> new PlanNotFoundException(id));
        writer.requireNotManaged(userId, plan);
        return writer.write(userId, change.apply(plan), plan::storedMeasuresOf);
    }
}
