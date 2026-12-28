package app.lyra.diary.application.port.in;

import app.lyra.diary.domain.FollowUp;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FollowAllClientsUseCase {

    List<ClientFollowUp> followAll(UserId nutritionistId);

    record ClientFollowUp(UserId clientId, FollowUp lastWeek, Optional<LocalDate> lastLoggedDate) {
    }
}
