package model;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class UtilTest {

    @Test
    void acceptsNormalAddresses() {
        assertTrue(Util.isEmailValid("amaan@example.com"));
        assertTrue(Util.isEmailValid("first.last+tag@sub.domain.lk"));
    }

    @Test
    void rejectsBadAddresses() {
        assertFalse(Util.isEmailValid(null));
        assertFalse(Util.isEmailValid(""));
        assertFalse(Util.isEmailValid("no-at-sign.com"));
        assertFalse(Util.isEmailValid("a@b"));
        assertFalse(Util.isEmailValid("a b@c.com"));
    }
}
