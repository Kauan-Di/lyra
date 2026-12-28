package app.lyra.care.application.service;

import app.lyra.care.application.port.in.CreateInviteUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.CareInvite;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class CreateInviteService implements CreateInviteUseCase {

    private final CareRepository careRepository;
    private final ProfessionalProfileRepository profiles;

    @Override
    public NewInvite createInvite(UserId nutritionistId) {
        if (profiles.find(nutritionistId).isEmpty()) {
            throw new InvalidInputException("Turn on the professional mode to invite clients");
        }
        String code = CareInvite.newCode();
        CareInvite invite = CareInvite.create(code, nutritionistId, Instant.now());
        careRepository.saveInvite(invite);
        return new NewInvite(code, invite.expiresAt());
    }
}
