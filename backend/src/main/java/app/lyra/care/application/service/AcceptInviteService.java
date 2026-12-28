package app.lyra.care.application.service;

import app.lyra.care.application.port.in.AcceptInviteUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareInviteNotFoundException;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
class AcceptInviteService implements AcceptInviteUseCase {

    private final CareRepository careRepository;

    @Override
    @Transactional
    public void acceptInvite(UserId clientId, String code) {
        String hash = CareInvite.hashOf(code);
        Instant now = Instant.now();
        CareInvite invite = careRepository.findInvite(hash).orElseThrow(CareInviteNotFoundException::new);
        CareLink link = CareLink.start(invite.nutritionistId(), clientId, now);
        if (!careRepository.useInvite(hash, now)) {
            throw new CareInviteNotFoundException();
        }
        if (!careRepository.startLink(link)) {
            throw new InvalidInputException("You already have a nutritionist. End that link before accepting another");
        }
    }
}
