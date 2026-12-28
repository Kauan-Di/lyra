package app.lyra.weight.application.service;

import app.lyra.care.FakeCareAccess;
import app.lyra.shared.domain.UserId;
import app.lyra.weight.domain.WeightEntry;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class ListClientWeightsServiceTest {

    private static final LocalDate SINCE = LocalDate.of(2026, 12, 7);

    private final UserId client = UserId.random();
    private final InMemoryWeightRepository repository = new InMemoryWeightRepository();

    @Test
    void listsOnlyTheWeightsOfTheClientFromTheDayOfTheLink() {
        repository.save(client, new WeightEntry(SINCE.minusDays(1), new BigDecimal("90")));
        repository.save(client, new WeightEntry(SINCE, new BigDecimal("89")));
        repository.save(UserId.random(), new WeightEntry(SINCE, new BigDecimal("50")));
        UserId nutritionist = UserId.random();
        FakeCareAccess care = new FakeCareAccess();
        care.link(nutritionist, client, SINCE);

        assertThat(new ListClientWeightsService(care, repository).listWeights(nutritionist, client))
                .extracting(WeightEntry::date)
                .containsExactly(SINCE);
    }
}
