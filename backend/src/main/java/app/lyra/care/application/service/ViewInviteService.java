package app.lyra.care.application.service;

import app.lyra.care.application.port.in.ViewInviteUseCase;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class ViewInviteService implements ViewInviteUseCase {

    private final OpenInviteFinder openInvites;
    private final GetCurrentUserUseCase users;

    @Override
    public Nutritionist viewInvite(UserId clientId, String code) {
        OpenInviteFinder.OpenInvite invite = openInvites.find(clientId, code);
        ProfessionalProfile profile = invite.profile();
        return new Nutritionist(users.getUser(invite.nutritionistId()).getName(), profile.crn(), profile.crnRegion());
    }
}
