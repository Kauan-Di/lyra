package app.lyra.diary.adapter.in.web;

import app.lyra.diary.application.port.in.FollowAllClientsUseCase;
import app.lyra.diary.application.port.in.FollowClientDiaryUseCase;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/care/clients")
@RequiredArgsConstructor
class ClientDiaryController {

    private final FollowClientDiaryUseCase followClientDiary;
    private final FollowAllClientsUseCase followAllClients;

    @GetMapping("/diary")
    List<ClientFollowUpResponse> followAll(UserId userId) {
        return followAllClients.followAll(userId).stream().map(ClientFollowUpResponse::from).toList();
    }

    @GetMapping("/{clientId}/diary")
    FollowUpResponse follow(UserId userId, @PathVariable UUID clientId,
                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return FollowUpResponse.from(followClientDiary.follow(userId, new UserId(clientId), from, to));
    }
}
