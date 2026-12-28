package app.lyra.connector.adapter.in.mcp;

import app.lyra.shared.domain.UserId;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@ConfigurationProperties("lyra.connector")
record ConnectorSettings(String tokenSha256, String ownerId) {

    ConnectorSettings {
        tokenSha256 = tokenSha256 == null ? "" : tokenSha256.trim();
        ownerId = ownerId == null ? "" : ownerId.trim();
        if (tokenSha256.isEmpty() != ownerId.isEmpty()) {
            throw new IllegalStateException("Set both LYRA_CONNECTOR_TOKEN_SHA256 and LYRA_CONNECTOR_OWNER_ID, or neither");
        }
        if (!tokenSha256.isEmpty() && !tokenSha256.matches("[0-9a-fA-F]{64}")) {
            throw new IllegalStateException("LYRA_CONNECTOR_TOKEN_SHA256 must be 64 hexadecimal characters");
        }
    }

    boolean enabled() {
        return !tokenSha256.isEmpty();
    }

    UserId owner() {
        return UserId.of(ownerId);
    }

    boolean accepts(String token) {
        return MessageDigest.isEqual(HexFormat.of().parseHex(tokenSha256), sha256(token));
    }

    private static byte[] sha256(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
