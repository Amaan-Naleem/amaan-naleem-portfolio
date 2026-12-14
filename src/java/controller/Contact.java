package controller;

import com.google.gson.JsonObject;
import hibernate.ContactMessage;
import hibernate.HibernateUtil;
import hibernate.Visitor;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import model.Notifier;
import model.RateLimiter;
import model.Util;
import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.criterion.Restrictions;

/** Public: the contact form. Saved for real and shown in the admin Messages page. */
@WebServlet(name = "Contact", urlPatterns = {"/api/contact"})
public class Contact extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        JsonObject b = Api.readBody(req);
        JsonObject r = new JsonObject();
        r.addProperty("status", false);

        String name = Api.str(b, "name", 100);
        String email = Api.str(b, "email", 100);
        String subject = Api.str(b, "subject", 150);
        String message = Api.str(b, "message", 4000);
        String key = Api.str(b, "key", 64);
        String trap = Api.str(b, "website", 200);      // honeypot: real people never fill this hidden field

        if (!trap.isEmpty()) {
            r.addProperty("status", true);              // pretend success, store nothing
            Api.json(res, r);
            return;
        }
        if (!RateLimiter.allow("contact:" + Api.clientIp(req), 5, 10 * 60 * 1000L)) {
            Api.tooMany(res, "You've sent several messages already. Please try again a little later.");
            return;
        }

        if (name.isEmpty() || email.isEmpty() || message.isEmpty()) {
            r.addProperty("message", "Please fill in name, email and message.");
        } else if (!Util.isEmailValid(email)) {
            r.addProperty("message", "Please enter a valid email address.");
        } else {
            Session s = HibernateUtil.getSessionFactory().openSession();
            Transaction tx = s.beginTransaction();
            try {
                ContactMessage m = new ContactMessage();
                m.setName(name);
                m.setEmail(email);
                m.setSubject(subject);
                m.setBody(message);
                s.save(m);

                if (key.matches("^[A-Za-z0-9-]{8,64}$")) {
                    Visitor v = (Visitor) s.createCriteria(Visitor.class)
                            .add(Restrictions.eq("visitorKey", key)).uniqueResult();
                    if (v != null) {
                        v.setName(name);
                        v.setEmail(email);
                        s.update(v);
                    }
                }
                Api.log(s, "message", "New message from " + name + (subject.isEmpty() ? "" : " — " + subject));
                tx.commit();
                Notifier.newMessage(name, email, subject, message);   // email me (if configured)
                r.addProperty("status", true);
            } catch (Exception e) {
                tx.rollback();
                log("Contact save failed", e);
                r.addProperty("message", "Could not send your message. Please try again.");
            } finally {
                s.close();
            }
        }
        Api.json(res, r);
    }
}