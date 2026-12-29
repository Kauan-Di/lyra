package app.lyra.connector.adapter.in.mcp;

import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class FoodQuantities {

    private final ConnectorSettings settings;
    private final FindFoodsByIdsUseCase findFoods;
    private final FindMeasuresUseCase findMeasures;

    Measured of(UUID foodId, BigDecimal amount) {
        Food food = findFoods.findByIds(settings.owner(), List.of(foodId)).get(foodId);
        List<HouseholdMeasure> measures = measuresOf(foodId);
        return new Measured(new Quantity(amount, food.getReferenceAmount().unit()),
                HouseholdMeasure.defaultFor(measures, amount).orElse(null));
    }

    Measure current(UUID foodId, Measure stored) {
        return stored == null ? null : HouseholdMeasure.named(measuresOf(foodId), stored.name()).orElse(stored);
    }

    private List<HouseholdMeasure> measuresOf(UUID foodId) {
        return findMeasures.findMeasures(settings.owner(), List.of(foodId)).getOrDefault(foodId, List.of());
    }

    record Measured(Quantity quantity, Measure measure) {
    }
}
