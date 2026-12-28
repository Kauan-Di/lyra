package app.lyra.connector.adapter.in.mcp;

import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.NotFoundException;
import lombok.extern.slf4j.Slf4j;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.UUID;
import java.util.function.Supplier;

@Slf4j
final class ToolCalls {

    private ToolCalls() {
    }

    static <T> T answer(Supplier<T> call) {
        try {
            return call.get();
        } catch (InvalidInputException | NotFoundException expected) {
            throw expected;
        } catch (RuntimeException unexpected) {
            log.error("A connector tool failed", unexpected);
            throw new IllegalStateException("Lyra could not answer this request");
        }
    }

    static <T> T write(String change, Supplier<T> call) {
        T result = answer(call);
        log.info("Claude changed: {}", change.replaceAll("\\R", " "));
        return result;
    }

    static LocalDate date(String value) {
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException cause) {
            throw new InvalidInputException("Dates must be written as yyyy-MM-dd");
        }
    }

    static UUID id(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException cause) {
            throw new InvalidInputException("The id is not valid");
        }
    }
}
