package app.lyra.diary.domain;

import java.time.LocalDate;

public record ChosenOption(LocalDate date, String mealName, String optionName) {
}
