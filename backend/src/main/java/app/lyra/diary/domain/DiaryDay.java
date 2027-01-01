package app.lyra.diary.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

public record DiaryDay(LocalDate date, List<DiaryEntry> entries, Optional<Macros> targets, Map<Integer, PlanSlot> planSlots,
                       List<PlanMeal> planMeals) {

    public DiaryDay {
        if (date == null || entries == null || targets == null || planSlots == null || planMeals == null) {
            throw new InvalidInputException("date and entries are required");
        }
        if (entries.stream().anyMatch(entry -> !entry.getDate().equals(date))) {
            throw new InvalidInputException("Every entry must be from " + date);
        }
        entries = List.copyOf(entries);
        planSlots = Map.copyOf(planSlots);
        planMeals = List.copyOf(planMeals);
    }

    public DiaryDay(LocalDate date, List<DiaryEntry> entries, Optional<Macros> targets) {
        this(date, entries, targets, Map.of(), List.of());
    }

    public DiaryDay(LocalDate date, List<DiaryEntry> entries) {
        this(date, entries, Optional.empty());
    }

    public static List<DiaryDay> byDate(List<DiaryEntry> entries) {
        Map<LocalDate, List<DiaryEntry>> byDate = new TreeMap<>();
        for (DiaryEntry entry : entries) {
            byDate.computeIfAbsent(entry.getDate(), date -> new ArrayList<>()).add(entry);
        }
        return byDate.entrySet().stream().map(day -> new DiaryDay(day.getKey(), day.getValue())).toList();
    }

    public List<Alternative> alternativesOf(DiaryEntry entry) {
        Optional<Planned> planned = entry.getPlanned();
        if (planned.isEmpty()) {
            return List.of();
        }
        PlanSlot slot = planSlots.get(planned.get().slot());
        if (slot == null || !slot.foodId().equals(planned.get().foodId())) {
            return List.of();
        }
        return slot.alternatives();
    }

    public List<Meal> meals() {
        Map<String, List<DiaryEntry>> byName = new LinkedHashMap<>();
        for (PlanMeal planMeal : planMeals) {
            byName.put(planMeal.name(), new ArrayList<>());
        }
        for (DiaryEntry entry : plannedFirst()) {
            byName.computeIfAbsent(entry.getMealName(), name -> new ArrayList<>()).add(entry);
        }
        return byName.entrySet().stream()
                .filter(meal -> !meal.getValue().isEmpty())
                .map(meal -> mealOf(meal.getKey(), meal.getValue()))
                .toList();
    }

    private List<DiaryEntry> plannedFirst() {
        return entries.stream().sorted(Comparator.comparing(entry -> entry.getPlanned().isEmpty())).toList();
    }

    private Meal mealOf(String name, List<DiaryEntry> mealEntries) {
        return planMeals.stream()
                .filter(planMeal -> planMeal.name().equals(name))
                .findFirst()
                .map(planMeal -> new Meal(name, mealEntries, planMeal.notes(), planMeal.options(), selectedOptionOf(planMeal)))
                .orElseGet(() -> new Meal(name, mealEntries, null, List.of(), null));
    }

    private String selectedOptionOf(PlanMeal planMeal) {
        return entries.stream()
                .filter(entry -> entry.cameFromMeal(planMeal.name()))
                .flatMap(entry -> entry.getPlanned().stream())
                .map(Planned::optionName)
                .filter(option -> option != null && planMeal.options().contains(option))
                .findFirst()
                .orElse(null);
    }

    public Macros total() {
        return DiaryEntry.totalOf(entries);
    }

    public Macros eatenTotal() {
        return DiaryEntry.eatenTotalOf(entries);
    }

    public Macros plannedTotal() {
        return DiaryEntry.plannedTotalOf(entries);
    }

    public Macros differenceFromPlan() {
        return total().minus(plannedTotal());
    }

    public Optional<Macros> differenceFromTargets() {
        return targets.map(goal -> total().minus(goal));
    }

    public boolean hasPlan() {
        return entries.stream().anyMatch(entry -> entry.getPlanned().isPresent());
    }

    public DayStatus status() {
        List<DiaryEntry> counted = entries.stream().filter(entry -> entry.origin() != Origin.SKIPPED).toList();
        long eaten = counted.stream().filter(DiaryEntry::isEaten).count();
        if (eaten == 0) {
            return DayStatus.NOT_MARKED;
        }
        return eaten == counted.size() ? DayStatus.COMPLETE : DayStatus.PARTIAL;
    }

    public record Meal(String name, List<DiaryEntry> entries, String notes, List<String> options, String selectedOption) {

        public Meal {
            entries = List.copyOf(entries);
        }

        public Macros total() {
            return DiaryEntry.totalOf(entries);
        }

        public Macros eatenTotal() {
            return DiaryEntry.eatenTotalOf(entries);
        }

        public Macros plannedTotal() {
            return DiaryEntry.plannedTotalOf(entries);
        }

        public Macros differenceFromPlan() {
            return total().minus(plannedTotal());
        }
    }
}
