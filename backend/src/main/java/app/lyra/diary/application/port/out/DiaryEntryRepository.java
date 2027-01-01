package app.lyra.diary.application.port.out;

import app.lyra.diary.domain.DiaryEntry;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface DiaryEntryRepository {

    void lockDay(UserId user, LocalDate date);

    void save(UserId owner, DiaryEntry entry);

    void addAll(UserId owner, List<DiaryEntry> entries);

    Optional<LocalDate> findDateOf(UserId user, UUID id);

    Optional<DiaryEntry> findById(UserId user, UUID id);

    List<DiaryEntry> findByDate(UserId user, LocalDate date);

    List<DiaryEntry> findBetween(UserId user, LocalDate from, LocalDate to);

    Map<UserId, List<DiaryEntry>> findBetweenByUser(List<UserId> users, LocalDate from, LocalDate to);

    Map<UserId, LocalDate> findLastAnsweredDates(List<UserId> users, LocalDate to);

    List<DiaryEntry> findAll(UserId user);

    int markMealEaten(UserId user, LocalDate date, String mealName, boolean eaten);

    void deleteById(UserId user, UUID id);
}
