package app.lyra.care.domain;

import app.lyra.shared.domain.NotFoundException;
import java.util.UUID;

public class CareLinkNotFoundException extends NotFoundException {

    public CareLinkNotFoundException(UUID id) {
        super("Link not found: " + id);
    }
}
