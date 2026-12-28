package app.lyra.shared.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

public final class AppCalendar {

    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private AppCalendar() {
    }

    public static LocalDate dateOf(Instant instant) {
        return LocalDate.ofInstant(instant, ZONE);
    }

    public static LocalDate today() {
        return dateOf(Instant.now());
    }
}
