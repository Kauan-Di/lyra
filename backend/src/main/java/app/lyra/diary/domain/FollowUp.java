package app.lyra.diary.domain;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Stream;

public record FollowUp(LocalDate since, LocalDate today, DiarySummary summary) {

    public static FollowUp of(LocalDate since, LocalDate today, DiarySummary whole) {
        List<DiaryDay> followed = whole.days().stream().filter(day -> !day.date().isBefore(since)).toList();
        return new FollowUp(since, today, new DiarySummary(whole.from(), whole.to(), followed));
    }

    public int plannedItems() {
        return (int) plannedEntries().count();
    }

    public int followedItems() {
        return (int) plannedEntries().filter(entry -> entry.isEaten() && entry.origin() != Origin.SKIPPED).count();
    }

    public int changedItems() {
        return (int) plannedEntries().filter(entry -> entry.isEaten() && wasChanged(entry)).count();
    }

    public List<DiaryEntry> changes() {
        return summary.days().stream()
                .flatMap(day -> day.entries().stream())
                .filter(entry -> entry.origin() != Origin.PLANNED)
                .toList();
    }

    private static boolean wasChanged(DiaryEntry entry) {
        return entry.origin() == Origin.SWAPPED || entry.origin() == Origin.ADJUSTED;
    }

    private static boolean wasUsed(DiaryDay day) {
        return day.entries().stream().anyMatch(entry -> entry.isEaten() || entry.origin() == Origin.SKIPPED);
    }

    private Stream<DiaryEntry> plannedEntries() {
        return summary.days().stream()
                .filter(day -> day.date().isBefore(today) && wasUsed(day))
                .flatMap(day -> day.entries().stream())
                .filter(entry -> entry.getPlanned().isPresent());
    }
}
