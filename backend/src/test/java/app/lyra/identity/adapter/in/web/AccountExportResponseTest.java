package app.lyra.identity.adapter.in.web;

import static app.lyra.plan.domain.TestMeals.plannedMeal;
import static org.assertj.core.api.Assertions.assertThat;

import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.MealOption;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AccountExportResponseTest {

    @Test
    void exportsTheNotesOfAMeal() {
        PlannedItem item = new PlannedItem(UUID.randomUUID(), new Quantity(BigDecimal.TEN, MeasurementUnit.GRAM));
        PlannedMeal meal = plannedMeal("Almoço", null, List.of(item), "Comer devagar");

        assertThat(AccountExportResponse.ExportMealJson.from(meal).notes()).isEqualTo("Comer devagar");
    }

    @Test
    void exportsEveryOptionOfAMeal() {
        PlannedItem rice = new PlannedItem(UUID.randomUUID(), new Quantity(BigDecimal.TEN, MeasurementUnit.GRAM));
        PlannedItem beans = new PlannedItem(UUID.randomUUID(), new Quantity(BigDecimal.ONE, MeasurementUnit.GRAM));
        PlannedMeal meal = new PlannedMeal("Almoço", null, List.of(rice), null, "Sem feijão",
                List.of(new MealOption("Com feijão", List.of(beans))));

        AccountExportResponse.ExportMealJson exported = AccountExportResponse.ExportMealJson.from(meal);

        assertThat(exported.optionName()).isEqualTo("Sem feijão");
        assertThat(exported.otherOptions().getFirst().name()).isEqualTo("Com feijão");
        assertThat(exported.otherOptions().getFirst().items().getFirst().foodId()).isEqualTo(beans.foodId());
    }
}
