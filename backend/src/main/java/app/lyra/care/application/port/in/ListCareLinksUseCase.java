package app.lyra.care.application.port.in;

import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.util.List;

public interface ListCareLinksUseCase {

    List<CareLink> listLinks(UserId userId);
}
