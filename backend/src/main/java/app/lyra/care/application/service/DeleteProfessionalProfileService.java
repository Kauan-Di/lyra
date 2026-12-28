package app.lyra.care.application.service;

import app.lyra.care.application.port.in.DeleteProfessionalProfileUseCase;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class DeleteProfessionalProfileService implements DeleteProfessionalProfileUseCase {

    private final ProfessionalProfileRepository repository;

    @Override
    public void deleteProfile(UserId userId) {
        repository.delete(userId);
    }
}
