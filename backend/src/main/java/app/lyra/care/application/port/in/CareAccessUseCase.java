package app.lyra.care.application.port.in;

import java.time.LocalDate;
import app.lyra.shared.domain.UserId;
import java.util.Optional;
import java.util.UUID;

public interface CareAccessUseCase {

    Optional<UUID> activeLinkOfClient(UserId clientId);

    UUID requireLink(UserId nutritionistId, UserId clientId);

    LocalDate followingSince(UserId nutritionistId, UserId clientId);
}
