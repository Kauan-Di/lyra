package app.lyra;

import java.time.LocalDate;
import java.time.ZoneId;
import app.lyra.TestUsers;
import app.lyra.shared.domain.UserId;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class DataOwnershipApiTest {

    private static final String DAY = "/api/diary/2026-11-19";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    private UserId ana;
    private UserId bruno;
    private String anaFood;
    private String anaPlan;
    private String anaEntry;

    @BeforeEach
    void anaHasAFoodAPlanAndAnEntry() throws Exception {
        ana = TestUsers.insert(jdbc);
        bruno = TestUsers.insert(jdbc);
        anaFood = createFood(ana, "Quimera da Ana");
        anaPlan = createPlan(ana, "Plano da Ana", tacoFood(ana));
        perform(ana, post("/api/plans/" + anaPlan + "/activation")).andExpect(status().isOk());
        anaEntry = logEntry(ana, anaFood);
        perform(ana, put("/api/weights/2026-11-19").contentType(MediaType.APPLICATION_JSON).content("{\"kilograms\": 82.4}"))
                .andExpect(status().isOk());
    }

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void aCustomFoodOfAnotherUserIsNotSearchableButTacoFoodsAre() throws Exception {
        perform(ana, get("/api/foods").param("query", "quimera da ana"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
        perform(bruno, get("/api/foods").param("query", "quimera da ana"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        perform(bruno, get("/api/foods").param("query", "arroz tipo 1 cozido"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].source").value("TACO"));
    }

    @Test
    void aQuickAddedFoodIsOnlyFoundByItsOwner() throws Exception {
        perform(ana, post(DAY + "/quick-entries").contentType(MediaType.APPLICATION_JSON).content("""
                        {"mealName": "Almoço", "name": "Big Mac da Ana",
                         "macros": {"kcal": 550, "protein": 25, "carbohydrate": 45, "fat": 30}}
                        """))
                .andExpect(status().isCreated());

        perform(ana, get("/api/foods").param("query", "big mac da ana"))
                .andExpect(jsonPath("$", hasSize(1)));
        perform(bruno, get("/api/foods").param("query", "big mac da ana"))
                .andExpect(jsonPath("$", hasSize(0)));
        perform(bruno, get(DAY)).andExpect(jsonPath("$.meals", hasSize(0)));
    }

    @Test
    void aCustomFoodOfAnotherUserCannotBeUsedInAPlanOrAnEntry() throws Exception {
        perform(bruno, post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(planJson("Do Bruno", anaFood)))
                .andExpect(status().isNotFound());
        perform(bruno, post(DAY + "/entries").contentType(MediaType.APPLICATION_JSON).content(entryJson(anaFood)))
                .andExpect(status().isNotFound());
    }

    @Test
    void anotherUsersPlanIsNeitherListedNorReadableNorChangeable() throws Exception {
        perform(bruno, get("/api/plans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        perform(bruno, get("/api/plans/" + anaPlan)).andExpect(status().isNotFound());
        perform(bruno, put("/api/plans/" + anaPlan).contentType(MediaType.APPLICATION_JSON)
                        .content(planJson("Roubado", "00000000-0000-0000-0000-000000000000")))
                .andExpect(status().isNotFound());
        perform(bruno, post("/api/plans/" + anaPlan + "/activation")).andExpect(status().isNotFound());
        perform(bruno, delete("/api/plans/" + anaPlan)).andExpect(status().isNotFound());

        perform(ana, get("/api/plans/" + anaPlan))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Plano da Ana"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void eachUserHasTheirOwnActivePlan() throws Exception {
        String brunoPlan = createPlan(bruno, "Plano do Bruno", tacoFood(bruno));
        perform(bruno, post("/api/plans/" + brunoPlan + "/activation")).andExpect(status().isOk());

        perform(ana, get("/api/plans/" + anaPlan)).andExpect(jsonPath("$.active").value(true));
        perform(bruno, get("/api/plans/" + brunoPlan)).andExpect(jsonPath("$.active").value(true));
        perform(ana, get("/api/plans")).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void theDiaryOfAnotherUserIsEmptyAndItsEntriesCannotBeChangedOrDeleted() throws Exception {
        perform(ana, get(DAY))
                .andExpect(jsonPath("$.meals[0].entries", hasSize(1)))
                .andExpect(jsonPath("$.targets").isNotEmpty());
        perform(bruno, get(DAY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.meals", hasSize(0)))
                .andExpect(jsonPath("$.targets").doesNotExist());
        perform(bruno, patch("/api/diary/entries/" + anaEntry).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mealName\": \"Roubado\"}"))
                .andExpect(status().isNotFound());
        perform(bruno, delete("/api/diary/entries/" + anaEntry)).andExpect(status().isNotFound());

        perform(ana, get(DAY)).andExpect(jsonPath("$.meals[0].entries", hasSize(1)));
    }

    @Test
    void theWeightsOfAnotherUserAreNeitherListedNorDeletedNorOverwritten() throws Exception {
        perform(bruno, get("/api/weights"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        perform(bruno, delete("/api/weights/2026-11-19")).andExpect(status().isNotFound());
        perform(bruno, put("/api/weights/2026-11-19").contentType(MediaType.APPLICATION_JSON).content("{\"kilograms\": 60}"))
                .andExpect(status().isOk());

        perform(ana, get("/api/weights"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].kilograms").value(82.4));
    }

    @Test
    void theProfessionalProfileOfAnotherUserIsNeitherReadNorRemoved() throws Exception {
        perform(ana, put("/api/me/professional").contentType(MediaType.APPLICATION_JSON)
                .content("{\"crn\": \"123\", \"crnRegion\": 3}"))
                .andExpect(status().isOk());

        perform(bruno, get("/api/me/professional")).andExpect(jsonPath("$.profile").isEmpty());
        perform(bruno, delete("/api/me/professional")).andExpect(status().isNoContent());

        perform(ana, get("/api/me/professional")).andExpect(jsonPath("$.profile.crn").value("123"));
        perform(ana, get("/api/me/export")).andExpect(jsonPath("$.professional.crnRegion").value(3));
    }

    @Test
    void anInviteLinksOnlyTheTwoAccountsAndAStrangerSeesAndChangesNothing() throws Exception {
        UserId carla = TestUsers.insert(jdbc);
        String code = inviteOf(ana);

        perform(bruno, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(code))
                .andExpect(status().isNoContent());

        perform(ana, get("/api/care/clients")).andExpect(jsonPath("$", hasSize(1)));
        perform(bruno, get("/api/care/nutritionist")).andExpect(jsonPath("$.nutritionist.crn").value("123"));
        String link = JsonPath.read(perform(ana, get("/api/care/clients")).andReturn().getResponse().getContentAsString(), "$[0].linkId");
        perform(carla, post("/api/care/invites/lookup").contentType(MediaType.APPLICATION_JSON).content(code))
                .andExpect(status().isNotFound());
        perform(carla, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(code))
                .andExpect(status().isNotFound());
        perform(carla, get("/api/care/clients")).andExpect(jsonPath("$", hasSize(0)));
        perform(carla, get("/api/care/nutritionist")).andExpect(jsonPath("$.nutritionist").isEmpty());
        perform(carla, delete("/api/care/links/" + link)).andExpect(status().isNotFound());
        perform(carla, get("/api/me/export")).andExpect(jsonPath("$.careLinks", hasSize(0)));
        perform(bruno, get("/api/me/export")).andExpect(jsonPath("$.careLinks[0].role").value("CLIENT"));

        perform(bruno, delete("/api/care/links/" + link)).andExpect(status().isNoContent());
        perform(ana, get("/api/care/clients")).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void aSecondNutritionistIsRefusedAndTheInviteStaysOpen() throws Exception {
        UserId carla = TestUsers.insert(jdbc);
        perform(bruno, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(inviteOf(ana)))
                .andExpect(status().isNoContent());
        String second = inviteOf(carla);

        perform(bruno, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(second))
                .andExpect(status().isBadRequest());

        perform(ana, post("/api/care/invites/lookup").contentType(MediaType.APPLICATION_JSON).content(second))
                .andExpect(status().isOk());
    }

    @Test
    void aNutritionistWritesThePlanOfAClientWhoCanOnlyReadItWhileTheLinkLasts() throws Exception {
        UserId carla = TestUsers.insert(jdbc);
        perform(bruno, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(inviteOf(ana)))
                .andExpect(status().isNoContent());
        String plans = "/api/care/clients/" + bruno.value() + "/plans";
        String own = createPlan(bruno, "Plano do Bruno", tacoFood(bruno));
        String body = planJson("Da nutricionista", tacoFood(ana));

        perform(ana, get(plans)).andExpect(jsonPath("$", hasSize(0)));
        perform(ana, get(plans + "/" + own)).andExpect(status().isNotFound());
        perform(carla, get(plans)).andExpect(status().isNotFound());
        perform(carla, post(plans).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNotFound());
        String written = JsonPath.read(perform(ana, post(plans).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");

        perform(bruno, get("/api/plans/" + written))
                .andExpect(jsonPath("$.managed").value(true))
                .andExpect(jsonPath("$.active").value(true));
        perform(bruno, put("/api/plans/" + written).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        perform(bruno, delete("/api/plans/" + written)).andExpect(status().isBadRequest());
        perform(carla, delete(plans + "/" + written)).andExpect(status().isNotFound());
        perform(ana, put(plans + "/" + written).contentType(MediaType.APPLICATION_JSON)
                .content(planJson("Mudado", tacoFood(ana)))).andExpect(status().isOk());
        perform(bruno, get("/api/plans/" + written)).andExpect(jsonPath("$.name").value("Mudado"));
        perform(ana, post(plans).contentType(MediaType.APPLICATION_JSON).content(planJson("Privado", anaFood)))
                .andExpect(status().isNotFound());

        perform(ana, delete("/api/me/professional")).andExpect(status().isNoContent());

        perform(ana, get(plans)).andExpect(status().isNotFound());
        perform(bruno, get("/api/plans/" + written)).andExpect(jsonPath("$.managed").value(false));
        perform(bruno, delete("/api/plans/" + written)).andExpect(status().isNoContent());
    }

    @Test
    void aNutritionistReadsTheDiaryAndTheWeightOfAClientOnlyFromTheDayOfTheLink() throws Exception {
        UserId carla = TestUsers.insert(jdbc);
        LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        String food = tacoFood(bruno);
        for (LocalDate date : new LocalDate[] {today.minusDays(3), today}) {
            perform(bruno, post("/api/diary/" + date + "/entries").contentType(MediaType.APPLICATION_JSON).content(entryJson(food)))
                    .andExpect(status().isCreated());
            perform(bruno, put("/api/weights/" + date).contentType(MediaType.APPLICATION_JSON).content("{\"kilograms\": 70}"))
                    .andExpect(status().isOk());
        }
        perform(bruno, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(inviteOf(ana)))
                .andExpect(status().isNoContent());
        String diary = "/api/care/clients/" + bruno.value() + "/diary?from=" + today.minusDays(6) + "&to=" + today;
        String weights = "/api/care/clients/" + bruno.value() + "/weights";

        perform(ana, get(diary))
                .andExpect(jsonPath("$.summary.loggedDays").value(1))
                .andExpect(jsonPath("$.changes", hasSize(1)));
        perform(ana, get(weights)).andExpect(jsonPath("$", hasSize(1)));
        perform(carla, get(diary)).andExpect(status().isNotFound());
        perform(carla, get(weights)).andExpect(status().isNotFound());

        perform(ana, delete("/api/me/professional")).andExpect(status().isNoContent());

        perform(ana, get(diary)).andExpect(status().isNotFound());
        perform(ana, get(weights)).andExpect(status().isNotFound());
    }

    @Test
    void theListOfANutritionistShowsOnlyTheirClientsFromTheDayOfTheLinkAndWhileItLasts() throws Exception {
        UserId carla = TestUsers.insert(jdbc);
        UserId diego = TestUsers.insert(jdbc);
        LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        String food = tacoFood(bruno);
        logEntry(bruno, today.minusDays(3), food);
        logEntry(diego, today, food);
        perform(bruno, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(inviteOf(ana)))
                .andExpect(status().isNoContent());
        perform(diego, post("/api/care/invites/accept").contentType(MediaType.APPLICATION_JSON).content(inviteOf(carla)))
                .andExpect(status().isNoContent());
        String list = "/api/care/clients/diary";

        perform(ana, get(list))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].clientId").value(bruno.value().toString()))
                .andExpect(jsonPath("$[0].lastLoggedDate").value(nullValue()));
        perform(carla, get(list))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].clientId").value(diego.value().toString()))
                .andExpect(jsonPath("$[0].lastLoggedDate").value(today.toString()));
        perform(bruno, get(list)).andExpect(jsonPath("$", hasSize(0)));

        logEntry(bruno, today, food);
        perform(ana, get(list)).andExpect(jsonPath("$[0].lastLoggedDate").value(today.toString()));

        String link = JsonPath.read(perform(ana, get("/api/care/clients")).andReturn().getResponse().getContentAsString(), "$[0].linkId");
        perform(bruno, delete("/api/care/links/" + link)).andExpect(status().isNoContent());

        perform(ana, get(list)).andExpect(jsonPath("$", hasSize(0)));
        perform(carla, get(list)).andExpect(jsonPath("$", hasSize(1)));
    }

    private void logEntry(UserId user, LocalDate date, String food) throws Exception {
        perform(user, post("/api/diary/" + date + "/entries").contentType(MediaType.APPLICATION_JSON).content(entryJson(food)))
                .andExpect(status().isCreated());
    }

    private String inviteOf(UserId nutritionist) throws Exception {
        perform(nutritionist, put("/api/me/professional").contentType(MediaType.APPLICATION_JSON)
                .content("{\"crn\": \"123\", \"crnRegion\": 3}"))
                .andExpect(status().isOk());
        String body = perform(nutritionist, post("/api/care/invites")).andReturn().getResponse().getContentAsString();
        return "{\"code\": \"" + JsonPath.<String>read(body, "$.code") + "\"}";
    }

    @Test
    void fillingTheDayUsesOnlyThePlanOfWhoAsks() throws Exception {
        perform(bruno, post(DAY + "/plan")).andExpect(status().isNotFound());

        String brunoPlan = createPlan(bruno, "Plano do Bruno", tacoFood(bruno));
        perform(bruno, post("/api/plans/" + brunoPlan + "/activation")).andExpect(status().isOk());
        perform(bruno, post(DAY + "/plan")).andExpect(status().isOk());

        perform(ana, get(DAY)).andExpect(jsonPath("$.meals[0].entries", hasSize(1)));
        perform(bruno, get(DAY)).andExpect(jsonPath("$.meals[0].entries[0].planned").isNotEmpty());
    }

    @Test
    void deletingAUserRemovesEverythingTheyOwnAndNothingOfTheOthers() throws Exception {
        createFood(bruno, "Quimera do Bruno");
        String brunoPlan = createPlan(bruno, "Plano do Bruno", tacoFood(bruno));
        perform(bruno, post("/api/plans/" + brunoPlan + "/activation")).andExpect(status().isOk());

        perform(ana, delete("/api/me")).andExpect(status().isNoContent());

        for (String table : new String[] {"app_user", "food", "diet_plan", "diary_entry", "weight_entry"}) {
            assertThat(rowsOf(table, "app_user".equals(table) ? "id" : "user_id", ana)).as(table + " of the deleted user").isZero();
        }
        assertThat(rowsOf("food", "user_id", bruno)).isEqualTo(1);
        assertThat(rowsOf("diet_plan", "user_id", bruno)).isEqualTo(1);
        perform(bruno, get("/api/me/export"))
                .andExpect(jsonPath("$.customFoods", hasSize(1)))
                .andExpect(jsonPath("$.plans", hasSize(1)));
    }

    @Test
    void aSessionOfADeletedAccountIsRefusedOnEveryRoute() throws Exception {
        perform(ana, delete("/api/me")).andExpect(status().isNoContent());

        perform(ana, get("/api/me")).andExpect(status().isUnauthorized());
        perform(ana, get("/api/plans")).andExpect(status().isUnauthorized());
        perform(ana, post("/api/foods").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name": "Fantasma", "referenceAmount": {"amount": 100, "unit": "GRAM"},
                         "nutrients": {"kcal": 1, "protein": 1, "carbohydrate": 1, "fat": 1}}
                        """))
                .andExpect(status().isUnauthorized());
        assertThat(rowsOf("food", "user_id", ana)).isZero();
    }

    @Test
    void theExportHasOnlyTheDataOfWhoAsks() throws Exception {
        perform(ana, get("/api/me/export"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"lyra-export.json\""))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.account.id").value(ana.toString()))
                .andExpect(jsonPath("$.customFoods", hasSize(1)))
                .andExpect(jsonPath("$.customFoods[0].name").value("Quimera da Ana"))
                .andExpect(jsonPath("$.plans", hasSize(1)))
                .andExpect(jsonPath("$.plans[0].name").value("Plano da Ana"))
                .andExpect(jsonPath("$.plans[0].active").value(true))
                .andExpect(jsonPath("$.diaryEntries", hasSize(1)))
                .andExpect(jsonPath("$.diaryEntries[0].foodId").value(anaFood))
                .andExpect(jsonPath("$.weights", hasSize(1)))
                .andExpect(jsonPath("$.weights[0].date").value("2026-11-19"))
                .andExpect(jsonPath("$.weights[0].kilograms").value(82.4));
        perform(bruno, get("/api/me/export"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.account.id").value(bruno.toString()))
                .andExpect(jsonPath("$.customFoods", hasSize(0)))
                .andExpect(jsonPath("$.plans", hasSize(0)))
                .andExpect(jsonPath("$.diaryEntries", hasSize(0)))
                .andExpect(jsonPath("$.weights", hasSize(0)));
    }

    @Test
    void theExportOfAFilledDayKeepsWhatWasPlanned() throws Exception {
        perform(bruno, post("/api/plans/" + createPlan(bruno, "Plano do Bruno", tacoFood(bruno)) + "/activation"))
                .andExpect(status().isOk());
        perform(bruno, post(DAY + "/plan")).andExpect(status().isOk());

        perform(bruno, get("/api/me/export"))
                .andExpect(jsonPath("$.plans[0].meals[0].items", hasSize(1)))
                .andExpect(jsonPath("$.diaryEntries", hasSize(1)))
                .andExpect(jsonPath("$.diaryEntries[0].planned.slot").value(0))
                .andExpect(jsonPath("$.diaryEntries[0].planned.macros.kcal").isNotEmpty());
    }

    @Test
    void theExportKeepsTheAlternativesOfEachPlanItem() throws Exception {
        String rice = tacoFood(bruno);
        String potato = createFood(bruno, "Batata do Bruno");
        perform(bruno, post("/api/plans").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name": "Plano do Bruno", "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                         "meals": [{"name": "Almoço", "time": "12:30",
                                    "items": [{"foodId": "%s", "quantity": {"amount": 320, "unit": "GRAM"},
                                               "alternatives": [{"foodId": "%s", "quantity": {"amount": 400, "unit": "GRAM"}}]}]}]}
                        """.formatted(rice, potato)))
                .andExpect(status().isCreated());

        perform(bruno, get("/api/me/export"))
                .andExpect(jsonPath("$.plans[0].meals[0].items[0].alternatives", hasSize(1)))
                .andExpect(jsonPath("$.plans[0].meals[0].items[0].alternatives[0].foodId").value(potato))
                .andExpect(jsonPath("$.plans[0].meals[0].items[0].alternatives[0].quantityAmount").value(400))
                .andExpect(jsonPath("$.plans[0].meals[0].items[0].alternatives[0].quantityUnit").value("GRAM"));
        perform(ana, get("/api/me/export"))
                .andExpect(jsonPath("$.plans[0].meals[0].items[0].alternatives", hasSize(0)));
    }

    @Test
    void eachUserSeesOnlyWhoTheyAre() throws Exception {
        perform(ana, get("/api/me")).andExpect(jsonPath("$.id").value(ana.toString()));
        perform(bruno, get("/api/me")).andExpect(jsonPath("$.id").value(bruno.toString()));
    }

    private int rowsOf(String table, String column, UserId user) {
        return jdbc.sql("select count(*) from " + table + " where " + column + " = :id")
                .param("id", user.value())
                .query(Integer.class)
                .single();
    }

    private ResultActions perform(UserId user, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.with(TestSessions.of(user)));
    }

    private String createFood(UserId user, String name) throws Exception {
        String body = perform(user, post("/api/foods").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name": "%s", "referenceAmount": {"amount": 100, "unit": "GRAM"},
                         "nutrients": {"kcal": 100, "protein": 10, "carbohydrate": 20, "fat": 5}}
                        """.formatted(name)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String tacoFood(UserId user) throws Exception {
        String body = perform(user, get("/api/foods").param("query", "arroz tipo 1 cozido"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[0].id");
    }

    private String createPlan(UserId user, String name, String foodId) throws Exception {
        String body = perform(user, post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(planJson(name, foodId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String logEntry(UserId user, String foodId) throws Exception {
        String body = perform(user, post(DAY + "/entries").contentType(MediaType.APPLICATION_JSON).content(entryJson(foodId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private static String planJson(String name, String foodId) {
        return """
                {"name": "%s", "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                 "meals": [{"name": "Almoço", "time": "12:30",
                            "items": [{"foodId": "%s", "quantity": {"amount": 100, "unit": "GRAM"}}]}]}
                """.formatted(name, foodId);
    }

    private static String entryJson(String foodId) {
        return """
                {"foodId": "%s", "mealName": "Almoço", "quantity": {"amount": 100, "unit": "GRAM"}}
                """.formatted(foodId);
    }
}
