package app.lyra.diary.application.service;

import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.care.domain.ClientNotFoundException;
import app.lyra.diary.domain.DiarySummary;
import app.lyra.diary.domain.FollowUp;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FollowClientDiaryServiceTest {

    private static final LocalDate FIRST = LocalDate.of(2026, 12, 7);

    private final UserId nutritionist = UserId.random();
    private final UserId client = UserId.random();
    private final List<UserId> read = new ArrayList<>();
    private final CareAccessUseCase care = new CareAccessUseCase() {
        @Override
        public Optional<UUID> activeLinkOfClient(UserId clientId) {
            return Optional.empty();
        }

        @Override
        public UUID requireLink(UserId nutritionistId, UserId clientId) {
            throw new UnsupportedOperationException();
        }

        @Override
        public LocalDate followingSince(UserId nutritionistId, UserId clientId) {
            if (!nutritionistId.equals(nutritionist)) {
                throw new ClientNotFoundException();
            }
            return FIRST;
        }
    };
    private final FollowClientDiaryService service = new FollowClientDiaryService(care, (userId, from, to) -> {
        read.add(userId);
        return new DiarySummary(from, to, List.of());
    });

    @Test
    void readsTheDiaryOfTheClient() {
        FollowUp followUp = service.follow(nutritionist, client, FIRST, FIRST.plusDays(6));

        assertThat(followUp.since()).isEqualTo(FIRST);
        assertThat(read).containsExactly(client);
    }

    @Test
    void readsNothingForSomeoneWhoDoesNotFollowTheClient() {
        assertThatThrownBy(() -> service.follow(UserId.random(), client, FIRST, FIRST.plusDays(6)))
                .isInstanceOf(ClientNotFoundException.class);
        assertThat(read).isEmpty();
    }
}
