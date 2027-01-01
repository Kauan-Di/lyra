package app.lyra.diary.adapter.in.web;

import java.math.BigDecimal;
import app.lyra.food.domain.Quantity;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Food;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.SignedInControllerTest;
import app.lyra.diary.application.port.in.FollowAllClientsUseCase;
import app.lyra.diary.application.port.in.FollowAllClientsUseCase.ClientFollowUp;
import app.lyra.diary.application.port.in.FollowClientDiaryUseCase;
import app.lyra.diary.domain.DiarySummary;
import app.lyra.diary.domain.FollowUp;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;

@WebMvcTest(ClientDiaryController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(ClientDiaryControllerTest.FakeUseCases.class)
class ClientDiaryControllerTest extends SignedInControllerTest {

    private static final LocalDate DATE = LocalDate.of(2026, 12, 7);
    private static final UUID CLIENT = UUID.randomUUID();
    private static final UUID NEW_CLIENT = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;

    @TestConfiguration
    static class FakeUseCases {

        @Bean
        FollowClientDiaryUseCase followClientDiary() {
            return (nutritionist, client, from, to) -> {
                CALLERS.add(nutritionist);
                return new FollowUp(from, to, new DiarySummary(from, to, List.of()));
            };
        }

        @Bean
        FollowAllClientsUseCase followAllClients() {
            return nutritionist -> {
                CALLERS.add(nutritionist);
                FollowUp week = new FollowUp(DATE, DATE, new DiarySummary(DATE, DATE, List.of()));
                return List.of(new ClientFollowUp(new UserId(CLIENT), week, Optional.of(DATE)),
                        new ClientFollowUp(new UserId(NEW_CLIENT), week, Optional.empty()));
            };
        }
    }

    @Test
    void answersTheWeekOfTheClientToTheSignedInNutritionist() throws Exception {
        mvc.perform(get("/api/care/clients/" + UUID.randomUUID() + "/diary?from=2026-12-07&to=2026-12-13"))
                .andExpect(content().json("""
                        {"since": "2026-12-07", "plannedItems": 0, "followedItems": 0, "changedItems": 0, "changes": [], "chosenOptions": [],
                         "summary": {"from": "2026-12-07", "to": "2026-12-13", "loggedDays": 0}}
                        """));

        assertThat(CALLERS).containsExactly(SIGNED_IN);
    }

    @Test
    void answersEveryClientOfTheSignedInNutritionist() throws Exception {
        mvc.perform(get("/api/care/clients/diary"))
                .andExpect(content().json("""
                        [{"clientId": "%s", "plannedItems": 0, "followedItems": 0, "lastLoggedDate": "2026-12-07"},
                         {"clientId": "%s", "plannedItems": 0, "followedItems": 0, "lastLoggedDate": null}]
                        """.formatted(CLIENT, NEW_CLIENT), JsonCompareMode.STRICT));

        assertThat(CALLERS).containsExactly(SIGNED_IN);
    }

    @Test
    void theWeekTellsTheOptionEatenOnEachDay() {
        Quantity portion = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
        Food rice = Food.custom("Arroz", portion, new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));
        DiaryEntry eaten = DiaryEntry.fromPlan(rice, DATE, "Almoço", "Sem feijão", portion, null, 0, true);
        DiarySummary week = new DiarySummary(DATE, DATE, List.of(new DiaryDay(DATE, List.of(eaten))));

        assertThat(FollowUpResponse.from(new FollowUp(DATE, DATE, week)).chosenOptions())
                .containsExactly(new FollowUpResponse.ChosenOptionResponse(DATE, "Almoço", "Sem feijão"));
    }
}
