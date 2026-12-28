package app.lyra.connector.adapter.in.mcp;

import app.lyra.diary.application.port.in.ChangeEntryUseCase;
import app.lyra.diary.application.port.in.ChangeEntryUseCase.ChangeEntryCommand;
import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.shared.domain.AppCalendar;
import app.lyra.shared.domain.InvalidInputException;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class DiaryWriteTools {

    private final ConnectorSettings settings;
    private final GetDiaryDayUseCase getDiaryDay;
    private final ChangeEntryUseCase changeEntry;
    private final FoodQuantities quantities;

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
        if (getDiaryDay.getDay(settings.owner(), today).entries().stream().noneMatch(entry -> entry.getId().equals(entryId))) {
            throw new InvalidInputException("Only an entry of today can be swapped");
        }
        changeEntry.change(settings.owner(), entryId,
                new ChangeEntryCommand(foodId, quantities.of(foodId, amount), null, null, null));
        return DiaryTools.dayView(getDiaryDay.getDay(settings.owner(), today));
    }
}
