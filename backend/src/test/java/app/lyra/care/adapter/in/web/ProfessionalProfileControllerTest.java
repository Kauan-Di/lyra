package app.lyra.care.adapter.in.web;

import app.lyra.SignedInControllerTest;
import app.lyra.care.application.port.in.DeleteProfessionalProfileUseCase;
import app.lyra.care.application.port.in.FindProfessionalProfileUseCase;
import app.lyra.care.application.port.in.SaveProfessionalProfileUseCase;
import app.lyra.care.domain.ProfessionalProfile;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import java.util.Optional;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProfessionalProfileController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(ProfessionalProfileControllerTest.FakeUseCases.class)
class ProfessionalProfileControllerTest extends SignedInControllerTest {

    @Autowired
    private MockMvc mvc;

    @TestConfiguration
    static class FakeUseCases {

        @Bean
        FindProfessionalProfileUseCase findProfile() {
            return userId -> {
                CALLERS.add(userId);
                return Optional.empty();
            };
        }

        @Bean
        SaveProfessionalProfileUseCase saveProfile() {
            return (userId, crn, crnRegion) -> {
                CALLERS.add(userId);
                return new ProfessionalProfile(crn, crnRegion);
            };
        }

        @Bean
        DeleteProfessionalProfileUseCase deleteProfile() {
            return CALLERS::add;
        }
    }

    @Test
    void everyRouteAsksTheUseCaseOnBehalfOfTheSignedInUser() throws Exception {
        mvc.perform(get("/api/me/professional")).andExpect(content().json("{\"profile\": null}"));
        mvc.perform(put("/api/me/professional").contentType(MediaType.APPLICATION_JSON).content("{\"crn\": \"123\", \"crnRegion\": 3}"))
                .andExpect(content().json("{\"profile\": {\"crn\": \"123\", \"crnRegion\": 3}}"));
        mvc.perform(delete("/api/me/professional")).andExpect(status().isNoContent());

        assertThat(CALLERS).hasSize(3).containsOnly(SIGNED_IN);
    }

    @Test
    void refusesAProfileWithoutARegion() throws Exception {
        mvc.perform(put("/api/me/professional").contentType(MediaType.APPLICATION_JSON).content("{\"crn\": \"123\"}"))
                .andExpect(status().isBadRequest());
    }
}
