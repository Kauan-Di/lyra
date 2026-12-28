package app.lyra.care.domain;

import app.lyra.shared.domain.InvalidInputException;
import java.util.Locale;
import java.util.regex.Pattern;

public record ProfessionalProfile(String crn, int crnRegion) {

    private static final int LAST_REGION = 11;
    private static final Pattern CRN = Pattern.compile("\\d{1,8}(/P)?");

    public ProfessionalProfile {
        crn = crn == null ? "" : crn.trim().toUpperCase(Locale.ROOT);
        if (!CRN.matcher(crn).matches()) {
            throw new InvalidInputException("The CRN must be a number, with /P at the end when provisional");
        }
        if (crnRegion < 1 || crnRegion > LAST_REGION) {
            throw new InvalidInputException("The CRN region must be between 1 and " + LAST_REGION);
        }
    }
}
