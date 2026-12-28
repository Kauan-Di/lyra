package app.lyra.care.adapter.in.web;

import app.lyra.care.application.port.in.DeleteProfessionalProfileUseCase;
import app.lyra.care.application.port.in.FindProfessionalProfileUseCase;
import app.lyra.care.application.port.in.SaveProfessionalProfileUseCase;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.util.Optional;

@RestController
@RequestMapping("/api/me/professional")
@RequiredArgsConstructor
class ProfessionalProfileController {

    private final FindProfessionalProfileUseCase findProfile;
    private final SaveProfessionalProfileUseCase saveProfile;
    private final DeleteProfessionalProfileUseCase deleteProfile;

    @GetMapping
    ProfessionalProfileResponse find(UserId userId) {
        return ProfessionalProfileResponse.from(findProfile.findProfile(userId));
    }

    @PutMapping
    ProfessionalProfileResponse save(UserId userId, @RequestBody ProfessionalProfileRequest request) {
        if (request.crnRegion() == null) {
            throw new InvalidInputException("The CRN region is required");
        }
        return ProfessionalProfileResponse.from(Optional.of(saveProfile.saveProfile(userId, request.crn(), request.crnRegion())));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(UserId userId) {
        deleteProfile.deleteProfile(userId);
    }
}
