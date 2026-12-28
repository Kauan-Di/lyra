package app.lyra.care.domain;

import app.lyra.shared.domain.NotFoundException;

public class CareInviteNotFoundException extends NotFoundException {

    public CareInviteNotFoundException() {
        super("This invite does not exist, has expired or was already used");
    }
}
