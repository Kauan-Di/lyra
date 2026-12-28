package app.lyra.care.domain;

import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.UUID;

public record CareLink(UUID id, UserId nutritionistId, UserId clientId, Instant acceptedAt, Instant endedAt) {

    public CareLink {
        if (nutritionistId.equals(clientId)) {
            throw new InvalidInputException("You cannot be your own nutritionist");
        }
    }

    public static CareLink start(UserId nutritionistId, UserId clientId, Instant now) {
        return new CareLink(UUID.randomUUID(), nutritionistId, clientId, now, null);
    }

    public boolean isActive() {
        return endedAt == null;
    }

    public boolean isFollowedBy(UserId userId) {
        return isActive() && nutritionistId.equals(userId);
    }
}
