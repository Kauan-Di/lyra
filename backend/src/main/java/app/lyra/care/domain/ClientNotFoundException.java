package app.lyra.care.domain;

import app.lyra.shared.domain.NotFoundException;

public class ClientNotFoundException extends NotFoundException {

    public ClientNotFoundException() {
        super("Client not found");
    }
}
