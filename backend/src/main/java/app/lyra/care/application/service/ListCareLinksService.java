package app.lyra.care.application.service;

import app.lyra.care.application.port.in.ListCareLinksUseCase;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class ListCareLinksService implements ListCareLinksUseCase {

    private final CareRepository careRepository;

    @Override
    public List<CareLink> listLinks(UserId userId) {
        return careRepository.findLinks(userId);
    }
}
