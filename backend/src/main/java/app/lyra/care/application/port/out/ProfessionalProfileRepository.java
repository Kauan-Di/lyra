package app.lyra.care.application.port.out;

import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import java.util.Optional;

public interface ProfessionalProfileRepository {

    void save(UserId owner, ProfessionalProfile profile);

    Optional<ProfessionalProfile> find(UserId owner);

    void delete(UserId owner);
}
