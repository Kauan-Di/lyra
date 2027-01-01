package app.lyra;

import app.lyra.shared.domain.UserId;
import com.jayway.jsonpath.JsonPath;
import io.modelcontextprotocol.client.McpClient;
import io.modelcontextprotocol.client.McpSyncClient;
import io.modelcontextprotocol.client.transport.HttpClientStreamableHttpTransport;
import io.modelcontextprotocol.spec.McpSchema;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.net.http.HttpRequest;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "lyra.connector.token-sha256=645f8b862f1504ce452bb2b51260469891e5227061816ec1089ab0953f79b7e4",
        "lyra.connector.owner-id=" + ConnectorApiTest.OWNER})
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, ConnectorApiTest.OwnerAccount.class})
class ConnectorApiTest {

    static final String OWNER = "0b3f6c1e-5d0a-4a4e-9c55-2f4f5a1b7c90";

    private static final String TOKEN = "test-connector-token";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    @LocalServerPort
    private int port;

    private final UserId owner = UserId.of(OWNER);
    private UserId other;

    @BeforeEach
    void twoUsersWithAWeightEach() throws Exception {
        insertOwner(jdbc);
        other = TestUsers.insert(jdbc);
        recordWeight(owner, "82.4");
        recordWeight(other, "55.5");
    }

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void aCallWithoutTheTokenIsRefused() throws Exception {
        String list = rpc("tools/list", "{}");

        mvc.perform(post("/mcp").contentType(MediaType.APPLICATION_JSON).content(list))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/mcp").header("Authorization", "Bearer wrong")
                        .contentType(MediaType.APPLICATION_JSON).content(list))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/mcp").with(TestSessions.of(owner))
                        .contentType(MediaType.APPLICATION_JSON).content(list))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void theTokenDoesNotOpenTheApi() throws Exception {
        mvc.perform(get("/api/me/export").header("Authorization", "Bearer " + TOKEN))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void onlyTheToolsThatChangeSomethingSayTheyWrite() throws Exception {
        String body = body(call(rpc("tools/list", "{}")));

        assertThat(JsonPath.<java.util.List<String>>read(body, "$.result.tools[?(@.annotations.readOnlyHint == true)].name"))
                .containsExactlyInAnyOrder("get_active_plan", "list_plans", "get_plan", "get_diary_day",
                        "get_diary_summary", "list_weights", "search_foods");
        assertThat(JsonPath.<java.util.List<String>>read(body, "$.result.tools[?(@.annotations.readOnlyHint == false)].name"))
                .containsExactlyInAnyOrder("create_plan", "activate_plan", "replace_plan_item", "add_plan_item",
                        "remove_plan_item", "swap_today_entry", "quick_add_entry", "add_diary_entry",
                        "change_diary_entry", "remove_diary_entry");
    }

    @Test
    void onlyTheWeightsOfTheOwnerAreRead() throws Exception {
        String body = tool("list_weights", "{\"from\":\"2026-11-01\",\"to\":\"2026-11-30\"}");

        assertThat(body).contains("82.4").doesNotContain("55.5");
    }

    @Test
    void thePlanAndTheDiaryCanBeRead() throws Exception {
        String planId = createActivePlan(owner, "Cutting", riceId());
        api(owner, "/api/diary/2026-11-19/plan", "");

        assertThat(text(tool("get_active_plan", "{}"))).contains("Cutting", "Almoço", "Arroz");
        assertThat(text(tool("list_plans", "{}"))).contains(planId);
        assertThat(text(tool("get_plan", "{\"planId\":\"" + planId + "\"}"))).contains("Cutting");
        assertThat(text(tool("get_diary_day", "{\"date\":\"2026-11-19\"}"))).contains("Arroz", "PLANNED", "\"planned\":{\"food\"");
        assertThat(text(tool("get_diary_summary", "{\"from\":\"2026-11-16\",\"to\":\"2026-11-22\"}")))
                .contains("2026-11-19", "loggedDays");
    }

    @Test
    void aMissingActivePlanIsReportedAsAToolError() throws Exception {
        String body = tool("get_active_plan", "{}");

        assertThat(JsonPath.<Boolean>read(body, "$.result.isError")).isTrue();
    }

    @Test
    void anMcpClientCanConnectOverHttpAndCallATool() {
        var transport = HttpClientStreamableHttpTransport.builder("http://localhost:" + port)
                .requestBuilder(HttpRequest.newBuilder().header("Authorization", "Bearer " + TOKEN))
                .build();

        try (McpSyncClient client = McpClient.sync(transport).build()) {
            client.initialize();

            assertThat(client.listTools().tools()).hasSize(17);
            var result = client.callTool(McpSchema.CallToolRequest.builder("list_weights")
                    .arguments(Map.of("from", "2026-11-01", "to", "2026-11-30"))
                    .build());
            assertThat(result.content().toString()).contains("82.4");
        }
    }

    @Test
    void nothingOfAnotherUserIsReached() throws Exception {
        String food = JsonPath.read(api(other, "/api/foods", """
                {"name": "Quimera alheia", "referenceAmount": {"amount": 100, "unit": "GRAM"},
                 "nutrients": {"kcal": 100, "protein": 1, "carbohydrate": 1, "fat": 1}}
                """), "$.id");
        String planId = createActivePlan(other, "Plano alheio", food);
        api(other, "/api/diary/2026-11-19/plan", "");

        assertThat(text(tool("search_foods", "{\"query\":\"quimera alheia\"}"))).isEqualTo("[]");
        assertThat(text(tool("list_plans", "{}"))).isEqualTo("[]");
        assertThat(errorOf("get_plan", "{\"planId\":\"" + planId + "\"}")).contains("Plan not found");
        assertThat(errorOf("get_active_plan", "{}")).contains("There is no active plan").doesNotContain("fill");
        assertThat(text(tool("get_diary_day", "{\"date\":\"2026-11-19\"}"))).doesNotContain("Quimera");
        assertThat(text(tool("get_diary_summary", "{\"from\":\"2026-11-16\",\"to\":\"2026-11-22\"}")))
                .doesNotContain("2026-11-19");
    }

    @Test
    void aPlanOfTheNutritionistIsMarkedAsManaged() throws Exception {
        mvc.perform(put("/api/me/professional").with(TestSessions.of(other))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"crn\":\"123\",\"crnRegion\":3}"))
                .andExpect(status().isOk());
        String code = JsonPath.read(api(other, "/api/care/invites", ""), "$.code");
        api(owner, "/api/care/invites/accept", "{\"code\":\"" + code + "\"}");
        api(other, "/api/care/clients/" + OWNER + "/plans", planJson("Da nutricionista", riceId()));

        assertThat(JsonPath.<Boolean>read(text(tool("list_plans", "{}")), "$[0].managedByNutritionist")).isTrue();
        assertThat(JsonPath.<Boolean>read(text(tool("get_active_plan", "{}")), "$.managedByNutritionist")).isTrue();
    }

    @Test
    void invalidInputIsExplainedToTheCaller() throws Exception {
        assertThat(errorOf("get_diary_day", "{\"date\":\"ontem\"}")).contains("yyyy-MM-dd");
        assertThat(errorOf("get_plan", "{\"planId\":\"abc\"}")).contains("The id is not valid");
    }

    @Test
    void aPlanIsCreatedChangedAndActivated() throws Exception {
        String rice = riceId();
        String beans = foodId("feijao carioca cozido");

        String created = text(tool("create_plan", """
                {"name": "Novo", "dailyTargets": {"kcal": 2000, "protein": 150, "carbohydrate": 200, "fat": 60},
                 "meals": [{"name": "Almoço", "time": "12:30",
                            "items": [{"foodId": "%s", "amount": 100,
                                       "alternatives": [{"foodId": "%s", "amount": 150}]}]}]}
                """.formatted(rice, beans)));
        String planId = JsonPath.read(created, "$.id");
        assertThat(JsonPath.<Boolean>read(created, "$.active")).isFalse();
        assertThat(JsonPath.<Boolean>read(text(tool("activate_plan", "{\"planId\":\"" + planId + "\"}")), "$.active"))
                .isTrue();

        String swapped = text(tool("replace_plan_item", item(planId, rice, ",\"newFoodId\":\"" + beans + "\",\"amount\":80")));
        assertThat(JsonPath.<String>read(swapped, "$.meals[0].items[0].foodId")).isEqualTo(beans);
        assertThat(JsonPath.<java.util.List<String>>read(swapped, "$.meals[0].items[0].alternatives[*].foodId")).containsExactly(rice);

        String added = text(tool("add_plan_item", item(planId, rice, ",\"amount\":50")));
        assertThat(JsonPath.<java.util.List<?>>read(added, "$.meals[0].items")).hasSize(2);

        String removed = text(tool("remove_plan_item", item(planId, rice, "")));
        assertThat(JsonPath.<java.util.List<?>>read(removed, "$.meals[0].items")).hasSize(1);
        assertThat(errorOf("remove_plan_item", item(planId, rice, ""))).contains("no item with this food");
        assertThat(errorOf("add_plan_item", item(planId, "00000000-0000-0000-0000-000000000000", ",\"amount\":50")))
                .contains("Food not found");
        assertThat(errorOf("add_plan_item", item(planId, rice, ",\"amount\":50").replace("Almoço", "Ceia")))
                .contains("no meal named");
    }

    @Test
    void theOptionsOfAMealAreReadAndTheirItemsAreNotChanged() throws Exception {
        String rice = riceId();
        String itemJson = "{\"foodId\": \"" + rice + "\", \"quantity\": {\"amount\": 100, \"unit\": \"GRAM\"}}";
        String planId = JsonPath.read(api(owner, "/api/plans", """
                {"name": "Cutting", "targets": {"kcal": 2000, "protein": 150, "carbohydrate": 200, "fat": 60},
                 "meals": [{"name": "Almoço", "optionName": "Com feijão", "items": [%s],
                            "otherOptions": [{"name": "Sem feijão", "items": [%s]}]}]}
                """.formatted(itemJson, itemJson)), "$.id");

        String plan = text(tool("get_plan", "{\"planId\":\"" + planId + "\"}"));

        assertThat(JsonPath.<String>read(plan, "$.meals[0].optionName")).isEqualTo("Com feijão");
        assertThat(JsonPath.<String>read(plan, "$.meals[0].otherOptions[0].items[0].foodId")).isEqualTo(rice);
        assertThat(errorOf("remove_plan_item", item(planId, rice, ""))).contains("has options, change it in the app");
    }

    @Test
    void theWritesStopAtThePlanOfTheNutritionistAndAtOtherUsers() throws Exception {
        String rice = riceId();
        String othersPlan = createActivePlan(other, "Plano alheio", rice);
        assertThat(errorOf("add_plan_item", item(othersPlan, rice, ",\"amount\":50"))).contains("Plan not found");
        assertThat(errorOf("activate_plan", "{\"planId\":\"" + othersPlan + "\"}")).contains("Plan not found");

        mvc.perform(put("/api/me/professional").with(TestSessions.of(other))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"crn\":\"123\",\"crnRegion\":3}"))
                .andExpect(status().isOk());
        String code = JsonPath.read(api(other, "/api/care/invites", ""), "$.code");
        api(owner, "/api/care/invites/accept", "{\"code\":\"" + code + "\"}");
        String managed = JsonPath.read(
                api(other, "/api/care/clients/" + OWNER + "/plans", planJson("Da nutricionista", rice)), "$.id");

        assertThat(errorOf("add_plan_item", item(managed, rice, ",\"amount\":50"))).contains("managed by your nutritionist");
    }

    @Test
    void onlyAnEntryOfTodayIsSwappedAndThePlanStays() throws Exception {
        String rice = riceId();
        String beans = foodId("feijao carioca cozido");
        createActivePlan(owner, "Cutting", rice);
        String today = app.lyra.shared.domain.AppCalendar.today().toString();
        api(owner, "/api/diary/" + today + "/plan", "");
        api(owner, "/api/diary/2026-11-19/plan", "");
        String entry = JsonPath.read(text(tool("get_diary_day", "{\"date\":\"" + today + "\"}")),
                "$.meals[0].entries[0].entryId");
        String oldEntry = JsonPath.read(text(tool("get_diary_day", "{\"date\":\"2026-11-19\"}")),
                "$.meals[0].entries[0].entryId");

        String day = text(tool("swap_today_entry",
                "{\"entryId\":\"" + entry + "\",\"newFoodId\":\"" + beans + "\",\"amount\":90}"));

        assertThat(JsonPath.<String>read(day, "$.meals[0].entries[0].origin")).isEqualTo("SWAPPED");
        assertThat(text(tool("get_active_plan", "{}"))).contains(rice).doesNotContain(beans);
        assertThat(errorOf("swap_today_entry",
                "{\"entryId\":\"" + oldEntry + "\",\"newFoodId\":\"" + beans + "\",\"amount\":90}"))
                .contains("Only an entry of today");
    }

    @Test
    void aFoodGoesIntoTheDiaryAfterThePlanFillsTheDayAndCanBeChangedAndRemoved() throws Exception {
        String rice = riceId();
        String egg = foodId("ovo cozido");
        createActivePlan(owner, "Cutting", rice);
        String today = app.lyra.shared.domain.AppCalendar.today().toString();
        String dayAndMeal = "{\"date\":\"" + today + "\",\"mealName\":\"Almoço\",";

        String added = text(tool("add_diary_entry", dayAndMeal + "\"foodId\":\"" + egg + "\",\"amount\":90}"));

        assertThat(JsonPath.<java.util.List<?>>read(added, "$.meals[0].entries")).hasSize(2);
        assertThat(JsonPath.<String>read(added, "$.meals[0].entries[1].measure.name")).isEqualTo("unidade");
        String planned = JsonPath.read(added, "$.meals[0].entries[0].entryId");
        String entry = JsonPath.read(added, "$.meals[0].entries[1].entryId");
        String inDay = "{\"date\":\"" + today + "\",\"entryId\":\"";

        String changed = text(tool("change_diary_entry", inDay + entry + "\",\"amount\":135}"));
        assertThat(JsonPath.<String>read(changed, "$.meals[0].entries[1].measure.name")).isEqualTo("unidade");
        assertThat(changed).contains("135");
        String unmarked = text(tool("change_diary_entry", inDay + entry + "\",\"eaten\":false}"));
        assertThat(JsonPath.<Boolean>read(unmarked, "$.meals[0].entries[1].eaten")).isFalse();

        assertThat(errorOf("remove_diary_entry", inDay + planned + "\"}")).contains("cannot be deleted");
        String removed = text(tool("remove_diary_entry", inDay + entry + "\"}"));
        assertThat(JsonPath.<java.util.List<?>>read(removed, "$.meals[0].entries")).hasSize(1);
        assertThat(errorOf("remove_diary_entry", inDay + entry + "\"}")).contains("no such entry");
    }

    @Test
    void anAmountThatDoesNotFitTheMeasureStaysAsItWasSent() throws Exception {
        String egg = foodId("ovo cozido");

        String day = text(tool("add_diary_entry",
                "{\"date\":\"2026-11-19\",\"mealName\":\"Jantar\",\"foodId\":\"" + egg + "\",\"amount\":100}"));

        assertThat(JsonPath.<Number>read(day, "$.meals[0].entries[0].quantity.amount").doubleValue()).isEqualTo(100.0);
        assertThat(JsonPath.<Object>read(day, "$.meals[0].entries[0].measure")).isNull();
    }

    @Test
    void aCorrectedMeasureRoundsTheEntryThatKeptTheOldOne() throws Exception {
        String egg = foodId("ovo cozido");
        String added = text(tool("add_diary_entry",
                "{\"date\":\"2026-11-19\",\"mealName\":\"Jantar\",\"foodId\":\"" + egg + "\",\"amount\":90}"));
        String entry = JsonPath.read(added, "$.meals[0].entries[0].entryId");
        api(owner, "/api/foods/" + egg + "/measures", """
                {"name": "unidade", "pluralName": "unidades", "amount": 50}
                """);

        String changed = text(tool("change_diary_entry",
                "{\"date\":\"2026-11-19\",\"entryId\":\"" + entry + "\",\"amount\":150}"));

        assertThat(JsonPath.<Number>read(changed, "$.meals[0].entries[0].quantity.amount").doubleValue()).isEqualTo(150.0);
    }

    @Test
    void aFoodOutsideTheCatalogIsQuickAddedWithoutAnActivePlan() throws Exception {
        String day = text(tool("quick_add_entry", """
                {"date": "2026-11-19", "mealName": "Jantar", "name": "Coxinha", "portions": 2,
                 "kcal": 250, "protein": 8, "carbohydrate": 25, "fat": 13}
                """));

        assertThat(JsonPath.<String>read(day, "$.meals[0].entries[0].food")).isEqualTo("Coxinha");
        assertThat(JsonPath.<Double>read(day, "$.eatenTotal.kcal")).isEqualTo(500.0);
    }

    @Test
    void aSwapAndANewPlanItemKeepTheHouseholdMeasure() throws Exception {
        String rice = riceId();
        String egg = foodId("ovo cozido");
        String planId = createActivePlan(owner, "Cutting", rice);
        String today = app.lyra.shared.domain.AppCalendar.today().toString();
        api(owner, "/api/diary/" + today + "/plan", "");
        String entry = JsonPath.read(text(tool("get_diary_day", "{\"date\":\"" + today + "\"}")),
                "$.meals[0].entries[0].entryId");

        String day = text(tool("swap_today_entry",
                "{\"entryId\":\"" + entry + "\",\"newFoodId\":\"" + egg + "\",\"amount\":90}"));
        String plan = text(tool("add_plan_item", item(planId, egg, ",\"amount\":90")));

        assertThat(JsonPath.<String>read(day, "$.meals[0].entries[0].measure.name")).isEqualTo("unidade");
        assertThat(JsonPath.<String>read(plan, "$.meals[0].items[1].measure.name")).isEqualTo("unidade");
        assertThat(text(tool("search_foods", "{\"query\":\"ovo cozido\"}"))).contains("\"unidade\"");
    }

    private static String item(String planId, String foodId, String more) {
        return "{\"planId\":\"" + planId + "\",\"mealName\":\"Almoço\",\"foodId\":\"" + foodId + "\"" + more + "}";
    }

    private String foodId(String query) throws Exception {
        return JsonPath.read(text(tool("search_foods", "{\"query\":\"" + query + "\"}")), "$[0].foodId");
    }

    private String errorOf(String name, String arguments) throws Exception {
        String body = tool(name, arguments);
        assertThat(JsonPath.<Boolean>read(body, "$.result.isError")).isTrue();
        return JsonPath.read(body, "$.result.content[0].text");
    }

    private String riceId() throws Exception {
        return JsonPath.read(text(tool("search_foods", "{\"query\":\"arroz tipo 1 cozido\"}")), "$[0].foodId");
    }

    private static String planJson(String name, String foodId) {
        return """
                {"name": "%s", "targets": {"kcal": 2000, "protein": 150, "carbohydrate": 200, "fat": 60},
                 "meals": [{"name": "Almoço", "items": [{"foodId": "%s", "quantity": {"amount": 100, "unit": "GRAM"}}]}]}
                """.formatted(name, foodId);
    }

    private String createActivePlan(UserId user, String name, String foodId) throws Exception {
        String planId = JsonPath.read(api(user, "/api/plans", planJson(name, foodId)), "$.id");
        api(user, "/api/plans/" + planId + "/activation", "");
        return planId;
    }

    private String tool(String name, String arguments) throws Exception {
        return body(call(rpc("tools/call", "{\"name\":\"" + name + "\",\"arguments\":" + arguments + "}")));
    }

    private static String text(String body) {
        assertThat(body).doesNotContain("\"isError\":true");
        return JsonPath.read(body, "$.result.content[0].text");
    }

    private static String rpc(String method, String params) {
        return "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"" + method + "\",\"params\":" + params + "}";
    }

    private ResultActions call(String message) throws Exception {
        return mvc.perform(post("/mcp").header("Authorization", "Bearer " + TOKEN)
                .header("Accept", "application/json, text/event-stream")
                .contentType(MediaType.APPLICATION_JSON).content(message))
                .andExpect(status().isOk());
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }

    private String api(UserId user, String path, String content) throws Exception {
        return body(mvc.perform(post(path).with(TestSessions.of(user))
                        .contentType(MediaType.APPLICATION_JSON).content(content))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isLessThan(300)));
    }

    private void recordWeight(UserId user, String kilograms) throws Exception {
        mvc.perform(put("/api/weights/2026-11-19").with(TestSessions.of(user))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"kilograms\": " + kilograms + "}"))
                .andExpect(status().isOk());
    }

    private static void insertOwner(JdbcClient jdbc) {
        jdbc.sql("""
                        insert into app_user (id, provider, provider_subject, email, name, created_at)
                        values (cast(:id as uuid), 'GOOGLE', 'connector-owner', 'owner@example.com', 'Owner', now())
                        on conflict do nothing
                        """)
                .param("id", OWNER)
                .update();
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class OwnerAccount {

        @Bean
        @Order(0)
        ApplicationRunner createTheConnectorOwner(JdbcClient jdbc) {
            return arguments -> insertOwner(jdbc);
        }
    }
}
