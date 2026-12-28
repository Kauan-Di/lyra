package app.lyra.connector.adapter.in.mcp;

import app.lyra.diary.domain.Macros;

import java.math.BigDecimal;
import java.math.RoundingMode;

final class Rounding {

    private Rounding() {
    }

    static Macros oneDecimal(Macros macros) {
        return new Macros(oneDecimal(macros.kcal()), oneDecimal(macros.protein()),
                oneDecimal(macros.carbohydrate()), oneDecimal(macros.fat()));
    }

    private static BigDecimal oneDecimal(BigDecimal value) {
        return value.setScale(1, RoundingMode.HALF_UP);
    }
}
