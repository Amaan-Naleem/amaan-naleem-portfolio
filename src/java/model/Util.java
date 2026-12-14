package model;

/**
 *
 * @author Amaan Naleem
 */
public class Util {

    public static String generateCode() {
        int r = (int) (Math.random() * 1000000);
        return String.format("%06d", r);
    }

//    public static boolean isEmailValid(String email){
//        return email.matches("^[a-zA-Z0-9_!#$%&amp;'*+/=?`{|}~^.-]+@[a-zA-Z0-9.-]+$");
//    }
    public static boolean isEmailValid(String email) {
        return email.matches("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$");
    }

    public static boolean ispasswordValid(String password) {
        return password.matches("^.*(?=.{8,})(?=..*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=]).*$");
    }

    public static boolean isCodeValid(String Code) {
        return Code.matches("^\\d{4,6}$");
    }

    public static boolean isInteger(String value) {
        return value.matches("^\\d+$");

    }

    public static boolean isPosttalCode(String PostalCode) {
        return PostalCode.matches("^\\d{4,5}$");

    }

//
//    public static boolean isDouble(String text) {
//        return text.matches("^\\\\d+\\\\.\\\\d{1,2}$");
//    }
    public static boolean isDouble(String text) {
        return text.matches("^\\d+(\\.\\d{2})?$");
    }

    
 

}
