package app.lyra.care.application.service;

import app.lyra.care.application.port.in.DeleteProfessionalProfileUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
class DeleteProfessionalProfileService implements DeleteProfessionalProfileUseCase {

    private final ProfessionalProfileRepository repository;
    private final CareRepository careRepository;

    @Override
    @Transactional
    public void deleteProfile(UserId userId) {
        careRepository.endLinksOfNutritionist(userId, Instant.now());
        careRepository.deleteInvites(userId);
        repository.delete(userId);
    }
}
