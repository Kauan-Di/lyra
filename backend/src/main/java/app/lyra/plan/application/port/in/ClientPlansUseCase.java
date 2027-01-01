package app.lyra.plan.application.port.in;

import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import java.util.List;
import java.util.UUID;

public interface ClientPlansUseCase {

    List<DietPlan> list(UserId nutritionistId, UserId clientId);

    DietPlan get(UserId nutritionistId, UserId clientId, UUID planId);

    DietPlan create(UserId nutritionistId, UserId clientId, String name, DailyTargets targets, List<PlannedMeal> meals,
                    PlanPeriod period);

    DietPlan replace(UserId nutritionistId, UserId clientId, UUID planId, String name, DailyTargets targets,
                     List<PlannedMeal> meals, PlanPeriod period, boolean optionsSent);

    DietPlan activate(UserId nutritionistId, UserId clientId, UUID planId);

    void delete(UserId nutritionistId, UserId clientId, UUID planId);
}
