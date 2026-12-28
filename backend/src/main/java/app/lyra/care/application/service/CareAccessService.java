package app.lyra.care.application.service;

import app.lyra.shared.domain.AppCalendar;
import java.time.LocalDate;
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

    private final CareRepository careRepository;

    @Override
    public Optional<UUID> activeLinkOfClient(UserId clientId) {
        return activeLinkAsClient(clientId).map(CareLink::id);
    }

    @Override
    public UUID requireLink(UserId nutritionistId, UserId clientId) {
        return careRepository.holdActiveLink(nutritionistId, clientId).orElseThrow(ClientNotFoundException::new);
    }

    @Override
    public LocalDate followingSince(UserId nutritionistId, UserId clientId) {
        return activeLinkAsClient(clientId)
                .filter(link -> link.nutritionistId().equals(nutritionistId))
                .map(link -> AppCalendar.dateOf(link.acceptedAt()))
                .orElseThrow(ClientNotFoundException::new);
    }

    private Optional<CareLink> activeLinkAsClient(UserId clientId) {
        return careRepository.findLinks(clientId).stream()
                .filter(link -> link.isActive() && link.clientId().equals(clientId))
                .findFirst();
    }
}
