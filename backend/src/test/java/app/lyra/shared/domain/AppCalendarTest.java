package app.lyra.shared.domain;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class AppCalendarTest {

    @Test
    void takesTheDateOfSaoPaulo() {
        assertThat(AppCalendar.dateOf(Instant.parse("2026-12-10T02:00:00Z"))).isEqualTo(LocalDate.of(2026, 12, 9));
        assertThat(AppCalendar.today()).isEqualTo(AppCalendar.dateOf(Instant.now()));
    }
}
