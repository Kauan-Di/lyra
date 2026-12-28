package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;
import java.time.Instant;

public interface CreateInviteUseCase {

    NewInvite createInvite(UserId nutritionistId);

    record NewInvite(String code, Instant expiresAt) {
    }
}
