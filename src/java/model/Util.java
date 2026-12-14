package model;

/**
 * Input validation helpers.
 *
 * @author Amaan Naleem
 */
public final class Util {

    private static final String EMAIL = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$";

    private Util() {}

    public static boolean isEmailValid(String email) {
        return email != null && email.length() <= 254 && email.matches(EMAIL);
    }
}
