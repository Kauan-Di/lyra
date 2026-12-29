package app.lyra.connector.adapter.in.mcp;

import app.lyra.diary.application.port.in.ChangeEntryUseCase;
import app.lyra.diary.application.port.in.ChangeEntryUseCase.ChangeEntryCommand;
import app.lyra.diary.application.port.in.DeleteEntryUseCase;
import app.lyra.diary.application.port.in.FillDayFromPlanUseCase;
import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.in.LogEntryUseCase;
import app.lyra.diary.application.port.in.LogEntryUseCase.LogEntryCommand;
import app.lyra.diary.application.port.in.QuickAddUseCase;
import app.lyra.diary.application.port.in.QuickAddUseCase.QuickAddCommand;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.NoActivePlanException;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.AppCalendar;
import app.lyra.shared.domain.InvalidInputException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
class DiaryWriteTools {

    private final ConnectorSettings settings;
    private final GetDiaryDayUseCase getDiaryDay;
    private final ChangeEntryUseCase changeEntry;
    private final QuickAddUseCase quickAdd;
    private final LogEntryUseCase logEntry;
    private final DeleteEntryUseCase deleteEntry;
    private final FillDayFromPlanUseCase fillDay;
    private final FoodQuantities quantities;

    @McpTool(name = "quick_add_entry",
            description = "Adds to the diary a food that is not in search_foods, as eaten, and saves it as a food of the user. "
                    + "Calories and macros are of one portion. When they are your estimate, show them and wait for approval",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    DiaryTools.DayView quickAdd(@McpToolParam(description = "Day, yyyy-MM-dd") String date,
                                @McpToolParam(description = "Meal name, as in the diary") String mealName,
                                @McpToolParam(description = "Food name, in Portuguese") String name,
                                @McpToolParam(description = "Portions eaten") BigDecimal portions,
                                @McpToolParam(description = "Kcal of one portion") BigDecimal kcal,
                                @McpToolParam(description = "Protein grams of one portion") BigDecimal protein,
                                @McpToolParam(description = "Carbohydrate grams of one portion") BigDecimal carbohydrate,
                                @McpToolParam(description = "Fat grams of one portion") BigDecimal fat) {
        return ToolCalls.write("quick_add_entry date=" + date + " meal=" + mealName, () -> {
            LocalDate day = ToolCalls.date(date);
            fillFromPlan(day);
            Nutrients nutrients = new Nutrients(kcal, protein, carbohydrate, fat, null, null);
            quickAdd.quickAdd(settings.owner(), new QuickAddCommand(day, mealName, name, portions, nutrients));
            return view(day);
        });
    }

    @McpTool(name = "add_diary_entry", description = "Adds a food from search_foods to the diary, as eaten",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = false, openWorldHint = false))
    DiaryTools.DayView add(@McpToolParam(description = "Day, yyyy-MM-dd") String date,
                           @McpToolParam(description = "Meal name, as in the diary") String mealName,
                           @McpToolParam(description = "Food id, from search_foods") String foodId,
                           @McpToolParam(description = "Amount in the unit of the food: grams, milliliters or portions")
                           BigDecimal amount) {
        return ToolCalls.write("add_diary_entry date=" + date + " meal=" + mealName, () -> {
            UUID food = ToolCalls.id(foodId);
            FoodQuantities.Measured measured = quantities.of(food, amount);
            LocalDate day = ToolCalls.date(date);
            fillFromPlan(day);
            logEntry.log(settings.owner(), new LogEntryCommand(day, mealName, food, measured.quantity(), measured.measure()));
            return view(day);
        });
    }

    @McpTool(name = "change_diary_entry",
            description = "Changes the amount, the meal or the eaten mark of a diary entry. Send only what changes. "
                    + "Amount zero skips an entry of the plan",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    DiaryTools.DayView change(@McpToolParam(description = "Day of the entry, yyyy-MM-dd") String date,
                              @McpToolParam(description = "Entry id, from get_diary_day") String entryId,
                              @McpToolParam(required = false, description = "New amount in grams, milliliters or portions")
                              BigDecimal amount,
                              @McpToolParam(required = false, description = "Meal to move it to") String mealName,
                              @McpToolParam(required = false, description = "Whether it was eaten") Boolean eaten) {
        return ToolCalls.write("change_diary_entry entry=" + entryId, () -> {
            LocalDate day = ToolCalls.date(date);
            DiaryEntry entry = entryOf(day, ToolCalls.id(entryId));
            Quantity quantity = amount == null ? null : new Quantity(amount, entry.getQuantity().unit());
            Measure measure = amount == null ? null : quantities.current(entry.getFoodId(), entry.getMeasure());
            changeEntry.change(settings.owner(), entry.getId(),
                    new ChangeEntryCommand(null, quantity, measure, mealName, eaten));
            return view(day);
        });
    }

    @McpTool(name = "remove_diary_entry",
            description = "Removes a diary entry that did not come from the plan",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    DiaryTools.DayView remove(@McpToolParam(description = "Day of the entry, yyyy-MM-dd") String date,
                              @McpToolParam(description = "Entry id, from get_diary_day") String entryId) {
        return ToolCalls.write("remove_diary_entry entry=" + entryId, () -> {
            LocalDate day = ToolCalls.date(date);
            deleteEntry.delete(settings.owner(), entryOf(day, ToolCalls.id(entryId)).getId());
            return view(day);
        });
    }

    @McpTool(name = "swap_today_entry",
            description = "Swaps the food of one diary entry of today only. The plan does not change",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true, openWorldHint = false))
    DiaryTools.DayView swapToday(@McpToolParam(description = "Entry id, from get_diary_day of today") String entryId,
                                 @McpToolParam(description = "Food id to put in its place") String newFoodId,
                                 @McpToolParam(description = "Amount in the unit of the food: grams, milliliters or portions")
                                 BigDecimal amount) {
        return ToolCalls.write("swap_today_entry entry=" + entryId,
                () -> swap(ToolCalls.id(entryId), ToolCalls.id(newFoodId), amount));
    }

    private DiaryTools.DayView swap(UUID entryId, UUID foodId, BigDecimal amount) {
        LocalDate today = AppCalendar.today();
        DiaryEntry entry = find(today, entryId)
                .orElseThrow(() -> new InvalidInputException("Only an entry of today can be swapped"));
        FoodQuantities.Measured measured = quantities.of(foodId, amount);
        Measure measure = entry.getFoodId().equals(foodId)
                ? quantities.current(foodId, entry.getMeasure())
                : measured.measure();
        changeEntry.change(settings.owner(), entryId,
                new ChangeEntryCommand(foodId, measured.quantity(), measure, null, null));
        return view(today);
    }

    private DiaryEntry entryOf(LocalDate date, UUID entryId) {
        return find(date, entryId)
                .orElseThrow(() -> new InvalidInputException("There is no such entry on " + date));
    }

    private Optional<DiaryEntry> find(LocalDate date, UUID entryId) {
        return getDiaryDay.getDay(settings.owner(), date).entries().stream()
                .filter(entry -> entry.getId().equals(entryId))
                .findFirst();
    }

    private void fillFromPlan(LocalDate date) {
        try {
            fillDay.fillDay(settings.owner(), date, false, date.isBefore(AppCalendar.today()));
        } catch (NoActivePlanException noPlanToFillFrom) {
            log.debug("No active plan to fill {} from", date);
        }
    }

    private DiaryTools.DayView view(LocalDate date) {
        return DiaryTools.dayView(getDiaryDay.getDay(settings.owner(), date));
    }
}
