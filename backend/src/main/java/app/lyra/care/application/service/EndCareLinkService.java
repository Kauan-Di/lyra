package app.lyra.care.application.service;

import app.lyra.care.application.port.in.EndCareLinkUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.domain.CareLinkNotFoundException;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class EndCareLinkService implements EndCareLinkUseCase {

    private final CareRepository careRepository;

    @Override
    public void endLink(UserId userId, UUID linkId) {
        if (!careRepository.endLink(linkId, userId, Instant.now())) {
            throw new CareLinkNotFoundException(linkId);
        }
    }
}
