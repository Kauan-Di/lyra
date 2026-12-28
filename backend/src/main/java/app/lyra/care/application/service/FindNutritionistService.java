package app.lyra.care.application.service;

import app.lyra.care.application.port.in.FindNutritionistUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.CareLink;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import app.lyra.shared.domain.UserId;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class FindNutritionistService implements FindNutritionistUseCase {

    private final CareRepository careRepository;
    private final ProfessionalProfileRepository profiles;
    private final GetCurrentUserUseCase users;

    @Override
    public Optional<MyNutritionist> findNutritionist(UserId clientId) {
        return careRepository.findLinks(clientId).stream()
                .filter(link -> link.isActive() && link.clientId().equals(clientId))
                .findFirst()
                .map(this::nutritionistOf);
    }

    private MyNutritionist nutritionistOf(CareLink link) {
        ProfessionalProfile profile = profiles.find(link.nutritionistId())
                .orElseThrow(() -> new IllegalStateException("Active link without a professional profile: " + link.id()));
        String name = users.getUser(link.nutritionistId()).getName();
        return new MyNutritionist(link.id(), name, profile.crn(), profile.crnRegion(), link.acceptedAt());
    }
}
