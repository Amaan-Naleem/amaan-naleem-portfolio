package controller;

import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.User;
import java.io.IOException;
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

@WebServlet(name = "AdminSignIn", urlPatterns = {"/AdminSignIn"})
public class AdminSignIn extends HttpServlet {

    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_MS = 15 * 60 * 1000L;

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        JsonObject r = new JsonObject();
        r.addProperty("status", false);

        String ip = Api.clientIp(request);
        String limitKey = "signin:" + ip;
        if (!RateLimiter.allow(limitKey, MAX_ATTEMPTS, WINDOW_MS)) {
            Api.tooMany(response, "Too many attempts. Try again in 15 minutes.");
            return;
        }

        JsonObject body = Api.readBody(request);
        String email = Api.str(body, "email", 100);
        String password = body.has("password") && !body.get("password").isJsonNull()
                ? body.get("password").getAsString() : "";

        if (email.isEmpty()) {
            r.addProperty("message", "Admin email field cannot be empty");
        } else if (!Util.isEmailValid(email)) {
            r.addProperty("message", "Invalid email address");
        } else if (password.isEmpty()) {
            r.addProperty("message", "Admin password field cannot be empty");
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

                    // new session id after login (prevents session fixation)
                    HttpSession old = request.getSession(false);
                    if (old != null) {
                        old.invalidate();
                    }
                    HttpSession ses = request.getSession(true);
                    ses.setAttribute("user", user.getId());
                    ses.setMaxInactiveInterval(Api.ADMIN_SESSION_SECONDS);

                    RateLimiter.reset(limitKey);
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
}