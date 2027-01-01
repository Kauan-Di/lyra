package app.lyra.plan.application.port.out;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.MealOption;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import static app.lyra.plan.domain.TestMeals.plannedMeal;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public interface PlanRepositoryContract {

    PlanRepository repository();

    UUID savedFoodId();

    UserId owner();

    UserId otherOwner();

    @Test
    default void savesAPlanAndFindsItByIdWithAllItsContent() {
        DietPlan plan = plan("Cutting");

        repository().save(owner(), plan);

        DietPlan found = repository().findById(owner(), plan.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(plan.getId());
        assertThat(found.getName()).isEqualTo("Cutting");
        assertThat(found.isActive()).isFalse();
        assertThat(found.getTargets().kcal()).isEqualByComparingTo("2000");
        assertThat(found.getTargets().protein()).isEqualByComparingTo("140.5");
        assertThat(found.getTargets().carbohydrate()).isEqualByComparingTo("200");
        assertThat(found.getTargets().fat()).isEqualByComparingTo("60");
        assertThat(found.getMeals()).extracting(PlannedMeal::name).containsExactly("Almoço", "Jantar");
        assertThat(found.getMeals().get(0).time()).isEqualTo(LocalTime.of(12, 30));
        assertThat(found.getMeals().get(1).time()).isNull();
        List<PlannedItem> lunch = found.getMeals().get(0).items();
        assertThat(lunch).extracting(PlannedItem::foodId)
                .containsExactlyElementsOf(plan.getMeals().get(0).items().stream().map(PlannedItem::foodId).toList());
        assertThat(lunch.get(0).quantity().amount()).isEqualByComparingTo("150");
        assertThat(lunch.get(0).quantity().unit()).isEqualTo(MeasurementUnit.GRAM);
        assertThat(lunch.get(1).quantity().amount()).isEqualByComparingTo("1.5");
        assertThat(lunch.get(1).quantity().unit()).isEqualTo(MeasurementUnit.PORTION);
        assertThat(found.getMeals().get(1).items()).hasSize(1);
    }

    @Test
    default void savesThePeriodOfAPlanAndClearsIt() {
        PlanPeriod week = new PlanPeriod(LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13));
        DietPlan plan = plan("Semana 3").withPeriod(week);

        repository().save(owner(), plan);
        assertThat(repository().findById(owner(), plan.getId()).orElseThrow().getPeriod()).isEqualTo(week);

        repository().save(owner(), plan.withPeriod(new PlanPeriod(LocalDate.of(2026, 12, 7), null)));
        assertThat(repository().findById(owner(), plan.getId()).orElseThrow().getPeriod().endsOn()).isNull();

        repository().save(owner(), plan.withPeriod(null));
        assertThat(repository().findById(owner(), plan.getId()).orElseThrow().getPeriod()).isNull();
    }

    @Test
    default void findsNothingForAnUnknownId() {
        assertThat(repository().findById(owner(), UUID.randomUUID())).isEmpty();
    }

    @Test
    default void listsThePlansInTheOrderTheyWereCreated() {
        DietPlan first = plan("Primeiro");
        DietPlan second = plan("Segundo");
        DietPlan third = plan("Terceiro");
        repository().save(owner(), first);
        repository().save(owner(), second);
        repository().save(owner(), third);

        assertThat(repository().findAll(owner())).containsExactly(first, second, third);
    }

    @Test
    default void listsNothingWhenThereAreNoPlans() {
        assertThat(repository().findAll(owner())).isEmpty();
    }

    @Test
    default void findsTheActivePlanOnlyWhileOnePlanIsActive() {
        DietPlan plan = plan("Cutting");
        repository().save(owner(), plan);
        assertThat(repository().findActive(owner())).isEmpty();

        repository().save(owner(), plan.activated());
        assertThat(repository().findActive(owner())).contains(plan);
        assertThat(repository().findActive(owner()).orElseThrow().isActive()).isTrue();

        repository().save(owner(), plan.deactivated());
        assertThat(repository().findActive(owner())).isEmpty();
    }

    @Test
    default void savesTheMeasureOfAnItemAndOfAnAlternative() {
        Measure slice = new Measure("fatia", "fatias", new BigDecimal("25"));
        Measure unit = new Measure("unidade", "unidades", new BigDecimal("75"));
        PlannedAlternative banana = new PlannedAlternative(savedFoodId(), new Quantity(new BigDecimal("150"), MeasurementUnit.GRAM), unit);
        PlannedAlternative apple = new PlannedAlternative(savedFoodId(), new Quantity(new BigDecimal("150"), MeasurementUnit.GRAM));
        PlannedItem bread = new PlannedItem(savedFoodId(), new Quantity(new BigDecimal("75"), MeasurementUnit.GRAM), slice,
                List.of(banana, apple));
        DietPlan plan = DietPlan.create("Cutting", targets("2000"), List.of(plannedMeal("Café", null, List.of(bread), null)));
        repository().save(owner(), plan);

        PlannedItem found = repository().findById(owner(), plan.getId()).orElseThrow().getMeals().get(0).items().get(0);
        assertThat(found.measure().name()).isEqualTo("fatia");
        assertThat(found.measure().pluralName()).isEqualTo("fatias");
        assertThat(found.measure().amount()).isEqualByComparingTo("25");
        assertThat(found.alternatives().get(0).measure().name()).isEqualTo("unidade");
        assertThat(found.alternatives().get(0).measure().amount()).isEqualByComparingTo("75");
        assertThat(found.alternatives().get(1).measure()).isNull();
    }

    @Test
    default void savesTheAlternativesOfAnItemInOrderAndReplacesThem() {
        UUID riceId = savedFoodId();
        PlannedAlternative potato = new PlannedAlternative(savedFoodId(), new Quantity(new BigDecimal("400"), MeasurementUnit.GRAM));
        PlannedAlternative pasta = new PlannedAlternative(savedFoodId(), new Quantity(new BigDecimal("1.5"), MeasurementUnit.PORTION));
        Quantity rice = new Quantity(new BigDecimal("320"), MeasurementUnit.GRAM);
        PlannedMeal lunch = plannedMeal("Almoço", null, List.of(new PlannedItem(riceId, rice, List.of(potato, pasta))), null);
        DietPlan plan = DietPlan.create("Cutting", targets("2000"), List.of(lunch));
        repository().save(owner(), plan);

        List<PlannedAlternative> found = repository().findById(owner(), plan.getId()).orElseThrow()
                .getMeals().get(0).items().get(0).alternatives();
        assertThat(found).extracting(PlannedAlternative::foodId).containsExactly(potato.foodId(), pasta.foodId());
        assertThat(found.get(0).quantity().amount()).isEqualByComparingTo("400");
        assertThat(found.get(1).quantity().amount()).isEqualByComparingTo("1.5");
        assertThat(found.get(1).quantity().unit()).isEqualTo(MeasurementUnit.PORTION);

        PlannedMeal withoutPasta = plannedMeal("Almoço", null, List.of(new PlannedItem(riceId, rice, List.of(potato))), null);
        repository().save(owner(), plan.withContent("Cutting", targets("2000"), List.of(withoutPasta)));

        assertThat(repository().findById(owner(), plan.getId()).orElseThrow().getMeals().get(0).items().get(0).alternatives())
                .extracting(PlannedAlternative::foodId).containsExactly(potato.foodId());
    }

    @Test
    default void savingAgainWithTheSameIdReplacesTheContentAndKeepsThePlace() {
        DietPlan first = plan("Primeiro");
        DietPlan second = plan("Segundo");
        repository().save(owner(), first);
        repository().save(owner(), second);
        PlannedMeal onlyMeal = plannedMeal("Café da manhã", null, List.of(item("50")), null);

        repository().save(owner(), first.withContent("Novo nome", targets("1800"), List.of(onlyMeal)));

        assertThat(repository().findAll(owner())).containsExactly(first, second);
        DietPlan found = repository().findById(owner(), first.getId()).orElseThrow();
        assertThat(found.getName()).isEqualTo("Novo nome");
        assertThat(found.getTargets().kcal()).isEqualByComparingTo("1800");
        assertThat(found.getMeals()).extracting(PlannedMeal::name).containsExactly("Café da manhã");
        assertThat(found.getMeals().get(0).items()).hasSize(1);
        assertThat(found.getMeals().get(0).items().get(0).quantity().amount()).isEqualByComparingTo("50");
    }

    @Test
    default void anotherUsersPlanIsNeitherFoundNorListed() {
        DietPlan plan = plan("Cutting");
        repository().save(owner(), plan);

        assertThat(repository().findById(otherOwner(), plan.getId())).isEmpty();
        assertThat(repository().findAll(otherOwner())).isEmpty();
    }


    @Test
    default void refusesToSaveOverAPlanOfAnotherUser() {
        DietPlan plan = plan("Cutting");
        repository().save(owner(), plan);

        assertThatThrownBy(() -> repository().save(otherOwner(), plan.withContent("Roubado", plan.getTargets(), plan.getMeals())))
                .isInstanceOf(IllegalStateException.class);
        assertThat(repository().findById(owner(), plan.getId()).orElseThrow().getName()).isEqualTo("Cutting");
    }
    @Test
    default void eachUserHasTheirOwnActivePlan() {
        DietPlan mine = plan("Minha");
        DietPlan theirs = plan("Dele");
        repository().save(owner(), mine.activated());
        repository().save(otherOwner(), theirs.activated());

        assertThat(repository().findActive(owner()).orElseThrow().getName()).isEqualTo("Minha");
        assertThat(repository().findActive(otherOwner()).orElseThrow().getName()).isEqualTo("Dele");
    }

    @Test
    default void deletesAPlanAndSaysItDid() {
        DietPlan first = plan("Primeiro");
        DietPlan second = plan("Segundo");
        repository().save(owner(), first);
        repository().save(owner(), second);

        assertThat(repository().delete(owner(), first.getId())).isTrue();

        assertThat(repository().findById(owner(), first.getId())).isEmpty();
        assertThat(repository().findAll(owner())).containsExactly(second);
    }

    @Test
    default void deletingTheActivePlanLeavesNoPlanActive() {
        DietPlan active = plan("Cutting").activated();
        repository().save(owner(), active);

        repository().delete(owner(), active.getId());

        assertThat(repository().findActive(owner())).isEmpty();
    }

    @Test
    default void saysNothingWasDeletedForAnUnknownId() {
        assertThat(repository().delete(owner(), UUID.randomUUID())).isFalse();
    }

    @Test
    default void doesNotDeleteThePlanOfAnotherOwner() {
        DietPlan plan = plan("Cutting");
        repository().save(owner(), plan);

        assertThat(repository().delete(otherOwner(), plan.getId())).isFalse();

        assertThat(repository().findById(owner(), plan.getId())).isPresent();
    }

    default DietPlan plan(String name) {
        PlannedMeal lunch = plannedMeal("Almoço", LocalTime.of(12, 30), List.of(
                item("150"),
                new PlannedItem(savedFoodId(), new Quantity(new BigDecimal("1.5"), MeasurementUnit.PORTION))), null);
        PlannedMeal dinner = plannedMeal("Jantar", null, List.of(item("100")), "Comer devagar");
        return DietPlan.create(name, targets("2000"), List.of(lunch, dinner));
    }

    default PlannedItem item(String grams) {
        return new PlannedItem(savedFoodId(), new Quantity(new BigDecimal(grams), MeasurementUnit.GRAM));
    }

    private static DailyTargets targets(String kcal) {
        return new DailyTargets(new BigDecimal(kcal), new BigDecimal("140.5"), new BigDecimal("200"), new BigDecimal("60"));
    }

    @Test
    default void savesTheOptionsOfAMealInOrderAndRemovesThem() {
        PlannedItem byDefault = item("100");
        PlannedItem potato = item("200");
        PlannedItem pasta = item("80");
        PlannedItem salad = item("50");
        PlannedMeal lunch = new PlannedMeal("Almoço", null, List.of(byDefault), null, "Com feijão",
                List.of(new MealOption("Com batata", List.of(potato, salad)), new MealOption("Com macarrão", List.of(pasta))));
        DietPlan plan = DietPlan.create("Cutting", targets("2000"), List.of(lunch));
        repository().save(owner(), plan);

        PlannedMeal found = repository().findById(owner(), plan.getId()).orElseThrow().getMeals().getFirst();
        assertThat(found.optionName()).isEqualTo("Com feijão");
        assertThat(found.items()).extracting(PlannedItem::foodId).containsExactly(byDefault.foodId());
        assertThat(found.otherOptions()).extracting(MealOption::name).containsExactly("Com batata", "Com macarrão");
        assertThat(found.otherOptions().get(0).items()).extracting(PlannedItem::foodId)
                .containsExactly(potato.foodId(), salad.foodId());
        assertThat(found.otherOptions().get(1).items()).extracting(PlannedItem::foodId).containsExactly(pasta.foodId());

        PlannedMeal swapped = new PlannedMeal("Almoço", null, List.of(pasta), null, "Com macarrão",
                List.of(new MealOption("Com feijão", List.of(byDefault))));
        repository().save(owner(), plan.withContent("Cutting", targets("2000"), List.of(swapped)));
        PlannedMeal afterSwap = repository().findById(owner(), plan.getId()).orElseThrow().getMeals().getFirst();
        assertThat(afterSwap.optionName()).isEqualTo("Com macarrão");
        assertThat(afterSwap.items()).extracting(PlannedItem::foodId).containsExactly(pasta.foodId());
        assertThat(afterSwap.otherOptions()).extracting(MealOption::name).containsExactly("Com feijão");

        PlannedMeal single = plannedMeal("Almoço", null, List.of(byDefault), null);
        repository().save(owner(), plan.withContent("Cutting", targets("2000"), List.of(single)));
        PlannedMeal withoutOptions = repository().findById(owner(), plan.getId()).orElseThrow().getMeals().getFirst();
        assertThat(withoutOptions.hasOptions()).isFalse();
        assertThat(withoutOptions.itemsOfAllOptions()).hasSize(1);
    }
}
