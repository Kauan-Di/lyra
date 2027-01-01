package app.lyra.diary.domain;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class FollowUpTest {

    private static final LocalDate FIRST = LocalDate.of(2026, 12, 7);
    private static final LocalDate LATER = FIRST.plusDays(30);
    private static final Food RICE = Food.custom("Arroz", grams("100"),
            new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));

    private static final Food POTATO = Food.custom("Batata", grams("100"),
            new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }

    private static DiaryEntry planned(LocalDate date, int slot, boolean eaten) {
        return DiaryEntry.fromPlan(RICE, date, "Almoço", grams("100"), slot, eaten);
    }

    private static DiarySummary week(DiaryDay... days) {
        return new DiarySummary(FIRST, FIRST.plusDays(6), List.of(days));
    }

    @Test
    void leavesOutWhatCameBeforeTheLink() {
        DiaryDay before = new DiaryDay(FIRST, List.of(planned(FIRST, 0, true)));
        DiaryDay after = new DiaryDay(FIRST.plusDays(1), List.of(planned(FIRST.plusDays(1), 0, true)));

        FollowUp followUp = FollowUp.of(FIRST.plusDays(1), LATER, week(before, after));

        assertThat(followUp.summary().days()).containsExactly(after);
        assertThat(followUp.summary().from()).isEqualTo(FIRST);
        assertThat(FollowUp.of(FIRST.plusDays(30), LATER, week(before, after)).summary().days()).isEmpty();
    }

    @Test
    void countsThePlannedItemsEatenOnTheDaysThatWereMarked() {
        DiaryEntry eaten = planned(FIRST, 0, true);
        DiaryEntry missed = planned(FIRST, 1, false);
        DiaryEntry skipped = planned(FIRST, 2, true).withQuantity(grams("0"), null);
        DiaryEntry extra = DiaryEntry.log(RICE, FIRST, "Lanche", grams("30"));
        DiaryDay marked = new DiaryDay(FIRST, List.of(eaten, missed, skipped, extra));
        DiaryDay untouched = new DiaryDay(FIRST.plusDays(1), List.of(planned(FIRST.plusDays(1), 0, false)));

        FollowUp followUp = FollowUp.of(FIRST, LATER, week(marked, untouched));

        assertThat(followUp.plannedItems()).isEqualTo(3);
        assertThat(followUp.followedItems()).isEqualTo(1);
        assertThat(followUp.changes()).containsExactly(skipped, extra);
    }

    @Test
    void countsTheFollowedItemsThatWereSwappedOrHadAnotherAmount() {
        LocalDate today = FIRST.plusDays(1);
        DiaryEntry asPlanned = planned(FIRST, 0, true);
        DiaryEntry adjusted = planned(FIRST, 1, true).withQuantity(grams("150"), null);
        DiaryEntry notEaten = planned(FIRST, 2, false).withQuantity(grams("150"), null);
        DiaryEntry skipped = planned(FIRST, 3, true).withQuantity(grams("0"), null);
        DiaryEntry extra = DiaryEntry.log(RICE, FIRST, "Lanche", grams("30"));
        DiaryEntry swapped = planned(FIRST, 4, true).withFood(POTATO, grams("80"), null);
        DiaryEntry adjustedToday = planned(today, 0, true).withQuantity(grams("150"), null);

        FollowUp followUp = FollowUp.of(FIRST, today, week(
                new DiaryDay(FIRST, List.of(asPlanned, adjusted, notEaten, skipped, extra, swapped)),
                new DiaryDay(today, List.of(adjustedToday))));

        assertThat(followUp.followedItems()).isEqualTo(3);
        assertThat(followUp.changedItems()).isEqualTo(2);
    }

    @Test
    void aDayOnWhichEverythingWasSkippedCounts() {
        DiaryDay eaten = new DiaryDay(FIRST, List.of(planned(FIRST, 0, true)));
        DiaryDay skipped = new DiaryDay(FIRST.plusDays(1), List.of(planned(FIRST.plusDays(1), 0, true).withQuantity(grams("0"), null)));

        FollowUp followUp = FollowUp.of(FIRST, LATER, week(eaten, skipped));

        assertThat(followUp.followedItems()).isEqualTo(1);
        assertThat(followUp.plannedItems()).isEqualTo(2);
    }

    @Test
    void theDayInProgressDoesNotCountYet() {
        DiaryDay yesterday = new DiaryDay(FIRST, List.of(planned(FIRST, 0, true)));
        DiaryDay today = new DiaryDay(FIRST.plusDays(1),
                List.of(planned(FIRST.plusDays(1), 0, true), planned(FIRST.plusDays(1), 1, false)));

        FollowUp followUp = FollowUp.of(FIRST, FIRST.plusDays(1), week(yesterday, today));

        assertThat(followUp.plannedItems()).isEqualTo(1);
        assertThat(followUp.summary().days()).containsExactly(yesterday, today);
    }

    @Test
    void tellsTheOptionEatenInEachMealOfEachDay() {
        LocalDate second = FIRST.plusDays(1);
        DiaryDay withBeans = new DiaryDay(FIRST, List.of(ofOption(FIRST, "Com feijão", true), ofOption(FIRST, "Com feijão", true),
                planned(FIRST, 5, true)));
        DiaryDay withoutBeans = new DiaryDay(second, List.of(ofOption(second, "Sem feijão", false),
                ofOption(second, "Sem feijão", true).withFood(POTATO, grams("80"), null).withMealName("Jantar")));

        assertThat(FollowUp.of(FIRST, LATER, week(withBeans, withoutBeans)).chosenOptions()).containsExactly(
                new ChosenOption(FIRST, "Almoço", "Com feijão"), new ChosenOption(second, "Almoço", "Sem feijão"));
    }

    @Test
    void anOptionWithNothingEatenWasNotChosen() {
        DiaryDay day = new DiaryDay(FIRST, List.of(ofOption(FIRST, "Com feijão", false),
                ofOption(FIRST, "Com feijão", true).withQuantity(grams("0"), null)));

        assertThat(FollowUp.of(FIRST, LATER, week(day)).chosenOptions()).isEmpty();
    }

    private static DiaryEntry ofOption(LocalDate date, String option, boolean eaten) {
        return DiaryEntry.fromPlan(RICE, date, "Almoço", option, grams("100"), null, 0, eaten);
    }
}
