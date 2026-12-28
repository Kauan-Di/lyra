package app.lyra.plan.application.port.in;

import app.lyra.plan.domain.DietPlan;
import app.lyra.shared.domain.UserId;

import java.util.UUID;
import java.util.function.UnaryOperator;

public interface EditPlanUseCase {

    DietPlan edit(UserId userId, UUID id, UnaryOperator<DietPlan> change);
}
