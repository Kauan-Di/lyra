package app.lyra.plan.adapter.in.web;

import app.lyra.plan.application.port.in.ClientPlansUseCase;
import app.lyra.shared.domain.UserId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/care/clients/{clientId}/plans")
@RequiredArgsConstructor
class ClientPlanController {

    private final ClientPlansUseCase clientPlans;
    private final PlanResponseFactory responses;

    @GetMapping
    List<PlanSummaryResponse> list(UserId userId, @PathVariable UUID clientId) {
        UserId client = new UserId(clientId);
        return responses.summaries(client, clientPlans.list(userId, client));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PlanResponse create(UserId userId, @PathVariable UUID clientId, @RequestBody PlanRequest request) {
        UserId client = new UserId(clientId);
        return responses.of(client, clientPlans.create(userId, client, request.name(), request.toTargets(), request.toMeals(),
                request.toPeriod()));
    }

    @GetMapping("/{planId}")
    PlanResponse get(UserId userId, @PathVariable UUID clientId, @PathVariable UUID planId) {
        UserId client = new UserId(clientId);
        return responses.of(client, clientPlans.get(userId, client, planId));
    }

    @PutMapping("/{planId}")
    PlanResponse replace(UserId userId, @PathVariable UUID clientId, @PathVariable UUID planId,
                         @RequestBody PlanRequest request) {
        UserId client = new UserId(clientId);
        return responses.of(client, clientPlans.replace(userId, client, planId, request.name(), request.toTargets(),
                request.toMeals(), request.toPeriod(), request.sendsOptions()));
    }

    @PostMapping("/{planId}/activation")
    PlanResponse activate(UserId userId, @PathVariable UUID clientId, @PathVariable UUID planId) {
        UserId client = new UserId(clientId);
        return responses.of(client, clientPlans.activate(userId, client, planId));
    }

    @DeleteMapping("/{planId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(UserId userId, @PathVariable UUID clientId, @PathVariable UUID planId) {
        clientPlans.delete(userId, new UserId(clientId), planId);
    }
}
