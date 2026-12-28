package app.lyra.weight.adapter.in.web;

import app.lyra.SignedInControllerTest;
import app.lyra.weight.application.port.in.ListClientWeightsUseCase;
import app.lyra.weight.domain.WeightEntry;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;

@WebMvcTest(ClientWeightController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(ClientWeightControllerTest.FakeUseCases.class)
class ClientWeightControllerTest extends SignedInControllerTest {

    @Autowired
    private MockMvc mvc;

    @TestConfiguration
    static class FakeUseCases {

        @Bean
        ListClientWeightsUseCase listClientWeights() {
            return (nutritionist, client) -> {
                CALLERS.add(nutritionist);
                return List.of(new WeightEntry(LocalDate.of(2026, 12, 7), new BigDecimal("82.40")));
            };
        }
    }

    @Test
    void answersTheWeightsOfTheClientToTheSignedInNutritionist() throws Exception {
        mvc.perform(get("/api/care/clients/" + UUID.randomUUID() + "/weights"))
                .andExpect(content().json("[{\"date\": \"2026-12-07\", \"kilograms\": 82.4}]"));

        assertThat(CALLERS).containsExactly(SIGNED_IN);
    }
}
