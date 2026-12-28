package app.lyra.connector.adapter.in.mcp;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(OutputCaptureExtension.class)
class ToolCallsTest {

    @Test
    void aChangeIsLoggedOnOneLineOnlyWhenItHappens(CapturedOutput output) {
        ToolCalls.write("add_plan_item meal=Ceia\nfake", () -> "done");

        assertThatThrownBy(() -> ToolCalls.write("remove_plan_item", () -> {
            throw new InvalidInputException("nothing to remove");
        })).hasMessage("nothing to remove");

        assertThat(output).contains("Claude changed: add_plan_item meal=Ceia fake").doesNotContain("Claude changed: remove");
    }

    @Test
    void anUnexpectedFailureIsLoggedAndItsDetailStaysInTheServer(CapturedOutput output) {
        assertThatThrownBy(() -> ToolCalls.answer(() -> {
            throw new IllegalStateException("password=hunter2");
        }))
                .hasMessage("Lyra could not answer this request")
                .hasNoCause();

        assertThat(output).contains("A connector tool failed", "password=hunter2");
    }
}
