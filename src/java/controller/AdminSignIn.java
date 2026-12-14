package controller;

import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.User;
import java.io.IOException;
import java.util.Locale;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.PasswordUtil;
import model.RateLimiter;
import model.Util;
import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.criterion.Restrictions;

/**
 * POST {email, password}  → real admin sign-in.
 * POST {demo: true}       → read-only demo session (only when DEMO_MODE=true).
 * GET                     → {demo: boolean} so the sign-in page knows whether to show the demo button.
 */
@WebServlet(name = "AdminSignIn", urlPatterns = {"/AdminSignIn"})
public class AdminSignIn extends HttpServlet {

    private static final int MAX_ATTEMPTS_IP = 5;
    private static final int MAX_ATTEMPTS_EMAIL = 10;     // stops one account being attacked from many IPs
    private static final long WINDOW_MS = 15 * 60 * 1000L;

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        JsonObject r = new JsonObject();
        r.addProperty("demo", Api.demoEnabled());
        Api.json(response, r);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        JsonObject r = new JsonObject();
        r.addProperty("status", false);

        if (!Api.isAjax(request)) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            r.addProperty("message", "Forbidden");
            Api.json(response, r);
            return;
        }

        String ip = Api.clientIp(request);
        JsonObject body = Api.readBody(request);

        if (body.has("demo") && body.get("demo").isJsonPrimitive() && body.get("demo").getAsBoolean()) {
            demoSignIn(request, response, ip);
            return;
        }

        String ipKey = "signin:" + ip;
        if (!RateLimiter.allow(ipKey, MAX_ATTEMPTS_IP, WINDOW_MS)) {
            Api.tooMany(response, "Too many attempts. Try again in 15 minutes.");
            return;
        }

        String email = Api.str(body, "email", 100).toLowerCase(Locale.ROOT);
        String password = body.has("password") && !body.get("password").isJsonNull()
                ? body.get("password").getAsString() : "";
        String emailKey = "signin-email:" + email;

        if (email.isEmpty()) {
            r.addProperty("message", "Admin email field cannot be empty");
        } else if (!Util.isEmailValid(email)) {
            r.addProperty("message", "Invalid email address");
        } else if (password.isEmpty()) {
            r.addProperty("message", "Admin password field cannot be empty");
        } else if (!RateLimiter.allow(emailKey, MAX_ATTEMPTS_EMAIL, WINDOW_MS)) {
            Api.tooMany(response, "Too many attempts for this account. Try again in 15 minutes.");
            return;
        } else {
            Session s = HibernateUtil.getSessionFactory().openSession();
            Transaction tx = null;
            try {
                User user = (User) s.createCriteria(User.class)
                        .add(Restrictions.eq("email", email))
                        .uniqueResult();

                if (user == null || !PasswordUtil.verify(password, user.getPassword())) {
                    r.addProperty("message", "Invalid credentials");
                } else if (!"verified".equals(user.getVerification())) {
                    r.addProperty("message", "This account is not verified yet.");
                } else {
                    tx = s.beginTransaction();
                    if (!PasswordUtil.isHashed(user.getPassword())) {
                        // one-time upgrade of a legacy plain-text password
                        user.setPassword(PasswordUtil.hash(password));
                        s.update(user);
                    }
                    Api.log(s, "admin", "Admin signed in");
                    tx.commit();

                    startSession(request, user.getId(), false, Api.ADMIN_SESSION_SECONDS);

                    RateLimiter.reset(ipKey);
                    RateLimiter.reset(emailKey);
                    r.addProperty("status", true);
                    r.addProperty("message", "Login Success");
                }
            } catch (Exception e) {
                if (tx != null && tx.isActive()) {
                    tx.rollback();
                }
                log("Sign-in failed", e);
                r.addProperty("message", "Sign in failed. Please try again.");
            } finally {
                s.close();
            }
        }

        Api.json(response, r);
    }

    private void demoSignIn(HttpServletRequest request, HttpServletResponse response, String ip) throws IOException {
        JsonObject r = new JsonObject();
        r.addProperty("status", false);
        if (!Api.demoEnabled()) {
            r.addProperty("message", "The demo is not available right now.");
            Api.json(response, r);
            return;
        }
        if (!RateLimiter.allow("demo:" + ip, 20, WINDOW_MS)) {
            Api.tooMany(response, "Too many demo sessions. Try again later.");
            return;
        }
        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tx = s.beginTransaction();
        try {
            Api.log(s, "admin", "Someone opened the read-only admin demo");
            tx.commit();
        } catch (Exception e) {
            tx.rollback();
            log("Demo log failed", e);
        } finally {
            s.close();
        }
        startSession(request, 0, true, Api.DEMO_SESSION_SECONDS);
        r.addProperty("status", true);
        r.addProperty("demo", true);
        r.addProperty("message", "Demo session started");
        Api.json(response, r);
    }

    /** New session id after login (prevents session fixation). */
    private static void startSession(HttpServletRequest request, int userId, boolean demo, int seconds) {
        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        HttpSession ses = request.getSession(true);
        ses.setAttribute("user", userId);
        ses.setAttribute("demo", demo);
        ses.setMaxInactiveInterval(seconds);
    }
}
