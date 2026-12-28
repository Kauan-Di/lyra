package app.lyra.care.application.port.in;

import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;

public interface SaveProfessionalProfileUseCase {

    ProfessionalProfile saveProfile(UserId userId, String crn, int crnRegion);
}
