package app.lyra.diary.application.service;

import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.MealNotFoundException;
import app.lyra.diary.domain.MealOptionNotFoundException;
import app.lyra.diary.domain.NoActivePlanException;
import app.lyra.diary.domain.Origin;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.MealOption;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static app.lyra.plan.domain.TestMeals.plannedMeal;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ChooseMealOptionServiceTest {

    private static final UserId USER = UserId.random();
    private static final LocalDate DATE = LocalDate.of(2026, 11, 19);
    private static final Food RICE = food("Arroz");
    private static final Food BEANS = food("Feijão");
    private static final DietPlan PLAN = DietPlan.create("Cutting",
            new DailyTargets(new BigDecimal("2000"), new BigDecimal("140"), new BigDecimal("200"), new BigDecimal("60")),
            List.of(
                    new PlannedMeal("Almoço", null, List.of(item(RICE, "100"), item(BEANS, "80")), null, "Com feijão",
                            List.of(new MealOption("Sem feijão", List.of(item(RICE, "150"))))),
                    plannedMeal("Jantar", null, List.of(item(RICE, "90")), null)))
            .activated();

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();

    @Test
    void putsTheItemsOfTheOptionInThePlaceOfTheOthersWithoutCountingAsASwap() {
        fillTheDay();

        DiaryDay day = service(Optional.of(PLAN)).choose(USER, DATE, " Almoço ", " Sem feijão ");

        assertThat(day.meals()).extracting(DiaryDay.Meal::name).containsExactly("Almoço", "Jantar");
        DiaryDay.Meal lunch = day.meals().getFirst();
        assertThat(lunch.selectedOption()).isEqualTo("Sem feijão");
        assertThat(lunch.entries()).hasSize(1);
        DiaryEntry rice = lunch.entries().getFirst();
        assertThat(rice.getQuantity()).isEqualTo(grams("150"));
        assertThat(rice.origin()).isEqualTo(Origin.PLANNED);
        assertThat(rice.isEaten()).isFalse();
        assertThat(rice.getPlanned().orElseThrow().slot()).isEqualTo(3);
        assertThat(day.differenceFromPlan().kcal()).isEqualByComparingTo("0");
    }

    @Test
    void goesBackToTheDefaultOption() {
        fillTheDay();
        ChooseMealOptionService service = service(Optional.of(PLAN));
        service.choose(USER, DATE, "Almoço", "Sem feijão");

        DiaryDay day = service.choose(USER, DATE, "Almoço", "Com feijão");

        assertThat(day.meals().getFirst().entries()).extracting(DiaryEntry::getFoodName).containsExactly("Arroz", "Feijão");
        assertThat(day.meals().getFirst().selectedOption()).isEqualTo("Com feijão");
    }

    @Test
    void keepsTheExtrasTheOtherMealsAndTheOtherDays() {
        fillTheDay();
        DiaryEntry extra = DiaryEntry.log(BEANS, DATE, "Almoço", grams("10"));
        repository.save(USER, extra);
        DiaryEntry dinnerMovedToLunch = entriesOf("Jantar").getFirst().withMealName("Almoço");
        repository.save(USER, dinnerMovedToLunch);
        DiaryEntry yesterday = DiaryEntry.fromPlan(RICE, DATE.minusDays(1), "Almoço", grams("100"), 0, true);
        repository.save(USER, yesterday);

        DiaryDay day = service(Optional.of(PLAN)).choose(USER, DATE, "Almoço", "Sem feijão");

        assertThat(day.entries()).hasSize(3).contains(extra, dinnerMovedToLunch);
        assertThat(repository.findByDate(USER, DATE.minusDays(1))).containsExactly(yesterday);
    }

    @Test
    void takesAwayWhatCameFromTheMealEvenWhenItWasMovedSwappedOrEaten() {
        fillTheDay();
        List<DiaryEntry> lunch = entriesOf("Almoço");
        repository.save(USER, lunch.get(0).withMealName("Jantar").withEaten(true));
        repository.save(USER, lunch.get(1).withFood(RICE, grams("30"), null));

        DiaryDay day = service(Optional.of(PLAN)).choose(USER, DATE, "Almoço", "Sem feijão");

        assertThat(day.entries()).extracting(entry -> entry.getQuantity()).containsExactlyInAnyOrder(grams("90"), grams("150"));
    }

    @Test
    void choosingTheOptionThatIsAlreadyThereChangesNothing() {
        fillTheDay();
        repository.save(USER, entriesOf("Almoço").getFirst().withEaten(true));
        List<DiaryEntry> before = repository.findByDate(USER, DATE);

        DiaryDay day = service(Optional.of(PLAN)).choose(USER, DATE, "Almoço", "Com feijão");

        assertThat(day.entries()).isEqualTo(before);
        assertThat(day.entries().getFirst().isEaten()).isTrue();
    }

    @Test
    void aDayFilledBeforeTheOptionsExistedCanChooseOne() {
        repository.save(USER, DiaryEntry.fromPlan(BEANS, DATE, "Almoço", grams("50"), 0, false));

        DiaryDay day = service(Optional.of(PLAN)).choose(USER, DATE, "Almoço", "Com feijão");

        assertThat(day.entries()).extracting(DiaryEntry::getFoodName).containsExactly("Arroz", "Feijão");
    }

    @Test
    void failsWithoutChangingTheDayWhenTheOptionIsNotInThePlan() {
        fillTheDay();
        List<DiaryEntry> before = repository.findByDate(USER, DATE);
        ChooseMealOptionService service = service(Optional.of(PLAN));

        assertThatThrownBy(() -> service.choose(USER, DATE, "Almoço", "Com batata"))
                .isInstanceOf(MealOptionNotFoundException.class)
                .hasMessage("The active plan has no option named Com batata in the meal Almoço");
        assertThatThrownBy(() -> service.choose(USER, DATE, "Jantar", "Com feijão")).isInstanceOf(MealOptionNotFoundException.class);
        assertThat(repository.findByDate(USER, DATE)).isEqualTo(before);
    }

    @Test
    void failsWhenTheMealOfThePlanIsNotInTheDay() {
        repository.save(USER, DiaryEntry.log(BEANS, DATE, "Almoço", grams("10")));
        ChooseMealOptionService service = service(Optional.of(PLAN));

        assertThatThrownBy(() -> service.choose(USER, DATE, "Almoço", "Sem feijão")).isInstanceOf(MealNotFoundException.class);
        assertThat(repository.findByDate(USER, DATE)).hasSize(1);
    }

    @Test
    void failsWithoutAnActivePlan() {
        ChooseMealOptionService service = service(Optional.empty());

        assertThatThrownBy(() -> service.choose(USER, DATE, "Almoço", "Sem feijão")).isInstanceOf(NoActivePlanException.class);
    }

    @Test
    void needsTheMealAndTheOption() {
        ChooseMealOptionService service = service(Optional.of(PLAN));

        for (String missing : new String[]{null, " "}) {
            assertThatThrownBy(() -> service.choose(USER, DATE, missing, "Sem feijão"))
                    .isInstanceOf(InvalidInputException.class).hasMessage("The meal name is required");
            assertThatThrownBy(() -> service.choose(USER, DATE, "Almoço", missing))
                    .isInstanceOf(InvalidInputException.class).hasMessage("The option name is required");
        }
    }

    private void fillTheDay() {
        GetActivePlanUseCase activePlan = userId -> Optional.of(PLAN);
        new FillDayFromPlanService(activePlan, foods(), new GetDiaryDayService(activePlan, foods(), repository), repository)
                .fillDay(USER, DATE, false, false);
    }

    private List<DiaryEntry> entriesOf(String mealName) {
        return repository.findByDate(USER, DATE).stream().filter(entry -> entry.cameFromMeal(mealName)).toList();
    }

    private ChooseMealOptionService service(Optional<DietPlan> plan) {
        GetActivePlanUseCase activePlan = userId -> plan;
        return new ChooseMealOptionService(activePlan, foods(), new GetDiaryDayService(activePlan, foods(), repository), repository);
    }

    private static FindFoodsByIdsUseCase foods() {
        return (userId, ids) -> Map.of(RICE.getId(), RICE, BEANS.getId(), BEANS);
    }

    private static Food food(String name) {
        return Food.custom(name, grams("100"),
                new Nutrients(BigDecimal.TEN, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));
    }

    private static PlannedItem item(Food food, String grams) {
        return new PlannedItem(food.getId(), grams(grams));
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
