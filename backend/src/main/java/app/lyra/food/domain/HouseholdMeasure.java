package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public record HouseholdMeasure(UUID id, UUID foodId, Measure measure, boolean own) {

    private static final List<String> DEFAULT_NAMES = List.of("unidade", "fatia", "lata", "garrafa");
    private static final BigDecimal TWO = BigDecimal.valueOf(2);

    public HouseholdMeasure {
        if (id == null || foodId == null || measure == null) {
            throw new InvalidInputException("A household measure needs an id, a food and a value");
        }
    }

    public static HouseholdMeasure create(UUID foodId, Measure measure) {
        return new HouseholdMeasure(UUID.randomUUID(), foodId, measure, true);
    }

    public static List<HouseholdMeasure> preferOwn(List<HouseholdMeasure> measures) {
        return measures.stream()
                .filter(measure -> measure.own() || measures.stream().noneMatch(other -> other.replaces(measure)))
                .toList();
    }

    private boolean replaces(HouseholdMeasure seeded) {
        return own && foodId.equals(seeded.foodId) && measure.hasName(seeded.measure.name());
    }

    public static Optional<Measure> defaultFor(List<HouseholdMeasure> measures, BigDecimal amount) {
        return DEFAULT_NAMES.stream()
                .flatMap(name -> named(measures, name).stream())
                .findFirst()
                .filter(measure -> fitsInHalves(amount, measure));
    }

    private static boolean fitsInHalves(BigDecimal amount, Measure measure) {
        BigDecimal doubled = amount.multiply(TWO);
        return doubled.compareTo(measure.amount()) >= 0 && doubled.remainder(measure.amount()).signum() == 0;
    }

    public static Optional<Measure> ownNamed(List<HouseholdMeasure> measures, String name) {
        return named(measures.stream().filter(HouseholdMeasure::own).toList(), name);
    }

    public static Optional<Measure> named(List<HouseholdMeasure> measures, String name) {
        return measures.stream().map(HouseholdMeasure::measure).filter(measure -> measure.hasName(name)).findFirst();
    }

    public static Measure required(List<HouseholdMeasure> measures, List<Measure> kept, Food food, String name) {
        return named(measures, name)
                .or(() -> kept.stream().filter(measure -> measure.hasName(name)).findFirst())
                .orElseThrow(() -> new InvalidInputException(food.getName() + " has no measure named " + name));
    }
}
