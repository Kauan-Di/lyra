package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.FollowUp;

import java.time.LocalDate;
import java.util.List;

record FollowUpResponse(LocalDate since, DiarySummaryResponse summary, int plannedItems, int followedItems,
                        int changedItems, List<EntryResponse> changes) {

    static FollowUpResponse from(FollowUp followUp) {
        return new FollowUpResponse(followUp.since(), DiarySummaryResponse.from(followUp.summary()), followUp.plannedItems(),
                followUp.followedItems(), followUp.changedItems(), followUp.changes().stream().map(EntryResponse::from).toList());
    }
}
