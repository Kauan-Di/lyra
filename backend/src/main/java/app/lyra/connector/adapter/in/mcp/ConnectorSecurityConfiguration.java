package app.lyra.connector.adapter.in.mcp;

import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
@EnableConfigurationProperties(ConnectorSettings.class)
class ConnectorSecurityConfiguration {

    @Bean
    @Order(1)
    SecurityFilterChain connectorFilterChain(HttpSecurity http, ConnectorSettings settings) {
        http
                .securityMatcher("/mcp", "/mcp/**")
                .authorizeHttpRequests(requests -> requests.anyRequest().authenticated())
                .csrf(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(sessions -> sessions.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new ConnectorTokenFilter(settings), AuthorizationFilter.class)
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)));
        return http.build();
    }

    @Bean
    ApplicationRunner connectorOwnerExists(ConnectorSettings settings, GetCurrentUserUseCase getCurrentUser) {
        return arguments -> {
            if (settings.enabled()) {
                getCurrentUser.getUser(settings.owner());
            }
        };
    }
}
