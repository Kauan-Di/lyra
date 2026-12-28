package app.lyra.care.adapter.in.web;

import app.lyra.care.application.port.in.AcceptInviteUseCase;
import app.lyra.care.application.port.in.CreateInviteUseCase;
import app.lyra.care.application.port.in.EndCareLinkUseCase;
import app.lyra.care.application.port.in.FindNutritionistUseCase;
import app.lyra.care.application.port.in.ListClientsUseCase;
import app.lyra.care.application.port.in.ViewInviteUseCase;
import app.lyra.shared.domain.UserId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/care")
@RequiredArgsConstructor
class CareController {

    private final CreateInviteUseCase createInvite;
    private final ViewInviteUseCase viewInvite;
    private final AcceptInviteUseCase acceptInvite;
    private final ListClientsUseCase listClients;
    private final FindNutritionistUseCase findNutritionist;
    private final EndCareLinkUseCase endLink;

    @PostMapping("/invites")
    @ResponseStatus(HttpStatus.CREATED)
    InviteResponse createInvite(UserId userId) {
        return InviteResponse.from(createInvite.createInvite(userId));
    }

    @PostMapping("/invites/lookup")
    InviteNutritionistResponse viewInvite(UserId userId, @RequestBody InviteCodeRequest request) {
        return InviteNutritionistResponse.from(viewInvite.viewInvite(userId, request.code()));
    }

    @PostMapping("/invites/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void acceptInvite(UserId userId, @RequestBody InviteCodeRequest request) {
        acceptInvite.acceptInvite(userId, request.code());
    }

    @GetMapping("/clients")
    List<ClientResponse> listClients(UserId userId) {
        return listClients.listClients(userId).stream().map(ClientResponse::from).toList();
    }

    @GetMapping("/nutritionist")
    MyNutritionistResponse findNutritionist(UserId userId) {
        return MyNutritionistResponse.from(findNutritionist.findNutritionist(userId));
    }

    @DeleteMapping("/links/{linkId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void endLink(UserId userId, @PathVariable UUID linkId) {
        endLink.endLink(userId, linkId);
    }
}
