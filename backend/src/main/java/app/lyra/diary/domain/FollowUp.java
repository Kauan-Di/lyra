package app.lyra.diary.domain;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Stream;

public record FollowUp(LocalDate since, DiarySummary summary) {

    public static FollowUp of(LocalDate since, DiarySummary whole) {
        List<DiaryDay> followed = whole.days().stream().filter(day -> !day.date().isBefore(since)).toList();
        return new FollowUp(since, new DiarySummary(whole.from(), whole.to(), followed));
    }

    public int plannedItems() {
        return (int) plannedEntries().count();
    }

    public int followedItems() {
        return (int) plannedEntries().filter(entry -> entry.isEaten() && entry.origin() != Origin.SKIPPED).count();
    }

    public List<DiaryEntry> changes() {
        return summary.days().stream()
                .flatMap(day -> day.entries().stream())
                .filter(entry -> entry.origin() != Origin.PLANNED)
                .toList();
    }

    private Stream<DiaryEntry> plannedEntries() {
        return summary.days().stream()
                .filter(day -> day.status() != DayStatus.NOT_MARKED)
                .flatMap(day -> day.entries().stream())
                .filter(entry -> entry.getPlanned().isPresent());
    }
}
