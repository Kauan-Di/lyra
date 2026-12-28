package app.lyra.care.adapter.in.web;

import app.lyra.care.application.port.in.ListClientsUseCase;
import java.time.Instant;
import java.util.UUID;

record ClientResponse(UUID linkId, UUID clientId, String name, Instant since) {

    static ClientResponse from(ListClientsUseCase.Client client) {
        return new ClientResponse(client.linkId(), client.clientId().value(), client.name(), client.since());
    }
}
