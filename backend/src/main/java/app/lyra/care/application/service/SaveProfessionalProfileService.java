package app.lyra.care.application.service;

import app.lyra.care.application.port.in.SaveProfessionalProfileUseCase;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class SaveProfessionalProfileService implements SaveProfessionalProfileUseCase {

    private final ProfessionalProfileRepository repository;

    @Override
    public ProfessionalProfile saveProfile(UserId userId, String crn, int crnRegion) {
        ProfessionalProfile profile = new ProfessionalProfile(crn, crnRegion);
        repository.save(userId, profile);
        return profile;
    }
}
