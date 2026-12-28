package app.lyra.diary.application.service;

import app.lyra.shared.domain.AppCalendar;
import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.diary.application.port.in.FollowClientDiaryUseCase;
import app.lyra.diary.application.port.in.GetDiarySummaryUseCase;
import app.lyra.diary.domain.FollowUp;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
class FollowClientDiaryService implements FollowClientDiaryUseCase {

    private final CareAccessUseCase careAccess;
    private final GetDiarySummaryUseCase getSummary;

    @Override
    public FollowUp follow(UserId nutritionistId, UserId clientId, LocalDate from, LocalDate to) {
        LocalDate since = careAccess.followingSince(nutritionistId, clientId);
        return FollowUp.of(since, AppCalendar.today(), getSummary.getSummary(clientId, from, to));
    }
}
