package app.lyra.weight.adapter.in.web;

import app.lyra.shared.domain.UserId;
import app.lyra.weight.application.port.in.ListClientWeightsUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/care/clients/{clientId}/weights")
@RequiredArgsConstructor
class ClientWeightController {

    private final ListClientWeightsUseCase listClientWeights;

    @GetMapping
    List<WeightResponse> list(UserId userId, @PathVariable UUID clientId) {
        return listClientWeights.listWeights(userId, new UserId(clientId)).stream().map(WeightResponse::from).toList();
    }
}
