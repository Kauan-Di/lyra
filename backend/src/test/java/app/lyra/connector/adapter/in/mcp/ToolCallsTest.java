package app.lyra.connector.adapter.in.mcp;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(OutputCaptureExtension.class)
class ToolCallsTest {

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
