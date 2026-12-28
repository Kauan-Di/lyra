package app.lyra.care.application.service;

import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

class InMemoryCareRepository implements CareRepository {

    private final Map<String, CareInvite> invites = new HashMap<>();
    private final List<CareLink> links = new ArrayList<>();

    @Override
    public void saveInvite(CareInvite invite) {
        invites.put(invite.codeHash(), invite);
    }

    @Override
    public Optional<CareInvite> findInvite(String codeHash) {
        return Optional.ofNullable(invites.get(codeHash));
    }

    @Override
    public boolean useInvite(String codeHash, Instant now) {
        CareInvite invite = invites.get(codeHash);
        if (invite == null || !invite.isOpen(now)) {
            return false;
        }
        invites.put(codeHash, new CareInvite(codeHash, invite.nutritionistId(), invite.expiresAt(), now));
        return true;
    }

    @Override
    public void deleteInvites(UserId nutritionistId) {
        invites.values().removeIf(invite -> invite.nutritionistId().equals(nutritionistId));
    }

    @Override
    public boolean startLink(CareLink link) {
        if (links.stream().anyMatch(other -> other.isActive() && other.clientId().equals(link.clientId()))) {
            return false;
        }
        links.add(link);
        return true;
    }

    @Override
    public List<CareLink> findLinks(UserId user) {
        return links.stream()
                .filter(link -> link.nutritionistId().equals(user) || link.clientId().equals(user))
                .toList();
    }

    @Override
    public Optional<UUID> holdActiveLink(UserId nutritionistId, UserId clientId) {
        return links.stream()
                .filter(link -> link.isActive() && link.nutritionistId().equals(nutritionistId) && link.clientId().equals(clientId))
                .map(CareLink::id)
                .findFirst();
    }

    @Override
    public boolean endLink(UUID linkId, UserId user, Instant now) {
        return findLinks(user).stream()
                .filter(link -> link.id().equals(linkId) && link.isActive())
                .findFirst()
                .map(link -> end(link, now))
                .orElse(false);
    }

    @Override
    public void endLinksOfNutritionist(UserId nutritionistId, Instant now) {
        findLinks(nutritionistId).stream()
                .filter(link -> link.isActive() && link.nutritionistId().equals(nutritionistId))
                .forEach(link -> end(link, now));
    }

    private boolean end(CareLink link, Instant now) {
        links.set(links.indexOf(link), new CareLink(link.id(), link.nutritionistId(), link.clientId(), link.acceptedAt(), now));
        return true;
    }
}
