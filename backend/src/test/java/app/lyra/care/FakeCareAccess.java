package app.lyra.care;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.care.domain.ClientNotFoundException;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public class FakeCareAccess implements CareAccessUseCase {

    private record Link(UUID id, UserId nutritionist, LocalDate since) {
    }

    private final Map<UserId, Link> links = new HashMap<>();

    public UUID link(UserId nutritionist, UserId client) {
        return link(nutritionist, client, LocalDate.of(2026, 12, 1));
    }

    public UUID link(UserId nutritionist, UserId client, LocalDate since) {
        Link link = new Link(UUID.randomUUID(), nutritionist, since);
        links.put(client, link);
        return link.id();
    }

    public void end(UserId client) {
        links.remove(client);
    }

    @Override
    public Optional<UUID> activeLinkOfClient(UserId clientId) {
        return Optional.ofNullable(links.get(clientId)).map(Link::id);
    }

    @Override
    public UUID requireLink(UserId nutritionistId, UserId clientId) {
        return linkOf(nutritionistId, clientId).id();
    }

    @Override
    public LocalDate followingSince(UserId nutritionistId, UserId clientId) {
        return linkOf(nutritionistId, clientId).since();
    }

    private Link linkOf(UserId nutritionist, UserId client) {
        return Optional.ofNullable(links.get(client))
                .filter(link -> link.nutritionist().equals(nutritionist))
                .orElseThrow(ClientNotFoundException::new);
    }
}
