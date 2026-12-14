package model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class PasswordUtilTest {

    @Test
    void hashHasExpectedFormat() {
        String h = PasswordUtil.hash("Secret#123");
        String[] parts = h.split("\\$");
        assertEquals(4, parts.length);
        assertEquals("pbkdf2", parts[0]);
        assertTrue(PasswordUtil.isHashed(h));
    }

    @Test
    void correctPasswordVerifies() {
        String h = PasswordUtil.hash("Secret#123");
        assertTrue(PasswordUtil.verify("Secret#123", h));
    }

    @Test
    void wrongPasswordFails() {
        String h = PasswordUtil.hash("Secret#123");
        assertFalse(PasswordUtil.verify("secret#123", h));
        assertFalse(PasswordUtil.verify("", h));
    }

    @Test
    void sameInputGivesDifferentHashes() {
        assertNotEquals(PasswordUtil.hash("same"), PasswordUtil.hash("same"));
    }

    @Test
    void legacyPlainTextStillVerifiesOnce() {
        assertFalse(PasswordUtil.isHashed("plain"));
        assertTrue(PasswordUtil.verify("plain", "plain"));
        assertFalse(PasswordUtil.verify("other", "plain"));
    }

    @Test
    void malformedOrMissingValuesFailSafely() {
        assertFalse(PasswordUtil.verify("x", "pbkdf2$abc"));
        assertFalse(PasswordUtil.verify("x", "pbkdf2$1$not-base64!$also-not"));
        assertFalse(PasswordUtil.verify(null, "anything"));
        assertFalse(PasswordUtil.verify("x", null));
    }
}
