package app.lyra.diary.adapter.in.web;

import app.lyra.diary.application.port.in.FollowAllClientsUseCase.ClientFollowUp;

import java.time.LocalDate;
import java.util.UUID;

record ClientFollowUpResponse(UUID clientId, int plannedItems, int followedItems, LocalDate lastLoggedDate) {

    static ClientFollowUpResponse from(ClientFollowUp client) {
        return new ClientFollowUpResponse(client.clientId().value(), client.lastWeek().plannedItems(),
                client.lastWeek().followedItems(), client.lastLoggedDate().orElse(null));
    }
}
