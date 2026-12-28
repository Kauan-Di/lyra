package app.lyra.connector.adapter.in.mcp;

import app.lyra.weight.application.port.in.ListWeightsUseCase;
import app.lyra.weight.domain.WeightEntry;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

@Component
@RequiredArgsConstructor
class WeightTools {

    private final ConnectorSettings settings;
    private final ListWeightsUseCase listWeights;

    @McpTool(name = "list_weights", description = "Body weight records of a period, oldest first",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false, openWorldHint = false))
    List<WeightEntry> weights(@McpToolParam(description = "First day, yyyy-MM-dd") String from,
                              @McpToolParam(description = "Last day, yyyy-MM-dd") String to) {
        return ToolCalls.answer(() -> between(ToolCalls.date(from), ToolCalls.date(to)));
    }

    private List<WeightEntry> between(LocalDate first, LocalDate last) {
        return listWeights.listWeights(settings.owner()).stream()
                .filter(weight -> !weight.date().isBefore(first) && !weight.date().isAfter(last))
                .sorted(Comparator.comparing(WeightEntry::date))
                .toList();
    }
}
