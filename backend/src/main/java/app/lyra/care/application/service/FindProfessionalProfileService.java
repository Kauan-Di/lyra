package app.lyra.care.application.service;

import app.lyra.care.application.port.in.FindProfessionalProfileUseCase;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class FindProfessionalProfileService implements FindProfessionalProfileUseCase {

    private final ProfessionalProfileRepository repository;

    @Override
    public Optional<ProfessionalProfile> findProfile(UserId userId) {
        return repository.find(userId);
    }
}
