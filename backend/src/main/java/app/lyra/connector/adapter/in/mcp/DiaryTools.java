package app.lyra.connector.adapter.in.mcp;

import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.in.GetDiarySummaryUseCase;
import app.lyra.diary.domain.Alternative;
import app.lyra.diary.domain.DayStatus;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.DiarySummary;
import app.lyra.diary.domain.Macros;
import app.lyra.diary.domain.Origin;
import app.lyra.diary.domain.Planned;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class DiaryTools {

    private final ConnectorSettings settings;
    private final GetDiaryDayUseCase getDiaryDay;
    private final GetDiarySummaryUseCase getDiarySummary;

    @McpTool(name = "get_diary_day",
            description = "What is in the diary on one day. Only entries with eaten=true were actually eaten",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false, openWorldHint = false))
    DayView day(@McpToolParam(description = "Date as yyyy-MM-dd, America/Sao_Paulo") String date) {
        return ToolCalls.answer(() -> dayView(getDiaryDay.getDay(settings.owner(), ToolCalls.date(date))));
    }

    static DayView dayView(DiaryDay day) {
        return new DayView(day.date(), day.status(),
                day.meals().stream().map(meal -> mealView(day, meal)).toList(),
                Rounding.oneDecimal(day.eatenTotal()), Rounding.oneDecimal(day.plannedTotal()),
                day.targets().map(Rounding::oneDecimal).orElse(null));
    }

    @McpTool(name = "get_diary_summary",
            description = "Calories and macros of a period of up to 62 days. Totals and averages only count days with something marked as eaten",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false, openWorldHint = false))
    SummaryView summary(@McpToolParam(description = "First day, yyyy-MM-dd") String from,
                        @McpToolParam(description = "Last day, yyyy-MM-dd") String to) {
        return ToolCalls.answer(() -> summaryView(
                getDiarySummary.getSummary(settings.owner(), ToolCalls.date(from), ToolCalls.date(to))));
    }

    private static SummaryView summaryView(DiarySummary summary) {
        return new SummaryView(summary.from(), summary.to(), summary.loggedDays(), summary.plannedDays(),
                Rounding.oneDecimal(summary.eatenTotal()), Rounding.oneDecimal(summary.plannedTotal()),
                Rounding.oneDecimal(summary.eatenAverage()), Rounding.oneDecimal(summary.plannedAverage()),
                summary.days().stream()
                        .map(day -> new SummaryDay(day.date(), day.status(),
                                Rounding.oneDecimal(day.eatenTotal()), Rounding.oneDecimal(day.plannedTotal())))
                        .toList());
    }

    private static MealView mealView(DiaryDay day, DiaryDay.Meal meal) {
        return new MealView(meal.name(), meal.notes(),
                meal.entries().stream().map(entry -> entryView(day, entry)).toList(), meal.options(), meal.selectedOption());
    }

    private static EntryView entryView(DiaryDay day, DiaryEntry entry) {
        return new EntryView(entry.getId(), entry.getFoodId(), entry.getFoodName(), entry.getQuantity(),
                entry.getMeasure(), entry.isEaten(), entry.origin(), Rounding.oneDecimal(entry.macros()),
                entry.getPlanned().map(DiaryTools::plannedView).orElse(null),
                day.alternativesOf(entry).stream().map(DiaryTools::alternativeView).toList());
    }

    private static PlannedView plannedView(Planned planned) {
        return new PlannedView(planned.foodName(), planned.quantity(), planned.measure(),
                Rounding.oneDecimal(planned.macros()));
    }

    private static AlternativeView alternativeView(Alternative alternative) {
        return new AlternativeView(alternative.foodId(), alternative.foodName(), alternative.quantity(),
                alternative.measure(), Rounding.oneDecimal(alternative.macros()));
    }

    record DayView(LocalDate date, DayStatus status, List<MealView> meals, Macros eatenTotal, Macros plannedTotal,
                   Macros dailyTargets) {
    }

    record MealView(String name, String notes, List<EntryView> entries, List<String> options, String selectedOption) {
    }

    record EntryView(UUID entryId, UUID foodId, String food, Quantity quantity, Measure measure, boolean eaten,
                     Origin origin, Macros macros, PlannedView planned, List<AlternativeView> alternatives) {
    }

    record PlannedView(String food, Quantity quantity, Measure measure, Macros macros) {
    }

    record AlternativeView(UUID foodId, String food, Quantity quantity, Measure measure, Macros macros) {
    }

    record SummaryView(LocalDate from, LocalDate to, int loggedDays, int plannedDays, Macros eatenTotal,
                       Macros plannedTotal, Macros eatenAverage, Macros plannedAverage, List<SummaryDay> days) {
    }

    record SummaryDay(LocalDate date, DayStatus status, Macros eaten, Macros planned) {
    }
}
