package app.lyra.plan.application.service;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.plan.application.port.in.ClientPlansUseCase;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
class ClientPlansService implements ClientPlansUseCase {

    private final PlanRepository planRepository;
    private final PlanWriter writer;
    private final PlanActivation activation;
    private final CareAccessUseCase careAccess;

    @Override
    public List<DietPlan> list(UserId nutritionistId, UserId clientId) {
        UUID link = careAccess.requireLink(nutritionistId, clientId);
        return planRepository.findAll(clientId).stream().filter(plan -> link.equals(plan.getCareLinkId())).toList();
    }

    @Override
    public DietPlan get(UserId nutritionistId, UserId clientId, UUID planId) {
        return managed(careAccess.requireLink(nutritionistId, clientId), clientId, planId);
    }

    @Override
    @Transactional
    public DietPlan create(UserId nutritionistId, UserId clientId, String name, DailyTargets targets, List<PlannedMeal> meals,
                           PlanPeriod period) {
        UUID link = careAccess.requireLink(nutritionistId, clientId);
        planRepository.lockPlanChanges(clientId);
        boolean isFirst = list(nutritionistId, clientId).isEmpty();
        DietPlan plan = DietPlan.create(name, targets, meals).withPeriod(period).managedThrough(link);
        DietPlan written = writer.write(clientId, plan, foodId -> List.of());
        return isFirst ? activation.activate(clientId, written) : written;
    }

    @Override
    @Transactional
    public DietPlan replace(UserId nutritionistId, UserId clientId, UUID planId, String name, DailyTargets targets,
                            List<PlannedMeal> meals, PlanPeriod period, boolean optionsSent) {
        UUID link = careAccess.requireLink(nutritionistId, clientId);
        planRepository.lockPlanChanges(clientId);
        DietPlan plan = managed(link, clientId, planId);
        plan.requireOptionsSent(optionsSent);
        return writer.write(clientId, plan.withContent(name, targets, meals).withPeriod(period), plan::storedMeasuresOf);
    }

    @Override
    @Transactional
    public DietPlan activate(UserId nutritionistId, UserId clientId, UUID planId) {
        UUID link = careAccess.requireLink(nutritionistId, clientId);
        planRepository.lockPlanChanges(clientId);
        return activation.activate(clientId, managed(link, clientId, planId));
    }

    @Override
    @Transactional
    public void delete(UserId nutritionistId, UserId clientId, UUID planId) {
        UUID link = careAccess.requireLink(nutritionistId, clientId);
        planRepository.lockPlanChanges(clientId);
        managed(link, clientId, planId);
        planRepository.delete(clientId, planId);
    }

    private DietPlan managed(UUID link, UserId clientId, UUID planId) {
        return planRepository.findById(clientId, planId)
                .filter(plan -> link.equals(plan.getCareLinkId()))
                .orElseThrow(() -> new PlanNotFoundException(planId));
    }
}
