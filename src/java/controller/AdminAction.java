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
import org.hibernate.Session;
import org.hibernate.Transaction;

/** Admin only: small write actions (message read/delete, remove visitor, log entries). */
@WebServlet(name = "AdminAction", urlPatterns = {"/api/admin/action"})
public class AdminAction extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        if (!Api.requireAdmin(req, res)) {
            return;
        }
        JsonObject b = Api.readBody(req);
        String action = Api.str(b, "action", 30);
        int id = 0;
        try {
            if (b.has("id") && !b.get("id").isJsonNull()) {
                id = b.get("id").getAsInt();
            }
        } catch (RuntimeException e) {
            id = 0;                                  // malformed id: treated as "not found"
        }

        JsonObject r = new JsonObject();
        r.addProperty("status", false);

        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tx = s.beginTransaction();
        try {
            switch (action) {
                case "msg-read":
                case "msg-unread": {
                    ContactMessage m = (ContactMessage) s.get(ContactMessage.class, id);
                    if (m != null) {
                        m.setRead("msg-read".equals(action));
                        s.update(m);
                    }
                    break;
                }
                case "msg-delete": {
                    ContactMessage m = (ContactMessage) s.get(ContactMessage.class, id);
                    if (m != null) {
                        s.delete(m);
                    }
                    break;
                }
                case "visitor-delete": {
                    Visitor v = (Visitor) s.get(Visitor.class, id);
                    if (v != null) {
                        s.delete(v);
                    }
                    break;
                }
                case "log": {
                    String type = Api.str(b, "type", 20);
                    String msg = Api.str(b, "msg", 500);
                    if (!msg.isEmpty()) {
                        Api.log(s, type.isEmpty() ? "admin" : type, msg);
                    }
                    break;
                }
                case "log-clear":
                    s.createQuery("delete from ActivityLog").executeUpdate();
                    break;
                default:
                    tx.rollback();
                    r.addProperty("message", "Unknown action");
                    Api.json(res, r);
                    s.close();
                    return;
            }
            tx.commit();
            r.addProperty("status", true);
        } catch (Exception e) {
            tx.rollback();
            log("Request failed", e);
            r.addProperty("message", "Action failed");
        } finally {
            if (s.isOpen()) {
                s.close();
            }
        }
        Api.json(res, r);
    }
}