package app.lyra.plan.application.service;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.care.domain.ClientNotFoundException;
import app.lyra.shared.domain.UserId;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

class FakeCareAccess implements CareAccessUseCase {

    private record Link(UUID id, UserId nutritionist) {
    }

    private final Map<UserId, Link> links = new HashMap<>();

    UUID link(UserId nutritionist, UserId client) {
        Link link = new Link(UUID.randomUUID(), nutritionist);
        links.put(client, link);
        return link.id();
    }

    void end(UserId client) {
        links.remove(client);
    }

    @Override
    public Optional<UUID> activeLinkOfClient(UserId clientId) {
        return Optional.ofNullable(links.get(clientId)).map(Link::id);
    }

    @Override
    public UUID requireLink(UserId nutritionistId, UserId clientId) {
        return Optional.ofNullable(links.get(clientId))
                .filter(link -> link.nutritionist().equals(nutritionistId))
                .map(Link::id)
                .orElseThrow(ClientNotFoundException::new);
    }

    @Override
    public java.time.LocalDate followingSince(UserId nutritionistId, UserId clientId) {
        throw new UnsupportedOperationException();
    }
}
