package app.lyra.care.domain;

import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CareInviteTest {

    private static final Instant NOW = Instant.parse("2026-12-28T12:00:00Z");

    @Test
    void keepsOnlyTheHashOfARandomCode() {
        String code = CareInvite.newCode();
        CareInvite invite = CareInvite.create(code, UserId.random(), NOW);

        assertThat(code).hasSizeGreaterThan(40).isNotEqualTo(CareInvite.newCode());
        assertThat(invite.codeHash()).isEqualTo(CareInvite.hashOf(code)).hasSize(64).doesNotContain(code);
    }

    @Test
    void isOpenForSevenDaysAndUntilItIsUsed() {
        UserId nutritionist = UserId.random();
        CareInvite invite = CareInvite.create("code", nutritionist, NOW);

        assertThat(invite.isOpen(NOW.plusSeconds(7 * 86400 - 1))).isTrue();
        assertThat(invite.isOpen(NOW.plusSeconds(7 * 86400))).isFalse();
        assertThat(new CareInvite(invite.codeHash(), nutritionist, invite.expiresAt(), NOW).isOpen(NOW)).isFalse();
    }

    @Test
    void refusesAnEmptyCode() {
        for (String code : new String[] {null, "", "  "}) {
            assertThatThrownBy(() -> CareInvite.hashOf(code)).isInstanceOf(InvalidInputException.class);
        }
    }

    @Test
    void aLinkIsActiveUntilItEndsAndNeverWithOneself() {
        UserId user = UserId.random();

        assertThat(CareLink.start(user, UserId.random(), NOW).isActive()).isTrue();
        assertThat(new CareLink(UUID.randomUUID(), user, UserId.random(), NOW, NOW).isActive()).isFalse();
        assertThatThrownBy(() -> CareLink.start(user, user, NOW)).isInstanceOf(InvalidInputException.class);
    }
}
