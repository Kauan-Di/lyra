package app.lyra.care.adapter.in.web;

import app.lyra.care.domain.ProfessionalProfile;
import java.util.Optional;

record ProfessionalProfileResponse(ProfileJson profile) {

    static ProfessionalProfileResponse from(Optional<ProfessionalProfile> profile) {
        return new ProfessionalProfileResponse(profile.map(ProfileJson::from).orElse(null));
    }

    record ProfileJson(String crn, int crnRegion) {

        static ProfileJson from(ProfessionalProfile profile) {
            return new ProfileJson(profile.crn(), profile.crnRegion());
        }
    }
}
