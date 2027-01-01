package app.lyra.plan.adapter.in.web;

import app.lyra.care.FakeCareAccess;
import app.lyra.SignedInControllerTest;
import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.plan.application.port.in.ClientPlansUseCase;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ClientPlanController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({ClientPlanControllerTest.FakeUseCases.class, PlanResponseFactory.class})
class ClientPlanControllerTest extends SignedInControllerTest {

    private static final UserId CLIENT = UserId.random();
    private static final List<UserId> CLIENTS = new ArrayList<>();
    private static final List<Boolean> OPTIONS_SENT = new ArrayList<>();

    @Autowired
    private MockMvc mvc;

    @TestConfiguration
    static class FakeUseCases {

        @Bean
        FindFoodsByIdsUseCase findFoods() {
            return (userId, ids) -> Map.of();
        }

        @Bean
        CareAccessUseCase careAccess() {
            return new FakeCareAccess();
        }

        @Bean
        ClientPlansUseCase clientPlans() {
            return new ClientPlansUseCase() {
                private DietPlan seen(UserId nutritionist, UserId client) {
                    CALLERS.add(nutritionist);
                    CLIENTS.add(client);
                    return null;
                }

                @Override
                public List<DietPlan> list(UserId nutritionist, UserId client) {
                    seen(nutritionist, client);
                    return List.of();
                }

                @Override
                public DietPlan get(UserId nutritionist, UserId client, UUID planId) {
                    throw new app.lyra.plan.domain.PlanNotFoundException(planId);
                }

                @Override
                public DietPlan create(UserId nutritionist, UserId client, String name, DailyTargets targets,
                                       List<PlannedMeal> meals, PlanPeriod period) {
                    throw new app.lyra.plan.domain.PlanNotFoundException(UUID.randomUUID());
                }

                @Override
                public DietPlan replace(UserId nutritionist, UserId client, UUID planId, String name, DailyTargets targets,
                                        List<PlannedMeal> meals, PlanPeriod period, boolean optionsSent) {
                    OPTIONS_SENT.add(optionsSent);
                    throw new app.lyra.plan.domain.PlanNotFoundException(planId);
                }

                @Override
                public DietPlan activate(UserId nutritionist, UserId client, UUID planId) {
                    throw new app.lyra.plan.domain.PlanNotFoundException(planId);
                }

                @Override
                public void delete(UserId nutritionist, UserId client, UUID planId) {
                    seen(nutritionist, client);
                }
            };
        }
    }

    @Test
    void everyRouteActsForTheSignedInNutritionistOnTheClientOfTheAddress() throws Exception {
        CLIENTS.clear();
        String plans = "/api/care/clients/" + CLIENT.value() + "/plans";
        String one = plans + "/" + UUID.randomUUID();
        String body = """
                {"name": "P", "targets": {"kcal": 1, "protein": 1, "carbohydrate": 1, "fat": 1},
                 "meals": [{"name": "A", "items": [{"foodId": "%s", "quantity": {"amount": 1, "unit": "GRAM"}}]}]}
                """.formatted(UUID.randomUUID());

        mvc.perform(get(plans)).andExpect(status().isOk());
        mvc.perform(delete(one)).andExpect(status().isNoContent());
        mvc.perform(get(one)).andExpect(status().isNotFound());
        mvc.perform(post(plans).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNotFound());
        mvc.perform(put(one).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNotFound());
        mvc.perform(post(one + "/activation")).andExpect(status().isNotFound());

        assertThat(CALLERS).containsOnly(SIGNED_IN);
        assertThat(CLIENTS).containsOnly(CLIENT);
    }

    @Test
    void replacingTellsIfEveryMealSentItsOptions() throws Exception {
        OPTIONS_SENT.clear();
        String one = "/api/care/clients/" + CLIENT.value() + "/plans/" + UUID.randomUUID();
        String items = "\"items\": [{\"foodId\": \"" + UUID.randomUUID() + "\", \"quantity\": {\"amount\": 1, \"unit\": \"GRAM\"}}]";
        String known = "{\"name\": \"A\", " + items + ", \"otherOptions\": []}";
        String unknown = "{\"name\": \"B\", " + items + "}";

        for (String meals : List.of(known, known + "," + unknown)) {
            mvc.perform(put(one).contentType(MediaType.APPLICATION_JSON).content("""
                    {"name": "P", "targets": {"kcal": 1, "protein": 1, "carbohydrate": 1, "fat": 1}, "meals": [%s]}
                    """.formatted(meals)));
        }

        assertThat(OPTIONS_SENT).containsExactly(true, false);
    }
}
