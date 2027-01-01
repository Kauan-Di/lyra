package app.lyra.diary.domain;

import app.lyra.shared.domain.NotFoundException;

public class MealOptionNotFoundException extends NotFoundException {

    public MealOptionNotFoundException(String mealName, String optionName) {
        super("The active plan has no option named " + optionName + " in the meal " + mealName);
    }
}
