package app.lyra.plan.application.service;

import app.lyra.care.FakeCareAccess;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.RICE;
import static app.lyra.plan.application.service.PlanTestData.lunchAndDinner;
import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EditPlanServiceTest {

    private static final UserId USER = UserId.random();

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final FakeCareAccess careAccess = new FakeCareAccess();
    private final EditPlanService service = new EditPlanService(repository, new PlanWriter(repository,
            new PlanFoodChecker((userId, ids) -> Map.of(RICE.getId(), RICE), PlanTestData.NO_MEASURES), careAccess));

    private final DietPlan plan = DietPlan.create("Cutting", targets(), lunchAndDinner());

    @Test
    void savesWhatTheChangeReturns() {
        repository.save(USER, plan);

        service.edit(USER, plan.getId(), stored -> stored.withContent("Bulking", stored.getTargets(), stored.getMeals()));

        assertThat(repository.findById(USER, plan.getId()).orElseThrow().getName()).isEqualTo("Bulking");
    }

    @Test
    void leavesThePlanOfTheNutritionistAlone() {
        DietPlan managed = plan.managedThrough(careAccess.link(UserId.random(), USER));
        repository.save(USER, managed);
        UUID id = managed.getId();

        assertThatThrownBy(() -> service.edit(USER, id, stored -> stored))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("managed by your nutritionist");
    }

    @Test
    void doesNotReachThePlanOfAnotherUser() {
        repository.save(UserId.random(), plan);
        UUID id = plan.getId();

        assertThatThrownBy(() -> service.edit(USER, id, stored -> stored)).isInstanceOf(PlanNotFoundException.class);
    }
}
