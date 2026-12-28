package app.lyra.care.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProfessionalProfileTest {

    @Test
    void keepsTheCrnWithoutSpacesAndWithTheSuffixInCapitals() {
        assertThat(new ProfessionalProfile(" 12345/p ", 3).crn()).isEqualTo("12345/P");
    }

    @Test
    void refusesACrnThatIsNotANumber() {
        for (String crn : new String[] {null, "", "abc", "123456789", "12/X"}) {
            assertThatThrownBy(() -> new ProfessionalProfile(crn, 3)).isInstanceOf(InvalidInputException.class);
        }
    }

    @Test
    void refusesARegionThatDoesNotExist() {
        for (int region : new int[] {0, 12}) {
            assertThatThrownBy(() -> new ProfessionalProfile("123", region)).isInstanceOf(InvalidInputException.class);
        }
    }
}
