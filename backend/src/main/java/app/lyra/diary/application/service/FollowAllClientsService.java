package app.lyra.diary.application.service;

import app.lyra.care.application.port.in.ListCareLinksUseCase;
import app.lyra.care.domain.CareLink;
import app.lyra.diary.application.port.in.FollowAllClientsUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.DiarySummary;
import app.lyra.diary.domain.FollowUp;
import app.lyra.shared.domain.AppCalendar;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
class FollowAllClientsService implements FollowAllClientsUseCase {

    private static final int DAYS = 7;

    private final ListCareLinksUseCase careLinks;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    public List<ClientFollowUp> followAll(UserId nutritionistId) {
        List<CareLink> links = careLinks.listLinks(nutritionistId).stream()
                .filter(link -> link.isFollowedBy(nutritionistId))
                .toList();
        List<UserId> clients = links.stream().map(CareLink::clientId).toList();
        LocalDate today = AppCalendar.today();
        LocalDate from = today.minusDays(DAYS);
        LocalDate to = today.minusDays(1);
        Map<UserId, List<DiaryEntry>> entries = diaryEntryRepository.findBetweenByUser(clients, from, to);
        Map<UserId, LocalDate> lastDates = diaryEntryRepository.findLastAnsweredDates(clients, today);

        List<ClientFollowUp> followUps = new ArrayList<>();
        for (CareLink link : links) {
            UserId client = link.clientId();
            LocalDate since = AppCalendar.dateOf(link.acceptedAt());
            DiarySummary week = new DiarySummary(from, to, DiaryDay.byDate(entries.getOrDefault(client, List.of())));
            Optional<LocalDate> lastDate = Optional.ofNullable(lastDates.get(client)).filter(date -> !date.isBefore(since));
            followUps.add(new ClientFollowUp(client, FollowUp.of(since, today, week), lastDate));
        }
        return followUps;
    }
}
