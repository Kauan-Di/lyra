package app.lyra.connector.adapter.in.mcp;

import app.lyra.identity.domain.UserNotFoundException;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ConnectorSettingsTest {

    private static final String HASH = "a".repeat(64);
    private static final String OWNER = "0b3f6c1e-5d0a-4a4e-9c55-2f4f5a1b7c90";

    @Test
    void halfAConfigurationStopsTheApplication() {
        assertThatThrownBy(() -> new ConnectorSettings(HASH, "")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new ConnectorSettings(null, OWNER)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void theTokenItselfIsNotAcceptedInPlaceOfItsHash() {
        assertThatThrownBy(() -> new ConnectorSettings("my-token", OWNER)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void anOwnerThatDoesNotExistStopsTheApplication() {
        ApplicationRunner runner = new ConnectorSecurityConfiguration().connectorOwnerExists(
                new ConnectorSettings(HASH, OWNER),
                id -> {
                    throw new UserNotFoundException(id);
                });

        assertThatThrownBy(() -> runner.run(new DefaultApplicationArguments())).isInstanceOf(UserNotFoundException.class);
    }

    @Test
    void withoutConfigurationTheConnectorAnswersNotFound() throws ServletException, IOException {
        ConnectorSettings off = new ConnectorSettings("", null);
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/mcp");
        request.addHeader("Authorization", "Bearer anything");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        new ConnectorTokenFilter(off).doFilter(request, response, chain);

        assertThat(off.enabled()).isFalse();
        assertThat(response.getStatus()).isEqualTo(404);
        assertThat(chain.getRequest()).isNull();
    }
}
