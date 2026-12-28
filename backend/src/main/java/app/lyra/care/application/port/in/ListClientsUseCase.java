package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ListClientsUseCase {

    List<Client> listClients(UserId nutritionistId);

    record Client(UUID linkId, UserId clientId, String name, Instant since) {
    }
}
