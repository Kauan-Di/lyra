package app.lyra.diary.adapter.in.web;

import app.lyra.SignedInControllerTest;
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
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;

@WebMvcTest(ClientDiaryController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(ClientDiaryControllerTest.FakeUseCases.class)
class ClientDiaryControllerTest extends SignedInControllerTest {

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
    }

    @Test
    void answersTheWeekOfTheClientToTheSignedInNutritionist() throws Exception {
        mvc.perform(get("/api/care/clients/" + UUID.randomUUID() + "/diary?from=2026-12-07&to=2026-12-13"))
                .andExpect(content().json("""
                        {"since": "2026-12-07", "plannedItems": 0, "followedItems": 0, "changedItems": 0, "changes": [],
                         "summary": {"from": "2026-12-07", "to": "2026-12-13", "loggedDays": 0}}
                        """));

        assertThat(CALLERS).containsExactly(SIGNED_IN);
    }
}
