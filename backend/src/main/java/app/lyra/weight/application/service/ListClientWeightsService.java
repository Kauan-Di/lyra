package app.lyra.weight.application.service;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.shared.domain.UserId;
import app.lyra.weight.application.port.in.ListClientWeightsUseCase;
import app.lyra.weight.application.port.out.WeightRepository;
import app.lyra.weight.domain.WeightEntry;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
class ListClientWeightsService implements ListClientWeightsUseCase {

    private final CareAccessUseCase careAccess;
    private final WeightRepository weightRepository;

    @Override
    public List<WeightEntry> listWeights(UserId nutritionistId, UserId clientId) {
        LocalDate since = careAccess.followingSince(nutritionistId, clientId);
        return weightRepository.findAll(clientId).stream().filter(weight -> !weight.date().isBefore(since)).toList();
    }
}
