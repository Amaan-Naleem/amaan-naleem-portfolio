package controller;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import hibernate.ActivityLog;
import hibernate.ContactMessage;
import hibernate.HibernateUtil;
import hibernate.Visitor;
import java.io.IOException;
import java.util.Date;
import java.util.List;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;
import org.hibernate.criterion.Order;
import org.hibernate.criterion.Restrictions;

/** Admin only: real visitors, messages, activity and counters. The admin page polls this. */
@WebServlet(name = "AdminLive", urlPatterns = {"/api/admin/live"})
public class AdminLive extends HttpServlet {

    private static final long ONLINE_MS = 90_000L;

    @Override
    @SuppressWarnings("unchecked")
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        if (!Api.requireAdmin(req, res)) {
            return;
        }
        JsonObject out = new JsonObject();
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            long now = System.currentTimeMillis();

            Number views = (Number) s.createQuery("select coalesce(sum(v.visits),0) from Visitor v").uniqueResult();
            Number visitors = (Number) s.createQuery("select count(v) from Visitor v").uniqueResult();
            Number online = (Number) s.createQuery("select count(v) from Visitor v where v.lastSeen > :t")
                    .setTimestamp("t", new Date(now - ONLINE_MS)).uniqueResult();
            Number msgs = (Number) s.createQuery("select count(m) from ContactMessage m").uniqueResult();
            Number unread = (Number) s.createQuery("select count(m) from ContactMessage m where m.read = false").uniqueResult();

            JsonObject stats = new JsonObject();
            stats.addProperty("views", views == null ? 0L : views.longValue());
            stats.addProperty("visitors", visitors == null ? 0L : visitors.longValue());
            stats.addProperty("online", online == null ? 0L : online.longValue());
            stats.addProperty("messages", msgs == null ? 0L : msgs.longValue());
            stats.addProperty("unread", unread == null ? 0L : unread.longValue());
            out.add("stats", stats);
            out.addProperty("now", now);

            JsonArray va = new JsonArray();
            List<Visitor> vs = s.createCriteria(Visitor.class).addOrder(Order.desc("lastSeen")).setMaxResults(200).list();
            for (Visitor v : vs) {
                JsonObject o = new JsonObject();
                o.addProperty("id", v.getId());
                o.addProperty("name", v.getName() == null || v.getName().isEmpty() ? "Visitor #" + v.getId() : v.getName());
                o.addProperty("email", v.getEmail() == null ? "" : v.getEmail());
                o.addProperty("device", v.getDevice());
                o.addProperty("browser", v.getBrowser());
                o.addProperty("timezone", v.getTimezone() == null ? "" : v.getTimezone());
                o.addProperty("referrer", v.getReferrer() == null ? "" : v.getReferrer());
                o.addProperty("visits", v.getVisits());
                o.addProperty("firstSeen", v.getFirstSeen().getTime());
                o.addProperty("lastSeen", v.getLastSeen().getTime());
                o.addProperty("online", now - v.getLastSeen().getTime() < ONLINE_MS);
                va.add(o);
            }
            out.add("visitors", va);

            JsonArray ma = new JsonArray();
            List<ContactMessage> ms = s.createCriteria(ContactMessage.class).addOrder(Order.desc("createdAt")).setMaxResults(200).list();
            for (ContactMessage m : ms) {
                JsonObject o = new JsonObject();
                o.addProperty("id", m.getId());
                o.addProperty("from", m.getName());
                o.addProperty("email", m.getEmail());
                o.addProperty("subject", m.getSubject() == null ? "" : m.getSubject());
                o.addProperty("body", m.getBody());
                o.addProperty("read", m.isRead());
                o.addProperty("ts", m.getCreatedAt().getTime());
                ma.add(o);
            }
            out.add("messages", ma);

            JsonArray aa = new JsonArray();
            List<ActivityLog> as = s.createCriteria(ActivityLog.class).addOrder(Order.desc("createdAt")).addOrder(Order.desc("id")).setMaxResults(100).list();
            for (ActivityLog a : as) {
                JsonObject o = new JsonObject();
                o.addProperty("id", a.getId());
                o.addProperty("type", a.getType());
                o.addProperty("msg", a.getMessage());
                o.addProperty("ts", a.getCreatedAt().getTime());
                aa.add(o);
            }
            out.add("activity", aa);
        } finally {
            s.close();
        }
        Api.json(res, out);
    }
}
