package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface FindNutritionistUseCase {

    Optional<MyNutritionist> findNutritionist(UserId clientId);

    record MyNutritionist(UUID linkId, String name, String crn, int crnRegion, Instant since) {
    }
}
