package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import static app.lyra.plan.domain.TestMeals.plannedMeal;
import static app.lyra.plan.domain.PlanFixtures.item;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlannedMealTest {

    @Test
    void trimsTheNameAndKeepsTheOptionalTime() {
        PlannedMeal meal = plannedMeal("  Almoço ", LocalTime.of(12, 30), List.of(item("150")), null);

        assertThat(meal.name()).isEqualTo("Almoço");
        assertThat(meal.time()).isEqualTo(LocalTime.of(12, 30));
        assertThat(plannedMeal("Lanche", null, List.of(item("50")), null).time()).isNull();
    }

    @Test
    void rejectsABlankOrTooLongName() {
        List<PlannedItem> items = List.of(item("150"));

        for (String invalid : new String[]{null, "", "   ", "x".repeat(51)}) {
            assertThatThrownBy(() -> plannedMeal(invalid, null, items, null))
                    .isInstanceOf(InvalidInputException.class)
                    .hasMessage("Meal name must have between 1 and 50 characters");
        }
    }

    @Test
    void acceptsANameOfFiftyCharacters() {
        assertThat(plannedMeal("x".repeat(50), null, List.of(item("150")), null).name()).hasSize(50);
    }

    @Test
    void needsAtLeastOneItem() {
        assertThatThrownBy(() -> plannedMeal("Almoço", null, null, null))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("A meal needs at least one item");
        assertThatThrownBy(() -> plannedMeal("Almoço", null, List.of(), null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void keepsACopyOfTheItems() {
        List<PlannedItem> items = new ArrayList<>(List.of(item("150")));
        PlannedMeal meal = plannedMeal("Almoço", null, items, null);

        items.add(item("50"));

        assertThat(meal.items()).hasSize(1);
        assertThatThrownBy(() -> meal.items().add(item("50"))).isInstanceOf(UnsupportedOperationException.class);
    }

    @Test
    void trimsTheNotesAndTreatsBlankAsNone() {
        assertThat(plannedMeal("Lanche", null, List.of(item("50")), "  Beber agua  ").notes()).isEqualTo("Beber agua");
        assertThat(plannedMeal("Lanche", null, List.of(item("50")), "   ").notes()).isNull();
    }

    @Test
    void rejectsNotesThatAreTooLong() {
        String notes = "x".repeat(501);
        List<PlannedItem> items = List.of(item("50"));

        assertThatThrownBy(() -> plannedMeal("Lanche", null, items, notes)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void aMealWithoutOptionsHasNoOptionName() {
        PlannedMeal meal = plannedMeal("Almoço", null, List.of(item("150")), null);

        assertThat(meal.hasOptions()).isFalse();
        assertThat(meal.optionName()).isNull();
        assertThat(meal.optionNames()).isEmpty();
        assertThat(new PlannedMeal("Almoço", null, List.of(item("150")), null, null, null).otherOptions()).isEmpty();
    }

    @Test
    void keepsTheDefaultOptionInItsItemsAndTheOthersApart() {
        PlannedItem withBeans = item("100");
        PlannedItem withoutBeans = item("150");

        PlannedMeal meal = new PlannedMeal("Almoço", null, List.of(withBeans), null, "  Com feijão ",
                List.of(new MealOption(" Sem feijão ", List.of(withoutBeans))));

        assertThat(meal.hasOptions()).isTrue();
        assertThat(meal.optionName()).isEqualTo("Com feijão");
        assertThat(meal.items()).containsExactly(withBeans);
        assertThat(meal.otherOptions()).containsExactly(new MealOption("Sem feijão", List.of(withoutBeans)));
        assertThat(meal.itemsOfAllOptions()).containsExactly(withBeans, withoutBeans);
        assertThat(meal.optionNames()).containsExactly("Com feijão", "Sem feijão");
    }

    @Test
    void changingEachItemReachesEveryOptionAndKeepsTheRest() {
        PlannedMeal meal = new PlannedMeal("Almoço", LocalTime.NOON, List.of(item("100")), "Devagar", "Com feijão",
                List.of(new MealOption("Sem feijão", List.of(item("150")))));
        PlannedItem changed = item("10");

        assertThat(meal.withEachItem(item -> changed)).isEqualTo(new PlannedMeal("Almoço", LocalTime.NOON, List.of(changed),
                "Devagar", "Com feijão", List.of(new MealOption("Sem feijão", List.of(changed)))));
    }

    @Test
    void everyOptionNeedsAValidName() {
        List<PlannedItem> items = List.of(item("150"));
        List<MealOption> others = List.of(new MealOption("Sem feijão", items));

        for (String invalid : new String[]{null, "   ", "x".repeat(51)}) {
            assertThatThrownBy(() -> new PlannedMeal("Almoço", null, items, null, invalid, others))
                    .isInstanceOf(InvalidInputException.class)
                    .hasMessage("Meal option name must have between 1 and 50 characters");
            assertThatThrownBy(() -> new MealOption(invalid, items))
                    .isInstanceOf(InvalidInputException.class)
                    .hasMessage("Meal option name must have between 1 and 50 characters");
        }
    }

    @Test
    void everyOptionNeedsAnItem() {
        List<PlannedItem> noItems = List.of();

        assertThatThrownBy(() -> new MealOption("Sem feijão", noItems)).isInstanceOf(InvalidInputException.class)
                .hasMessage("A meal option needs at least one item");
        assertThatThrownBy(() -> new MealOption("Sem feijão", null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void optionNamesAreDifferentInsideAMeal() {
        List<PlannedItem> items = List.of(item("150"));
        List<MealOption> sameAsTheDefault = List.of(new MealOption("Com feijão", items));
        List<MealOption> repeated = List.of(new MealOption("Sem feijão", items), new MealOption("Sem feijão", items));

        for (List<MealOption> others : List.of(sameAsTheDefault, repeated)) {
            assertThatThrownBy(() -> new PlannedMeal("Almoço", null, items, null, "Com feijão", others))
                    .isInstanceOf(InvalidInputException.class)
                    .hasMessage("Option names must be different inside a meal");
        }
    }

    @Test
    void aMealHasAtMostFiveOptionsCountingTheDefault() {
        List<PlannedItem> items = List.of(item("150"));
        List<MealOption> others = new ArrayList<>();
        for (int number = 2; number <= 5; number++) {
            others.add(new MealOption("Opção " + number, items));
        }
        assertThat(new PlannedMeal("Almoço", null, items, null, "Opção 1", others).otherOptions()).hasSize(4);

        others.add(new MealOption("Opção 6", items));

        assertThatThrownBy(() -> new PlannedMeal("Almoço", null, items, null, "Opção 1", others))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("A meal can have at most 5 options");
    }

    @Test
    void refusesAnOptionNameWithoutOtherOptions() {
        List<PlannedItem> items = List.of(item("150"));
        List<MealOption> none = List.of();

        assertThatThrownBy(() -> new PlannedMeal("Almoço", null, items, null, "Com feijão", none))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("A meal with a single option cannot name it");
    }
}
