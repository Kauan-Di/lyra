package app.lyra.care.application.port.out;

import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CareRepository {

    void saveInvite(CareInvite invite);

    Optional<CareInvite> findInvite(String codeHash);

    boolean useInvite(String codeHash, Instant now);

    void deleteInvites(UserId nutritionistId);

    boolean startLink(CareLink link);

    List<CareLink> findLinks(UserId user);

    Optional<UUID> holdActiveLink(UserId nutritionistId, UserId clientId);

    boolean endLink(UUID linkId, UserId user, Instant now);

    void endLinksOfNutritionist(UserId nutritionistId, Instant now);
}
