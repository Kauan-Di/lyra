package app.lyra.care.application.service;

import app.lyra.care.application.port.in.ViewInviteUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareInviteNotFoundException;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class ViewInviteService implements ViewInviteUseCase {

    private final CareRepository careRepository;
    private final ProfessionalProfileRepository profiles;
    private final GetCurrentUserUseCase users;

    @Override
    public Nutritionist viewInvite(UserId clientId, String code) {
        CareInvite invite = careRepository.findInvite(CareInvite.hashOf(code))
                .filter(found -> found.isOpen(Instant.now()))
                .filter(found -> !found.nutritionistId().equals(clientId))
                .orElseThrow(CareInviteNotFoundException::new);
        ProfessionalProfile profile = profiles.find(invite.nutritionistId()).orElseThrow(CareInviteNotFoundException::new);
        return new Nutritionist(users.getUser(invite.nutritionistId()).getName(), profile.crn(), profile.crnRegion());
    }
}
