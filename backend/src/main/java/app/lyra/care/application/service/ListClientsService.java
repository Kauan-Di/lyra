package app.lyra.care.application.service;

import app.lyra.care.application.port.in.ListClientsUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import app.lyra.shared.domain.UserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class ListClientsService implements ListClientsUseCase {

    private final CareRepository careRepository;
    private final GetCurrentUserUseCase users;

    @Override
    public List<Client> listClients(UserId nutritionistId) {
        return careRepository.findLinks(nutritionistId).stream()
                .filter(link -> link.isActive() && link.nutritionistId().equals(nutritionistId))
                .map(link -> new Client(link.id(), link.clientId(), users.getUser(link.clientId()).getName(), link.acceptedAt()))
                .toList();
    }
}
