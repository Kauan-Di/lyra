package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static app.lyra.plan.domain.TestMeals.plannedMeal;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DietPlanItemChangeTest {

    private static final UUID CHICKEN = UUID.randomUUID();
    private static final UUID BEEF = UUID.randomUUID();
    private static final UUID FISH = UUID.randomUUID();
    private static final UUID RICE = UUID.randomUUID();
    private static final UUID PASTA = UUID.randomUUID();
    private static final Measure FILLET = new Measure("filé", "filés", new BigDecimal("100"));
    private static final Measure STEAK = new Measure("bife", "bifes", new BigDecimal("110"));

    private final DietPlan plan = DietPlan.create("Cutting",
            new DailyTargets(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE),
            List.of(plannedMeal("Almoço", null, List.of(
                            new PlannedItem(CHICKEN, grams("150"), FILLET, List.of(
                                    new PlannedAlternative(BEEF, grams("110"), STEAK),
                                    new PlannedAlternative(FISH, grams("180")))),
                            new PlannedItem(RICE, grams("300"))), "sem sal"),
                    plannedMeal("Jantar", null, List.of(new PlannedItem(RICE, grams("250"))), null)));

    @Test
    void anAlternativeAndTheItemTradePlacesKeepingTheirMeasures() {
        PlannedMeal lunch = plan.withItemReplaced("Almoço", CHICKEN, BEEF, grams("220"), null).getMeals().getFirst();

        assertThat(lunch.items().getFirst()).isEqualTo(new PlannedItem(BEEF, grams("220"), STEAK, List.of(
                new PlannedAlternative(CHICKEN, grams("150"), FILLET),
                new PlannedAlternative(FISH, grams("180")))));
        assertThat(lunch.items()).extracting(PlannedItem::foodId).containsExactly(BEEF, RICE);
        assertThat(lunch.notes()).isEqualTo("sem sal");
    }

    @Test
    void aFoodFromOutsideTakesThePlaceAndKeepsTheAlternatives() {
        PlannedItem item = plan.withItemReplaced("Almoço", CHICKEN, PASTA, grams("90"), null).getMeals().getFirst().items().getFirst();

        assertThat(item.foodId()).isEqualTo(PASTA);
        assertThat(item.measure()).isNull();
        assertThat(item.alternatives()).extracting(PlannedAlternative::foodId).containsExactly(BEEF, FISH);
    }

    @Test
    void changingOnlyTheAmountKeepsTheMeasureAndTheAlternatives() {
        PlannedItem item = plan.withItemReplaced("Almoço", CHICKEN, CHICKEN, grams("200"), null).getMeals().getFirst().items().getFirst();

        assertThat(item.quantity()).isEqualTo(grams("200"));
        assertThat(item.measure()).isEqualTo(FILLET);
        assertThat(item.alternatives()).hasSize(2);
    }

    @Test
    void addsAndRemovesAnItemOfOneMealOnly() {
        DietPlan added = plan.withItemAdded("Jantar", PASTA, grams("80"), null);
        DietPlan removed = added.withItemRemoved("Jantar", RICE);

        assertThat(removed.getMeals().get(1).items()).extracting(PlannedItem::foodId).containsExactly(PASTA);
        assertThat(removed.getMeals().getFirst()).isEqualTo(plan.getMeals().getFirst());
    }

    @Test
    void aMealNeverGetsTheSameFoodTwice() {
        assertThatThrownBy(() -> plan.withItemAdded("Almoço", RICE, grams("1"), null))
                .isInstanceOf(InvalidInputException.class).hasMessage("The meal already has this food");
        assertThatThrownBy(() -> plan.withItemReplaced("Almoço", CHICKEN, RICE, grams("1"), null))
                .hasMessage("The meal already has this food");
    }

    @Test
    void refusesAMealOrAnItemThatIsNotThere() {
        assertThatThrownBy(() -> plan.withItemRemoved("Ceia", RICE)).hasMessage("The plan has no meal named Ceia");
        assertThatThrownBy(() -> plan.withItemRemoved("Jantar", PASTA)).hasMessage("The meal has no item with this food");
    }

    @Test
    void anItemRepeatedByTheAppCannotBeToldApart() {
        DietPlan repeated = plan.withContent("Cutting", plan.getTargets(), List.of(plannedMeal("Lanche", null,
                List.of(new PlannedItem(RICE, grams("1")), new PlannedItem(RICE, grams("2"))), null)));

        assertThatThrownBy(() -> repeated.withItemRemoved("Lanche", RICE))
                .hasMessage("The meal has this food more than once, change it in the app");
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
