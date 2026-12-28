package app.lyra.care.application.port.in;

import app.lyra.shared.domain.UserId;

public interface AcceptInviteUseCase {

    void acceptInvite(UserId clientId, String code);
}
