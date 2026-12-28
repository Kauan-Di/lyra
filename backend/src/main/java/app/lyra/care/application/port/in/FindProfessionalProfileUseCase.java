package app.lyra.care.application.port.in;

import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import java.util.Optional;

public interface FindProfessionalProfileUseCase {

    Optional<ProfessionalProfile> findProfile(UserId userId);
}
