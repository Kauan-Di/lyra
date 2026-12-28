package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;

public interface DeleteProfessionalProfileUseCase {

    void deleteProfile(UserId userId);
}
