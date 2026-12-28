package app.lyra.connector.adapter.in.mcp;

import org.jspecify.annotations.Nullable;

import java.math.BigDecimal;
import java.util.List;

final class PlanInput {

    private PlanInput() {
    }

    record Meal(String name, @Nullable String time, @Nullable String notes, List<Item> items) {
    }

    record Item(String foodId, BigDecimal amount, @Nullable List<Alternative> alternatives) {
    }

    record Alternative(String foodId, BigDecimal amount) {
    }
}
