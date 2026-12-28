package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;

public interface ViewInviteUseCase {

    Nutritionist viewInvite(UserId clientId, String code);

    record Nutritionist(String name, String crn, int crnRegion) {
    }
}
