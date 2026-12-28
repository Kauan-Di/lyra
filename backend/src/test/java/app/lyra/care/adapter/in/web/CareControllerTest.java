package app.lyra.care.adapter.in.web;

import app.lyra.shared.domain.UserId;
import app.lyra.SignedInControllerTest;
import app.lyra.care.application.port.in.AcceptInviteUseCase;
import app.lyra.care.application.port.in.CreateInviteUseCase;
import app.lyra.care.application.port.in.EndCareLinkUseCase;
import app.lyra.care.application.port.in.FindNutritionistUseCase;
import app.lyra.care.application.port.in.ListClientsUseCase;
import app.lyra.care.application.port.in.ViewInviteUseCase;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CareController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(CareControllerTest.FakeUseCases.class)
class CareControllerTest extends SignedInControllerTest {

    private static final Instant WHEN = Instant.parse("2026-12-28T12:00:00Z");
    private static final UUID LINK = UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Autowired
    private MockMvc mvc;

    @TestConfiguration
    static class FakeUseCases {

        @Bean
        CreateInviteUseCase createInvite() {
            return userId -> {
                CALLERS.add(userId);
                return new CreateInviteUseCase.NewInvite("abc", WHEN);
            };
        }

        @Bean
        ViewInviteUseCase viewInvite() {
            return (userId, code) -> {
                CALLERS.add(userId);
                return new ViewInviteUseCase.Nutritionist("Paula", "123", 3);
            };
        }

        @Bean
        AcceptInviteUseCase acceptInvite() {
            return (userId, code) -> CALLERS.add(userId);
        }

        @Bean
        ListClientsUseCase listClients() {
            return userId -> {
                CALLERS.add(userId);
                return List.of(new ListClientsUseCase.Client(LINK, UserId.random(), "Marina", WHEN));
            };
        }

        @Bean
        FindNutritionistUseCase findNutritionist() {
            return userId -> {
                CALLERS.add(userId);
                return Optional.empty();
            };
        }

        @Bean
        EndCareLinkUseCase endLink() {
            return (userId, linkId) -> CALLERS.add(userId);
        }
    }

    @Test
    void everyRouteActsOnBehalfOfTheSignedInUser() throws Exception {
        mvc.perform(post("/api/care/invites"))
                .andExpect(status().isCreated())
                .andExpect(content().json("{\"code\": \"abc\", \"expiresAt\": \"2026-12-28T12:00:00Z\"}"));
        mvc.perform(post("/api/care/invites/lookup").contentType(MediaType.APPLICATION_JSON).content("{\"code\": \"abc\"}"))
                .andExpect(content().json("{\"name\": \"Paula\", \"crn\": \"123\", \"crnRegion\": 3}"));
        mvc.perform(post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content("{\"code\": \"abc\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/care/clients")).andExpect(content().json("[{\"name\": \"Marina\"}]"));
        mvc.perform(get("/api/care/nutritionist")).andExpect(content().json("{\"nutritionist\": null}"));
        mvc.perform(delete("/api/care/links/" + LINK)).andExpect(status().isNoContent());

        assertThat(CALLERS).hasSize(6).containsOnly(SIGNED_IN);
    }
}
