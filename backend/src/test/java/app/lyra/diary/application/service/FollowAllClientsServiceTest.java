package app.lyra.diary.application.service;

import app.lyra.care.domain.CareLink;
import app.lyra.diary.application.port.in.FollowAllClientsUseCase.ClientFollowUp;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.AppCalendar;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class FollowAllClientsServiceTest {

    private static final Quantity PORTION = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Food RICE = Food.custom("Arroz", PORTION,
            new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));

    private final LocalDate today = AppCalendar.today();
    private final UserId nutritionist = UserId.random();
    private final UserId client = UserId.random();
    private final List<CareLink> links = new ArrayList<>();
    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();
    private final FollowAllClientsService service = new FollowAllClientsService(userId -> links, repository);

    private void link(UserId nutritionistId, UserId clientId, int daysAgo, Instant endedAt) {
        Instant acceptedAt = Instant.now().minus(daysAgo, ChronoUnit.DAYS);
        links.add(new CareLink(UUID.randomUUID(), nutritionistId, clientId, acceptedAt, endedAt));
    }

    private void plan(UserId user, int daysAgo, int slot, boolean eaten) {
        repository.save(user, DiaryEntry.fromPlan(RICE, today.minusDays(daysAgo), "Almoço", PORTION, slot, eaten));
    }

    @Test
    void countsTheSevenFinishedDaysOfEachClient() {
        UserId otherClient = UserId.random();
        link(nutritionist, client, 30, null);
        link(nutritionist, otherClient, 30, null);
        plan(client, 8, 0, true);
        plan(client, 7, 0, true);
        plan(client, 1, 0, true);
        plan(client, 1, 1, false);
        plan(client, 0, 0, true);
        plan(otherClient, 2, 0, true);

        List<ClientFollowUp> clients = service.followAll(nutritionist);

        assertThat(clients).extracting(ClientFollowUp::clientId).containsExactly(client, otherClient);
        assertThat(clients).extracting(found -> found.lastWeek().plannedItems()).containsExactly(3, 1);
        assertThat(clients).extracting(found -> found.lastWeek().followedItems()).containsExactly(2, 1);
        assertThat(clients).extracting(found -> found.lastLoggedDate().orElseThrow()).containsExactly(today, today.minusDays(2));
    }

    @Test
    void tellsTheLastLoggedDateEvenWhenItIsOlderThanTheWeek() {
        link(nutritionist, client, 30, null);
        plan(client, 20, 0, true);

        ClientFollowUp found = service.followAll(nutritionist).getFirst();

        assertThat(found.lastLoggedDate()).contains(today.minusDays(20));
        assertThat(found.lastWeek().plannedItems()).isZero();
    }

    @Test
    void aDayOnWhichEverythingWasSkippedIsARecordWithoutAdherence() {
        link(nutritionist, client, 30, null);
        repository.save(client, DiaryEntry.fromPlan(RICE, today.minusDays(1), "Almoço", PORTION, 0, false)
                .withQuantity(new Quantity(BigDecimal.ZERO, MeasurementUnit.GRAM), null));

        ClientFollowUp found = service.followAll(nutritionist).getFirst();

        assertThat(found.lastLoggedDate()).contains(today.minusDays(1));
        assertThat(found.lastWeek().plannedItems()).isEqualTo(1);
        assertThat(found.lastWeek().followedItems()).isZero();
    }

    @Test
    void showsNothingFromBeforeTheLink() {
        link(nutritionist, client, 2, null);
        plan(client, 3, 0, true);

        ClientFollowUp found = service.followAll(nutritionist).getFirst();

        assertThat(found.lastLoggedDate()).isEmpty();
        assertThat(found.lastWeek().plannedItems()).isZero();
    }

    @Test
    void leavesOutTheEndedLinksAndTheNutritionistOfTheUser() {
        link(nutritionist, client, 30, Instant.now());
        link(UserId.random(), nutritionist, 30, null);
        plan(client, 1, 0, true);
        plan(nutritionist, 1, 0, true);

        assertThat(service.followAll(nutritionist)).isEmpty();
    }
}
