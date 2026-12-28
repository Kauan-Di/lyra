package app.lyra.care.application.service;

import java.time.LocalDate;
import java.time.ZoneId;
import app.lyra.care.domain.ClientNotFoundException;
import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class CareAccessService implements CareAccessUseCase {

    private static final ZoneId APP_ZONE = ZoneId.of("America/Sao_Paulo");

    private final CareRepository careRepository;

    @Override
    public Optional<UUID> activeLinkOfClient(UserId clientId) {
        return careRepository.findLinks(clientId).stream()
                .filter(link -> link.isActive() && link.clientId().equals(clientId))
                .map(CareLink::id)
                .findFirst();
    }

    @Override
    public UUID requireLink(UserId nutritionistId, UserId clientId) {
        return careRepository.holdActiveLink(nutritionistId, clientId).orElseThrow(ClientNotFoundException::new);
    }

    @Override
    public LocalDate followingSince(UserId nutritionistId, UserId clientId) {
        return careRepository.findLinks(nutritionistId).stream()
                .filter(link -> link.isActive() && link.nutritionistId().equals(nutritionistId)
                        && link.clientId().equals(clientId))
                .map(link -> LocalDate.ofInstant(link.acceptedAt(), APP_ZONE))
                .findFirst()
                .orElseThrow(ClientNotFoundException::new);
    }
}
