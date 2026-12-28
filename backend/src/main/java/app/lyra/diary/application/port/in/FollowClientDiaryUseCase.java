package app.lyra.diary.application.port.in;

import app.lyra.diary.domain.FollowUp;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;

public interface FollowClientDiaryUseCase {

    FollowUp follow(UserId nutritionistId, UserId clientId, LocalDate from, LocalDate to);
}
