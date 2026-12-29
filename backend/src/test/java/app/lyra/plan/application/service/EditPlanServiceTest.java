package app.lyra.plan.application.service;

import app.lyra.care.FakeCareAccess;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.RICE;
import static app.lyra.plan.application.service.PlanTestData.lunchAndDinner;
import static app.lyra.plan.application.service.PlanTestData.meal;
import static app.lyra.plan.application.service.PlanTestData.riceInGrams;
import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EditPlanServiceTest {

    private static final UserId USER = UserId.random();
    private static final Food BEANS = Food.custom("Feijão", RICE.getReferenceAmount(), RICE.getNutrients());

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
    void leavesUntouchedPortionsAsStoredAfterTheMeasureWasCorrected() {
        PlannedItem sliced = new PlannedItem(RICE.getId(), grams("75"), slice("25"),
                List.of(new PlannedAlternative(BEANS.getId(), grams("50"), slice("25"))));
        DietPlan stored = DietPlan.create("Cutting", targets(), List.of(meal("Almoço", sliced), meal("Jantar", riceInGrams("100"))));
        repository.save(USER, stored);

        DietPlan edited = serviceWithSliceOf("30").edit(USER, stored.getId(),
                current -> current.withItemAdded("Jantar", BEANS.getId(), grams("40"), null));

        assertThat(edited.getMeals().getFirst().items()).containsExactly(sliced);
    }

    @Test
    void leavesBothPortionsAsStoredWhenTheItemSwapsPlacesWithItsAlternative() {
        PlannedItem sliced = new PlannedItem(RICE.getId(), grams("75"), slice("25"),
                List.of(new PlannedAlternative(BEANS.getId(), grams("50"), slice("25"))));
        DietPlan stored = DietPlan.create("Cutting", targets(), List.of(meal("Almoço", sliced)));
        repository.save(USER, stored);

        DietPlan edited = serviceWithSliceOf("30").edit(USER, stored.getId(),
                current -> current.withItemReplaced("Almoço", RICE.getId(), BEANS.getId(), grams("50"), null));

        assertThat(edited.getMeals().getFirst().items()).containsExactly(new PlannedItem(BEANS.getId(), grams("50"), slice("25"),
                List.of(new PlannedAlternative(RICE.getId(), grams("75"), slice("25")))));
    }

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void countsAChangedPortionByTheMeasureOfToday(boolean swapped) {
        PlannedItem sliced = new PlannedItem(RICE.getId(), grams("75"), slice("25"),
                List.of(new PlannedAlternative(BEANS.getId(), grams("50"), slice("25"))));
        DietPlan stored = DietPlan.create("Cutting", targets(), List.of(meal("Almoço", sliced)));
        repository.save(USER, stored);
        UUID newFood = swapped ? BEANS.getId() : RICE.getId();

        DietPlan edited = serviceWithSliceOf("30").edit(USER, stored.getId(),
                current -> current.withItemReplaced("Almoço", RICE.getId(), newFood, grams("90"), null));

        PlannedItem item = edited.getMeals().getFirst().items().getFirst();
        assertThat(item.quantity().amount()).isEqualByComparingTo("90");
        assertThat(item.measure()).isEqualTo(slice("30"));
    }

    @Test
    void countsAChangedPortionByItsOwnCopyOfADeletedMeasure() {
        DietPlan stored = DietPlan.create("Cutting", targets(), List.of(
                meal("Almoço", new PlannedItem(RICE.getId(), grams("40"), slice("20"), List.of())),
                meal("Jantar", new PlannedItem(RICE.getId(), grams("50"), slice("25"), List.of()))));
        repository.save(USER, stored);

        DietPlan edited = service.edit(USER, stored.getId(),
                current -> current.withItemReplaced("Jantar", RICE.getId(), RICE.getId(), grams("75"), null));

        PlannedItem dinner = edited.getMeals().getLast().items().getFirst();
        assertThat(dinner.quantity().amount()).isEqualByComparingTo("75");
        assertThat(dinner.measure()).isEqualTo(slice("25"));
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

    private EditPlanService serviceWithSliceOf(String amount) {
        return new EditPlanService(repository, new PlanWriter(repository, new PlanFoodChecker(
                (userId, ids) -> Map.of(RICE.getId(), RICE, BEANS.getId(), BEANS),
                (userId, ids) -> Map.of(RICE.getId(), List.of(HouseholdMeasure.create(RICE.getId(), slice(amount))),
                        BEANS.getId(), List.of(HouseholdMeasure.create(BEANS.getId(), slice(amount))))), careAccess));
    }

    private static Measure slice(String amount) {
        return new Measure("fatia", "fatias", new BigDecimal(amount));
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
