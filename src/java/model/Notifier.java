package model;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Emails the owner when a contact message arrives, through the Resend HTTP API
 * (no extra jar). Does nothing unless RESEND_API_KEY and NOTIFY_EMAIL are set.
 * Runs in the background so the visitor never waits for the email.
 */
public final class Notifier {

    private static final Logger LOG = Logger.getLogger(Notifier.class.getName());
    private static final ExecutorService POOL = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "notifier");
        t.setDaemon(true);
        return t;
    });

    private Notifier() {}

    public static void newMessage(String name, String email, String subject, String body) {
        final String key = env("RESEND_API_KEY");
        final String to = env("NOTIFY_EMAIL");
        if (key == null || to == null) {
            return;
        }
        final String from = env("NOTIFY_FROM") == null ? "Portfolio <onboarding@resend.dev>" : env("NOTIFY_FROM");
        POOL.submit(() -> send(key, from, to, name, email, subject, body));
    }

    private static void send(String key, String from, String to, String name, String email, String subject, String body) {
        HttpURLConnection c = null;
        try {
            JsonObject mail = new JsonObject();
            mail.addProperty("from", from);
            JsonArray toList = new JsonArray();
            toList.add(to);
            mail.add("to", toList);
            mail.addProperty("reply_to", email);
            mail.addProperty("subject", "Portfolio message from " + name + (subject.isEmpty() ? "" : " — " + subject));
            mail.addProperty("text", "From: " + name + " <" + email + ">\n"
                    + (subject.isEmpty() ? "" : "Subject: " + subject + "\n")
                    + "\n" + body + "\n\n— Sent from your portfolio contact form");

            byte[] payload = mail.toString().getBytes(StandardCharsets.UTF_8);
            c = (HttpURLConnection) new URL("https://api.resend.com/emails").openConnection();
            c.setRequestMethod("POST");
            c.setConnectTimeout(8000);
            c.setReadTimeout(10000);
            c.setDoOutput(true);
            c.setRequestProperty("Authorization", "Bearer " + key);
            c.setRequestProperty("Content-Type", "application/json");
            try (OutputStream os = c.getOutputStream()) {
                os.write(payload);
            }
            int code = c.getResponseCode();
            if (code >= 300) {
                LOG.warning("Notification email failed: HTTP " + code);
            }
        } catch (Exception e) {
            LOG.log(Level.WARNING, "Notification email failed", e);
        } finally {
            if (c != null) {
                c.disconnect();
            }
        }
    }

    private static String env(String k) {
        String v = System.getenv(k);
        if (v == null || v.isEmpty()) {
            v = System.getProperty(k);
        }
        return v == null || v.trim().isEmpty() ? null : v.trim();
    }
}
