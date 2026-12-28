package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;
import java.util.UUID;

public interface EndCareLinkUseCase {

    void endLink(UserId userId, UUID linkId);
}
