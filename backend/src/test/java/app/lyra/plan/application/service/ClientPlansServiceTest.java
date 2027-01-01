package app.lyra.plan.application.service;

import app.lyra.care.FakeCareAccess;
import app.lyra.care.domain.ClientNotFoundException;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.MealOption;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.RICE;
import static app.lyra.plan.application.service.PlanTestData.lunchAndDinner;
import static app.lyra.plan.application.service.PlanTestData.riceInGrams;
import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ClientPlansServiceTest {

    private final UserId nutritionist = UserId.random();
    private final UserId client = UserId.random();
    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final FakeCareAccess care = new FakeCareAccess();
    private final PlanFoodChecker checker = new PlanFoodChecker((userId, ids) -> Map.of(RICE.getId(), RICE), PlanTestData.NO_MEASURES);
    private final PlanWriter writer = new PlanWriter(repository, checker, care);
    private final ClientPlansService service = new ClientPlansService(repository, writer, new PlanActivation(repository), care);
    private final ReplacePlanService ownReplace = new ReplacePlanService(repository, writer);
    private final DeletePlanService ownDelete = new DeletePlanService(repository, writer);

    private DietPlan written(String name) {
        return service.create(nutritionist, client, name, targets(), lunchAndDinner(), null);
    }

    @Test
    void theFirstPlanWrittenForAClientBecomesActiveAndTheNextDoesNot() {
        UUID link = care.link(nutritionist, client);
        DietPlan own = DietPlan.create("Own", targets(), lunchAndDinner()).activated();
        repository.save(client, own);

        DietPlan first = written("First");
        DietPlan second = written("Second");

        assertThat(first.isActive()).isTrue();
        assertThat(first.getCareLinkId()).isEqualTo(link);
        assertThat(second.isActive()).isFalse();
        assertThat(repository.findById(client, own.getId()).orElseThrow().isActive()).isFalse();
    }

    @Test
    void theNutritionistSeesAndChangesOnlyThePlansWrittenThroughTheLink() {
        care.link(nutritionist, client);
        DietPlan own = DietPlan.create("Own", targets(), lunchAndDinner());
        repository.save(client, own);
        DietPlan written = written("Written");

        assertThat(service.list(nutritionist, client)).extracting(DietPlan::getName).containsExactly("Written");
        assertThatThrownBy(() -> service.get(nutritionist, client, own.getId())).isInstanceOf(PlanNotFoundException.class);
        assertThatThrownBy(() -> service.delete(nutritionist, client, own.getId())).isInstanceOf(PlanNotFoundException.class);
        DietPlan changed = service.replace(nutritionist, client, written.getId(), "Changed", targets(), lunchAndDinner(), null, true);
        assertThat(service.get(nutritionist, client, written.getId()).getName()).isEqualTo("Changed");
        assertThat(changed.isActive()).isTrue();
        service.delete(nutritionist, client, written.getId());
        assertThat(repository.findAll(client)).containsExactly(own);
    }

    @Test
    void theNutritionistChoosesWhichOfTheirPlansIsActive() {
        care.link(nutritionist, client);
        DietPlan first = written("First");
        DietPlan second = written("Second");

        service.activate(nutritionist, client, second.getId());

        assertThat(repository.findActive(client)).map(DietPlan::getId).contains(second.getId());
        assertThat(repository.findById(client, first.getId()).orElseThrow().isActive()).isFalse();
    }

    @Test
    void theClientCannotChangeOrDeleteAManagedPlanUntilTheLinkEnds() {
        care.link(nutritionist, client);
        DietPlan plan = written("Written");

        assertThatThrownBy(() -> ownReplace.replace(client, plan.getId(), "Mine", targets(), lunchAndDinner(), null, true))
                .isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> ownDelete.delete(client, plan.getId())).isInstanceOf(InvalidInputException.class);

        care.end(client);
        assertThat(ownReplace.replace(client, plan.getId(), "Mine", targets(), lunchAndDinner(), null, true).getName()).isEqualTo("Mine");
        assertThatThrownBy(() -> service.list(nutritionist, client)).isInstanceOf(ClientNotFoundException.class);
    }

    @Test
    void aNewLinkDoesNotTakeBackThePlansOfAnOldOne() {
        care.link(nutritionist, client);
        DietPlan old = written("Old");
        care.end(client);

        care.link(nutritionist, client);

        assertThat(service.list(nutritionist, client)).isEmpty();
        assertThat(ownReplace.replace(client, old.getId(), "Mine", targets(), lunchAndDinner(), null, true).getName()).isEqualTo("Mine");
    }

    @Test
    void aStrangerIsNotAnyonesNutritionist() {
        care.link(nutritionist, client);
        UserId stranger = UserId.random();

        assertThatThrownBy(() -> service.list(stranger, client)).isInstanceOf(ClientNotFoundException.class);
        assertThatThrownBy(() -> service.create(stranger, client, "X", targets(), lunchAndDinner(), null))
                .isInstanceOf(ClientNotFoundException.class);
    }

    @Test
    void theNutritionistDoesNotReplaceOptionsThatTheRequestDoesNotKnow() {
        care.link(nutritionist, client);
        PlannedMeal lunch = new PlannedMeal("Almoço", null, List.of(riceInGrams("100")), null, "Com feijão",
                List.of(new MealOption("Sem feijão", List.of(riceInGrams("150")))));
        UUID id = service.create(nutritionist, client, "Cutting", targets(), List.of(lunch), null).getId();
        List<PlannedMeal> meals = lunchAndDinner();

        assertThatThrownBy(() -> service.replace(nutritionist, client, id, "Changed", targets(), meals, null, false))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("Update the app");
    }
}
