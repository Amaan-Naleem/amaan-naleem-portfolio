package controller;

import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.Visitor;
import java.io.IOException;
import java.util.Date;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Criteria;
import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.criterion.Restrictions;
import model.RateLimiter;

/** Public: records real visits ("visit") and keeps "online now" fresh ("ping"). */
@WebServlet(name = "Track", urlPatterns = {"/api/track"})
public class Track extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        JsonObject body = Api.readBody(req);
        JsonObject r = new JsonObject();
        r.addProperty("status", true);

        String key = Api.str(body, "key", 64);
        String type = Api.str(body, "type", 10);

        // ignore the admin browsing their own site, and malformed keys
        if (Api.isAdmin(req) || !key.matches("^[A-Za-z0-9-]{8,64}$")) {
            Api.json(res, r);
            return;
        }

        String ip = Api.clientIp(req);
        if (!RateLimiter.allow("track:" + ip, 60, 60_000L)) {
            Api.json(res, r);
            return;
        }

        String ua = req.getHeader("User-Agent");
        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tx = s.beginTransaction();
        try {
            Visitor v = (Visitor) s.createCriteria(Visitor.class)
                    .add(Restrictions.eq("visitorKey", key)).uniqueResult();
            boolean isNew = false;
            if (v == null) {
                // cap how many new visitor rows one IP can create (stops table flooding)
                if (!RateLimiter.allow("newvisitor:" + ip, 10, 3_600_000L)) {
                    tx.rollback();
                    s.close();
                    Api.json(res, r);
                    return;
                }
                v = new Visitor();
                v.setVisitorKey(key);
                isNew = true;
            }
            v.setDevice(device(ua));
            v.setBrowser(browser(ua));
            String tz = Api.str(body, "tz", 60);
            if (!tz.isEmpty()) {
                v.setTimezone(tz);
            }
            v.setLastSeen(new Date());

            if ("visit".equals(type)) {
                v.setVisits(v.getVisits() + 1);
                String ref = Api.str(body, "ref", 255);
                if (!ref.isEmpty()) {
                    v.setReferrer(ref);
                }
                s.saveOrUpdate(v);
                s.flush();
                String who = label(v);
                Api.log(s, "visit", isNew
                        ? "New visitor " + who + " opened the portfolio (" + v.getBrowser() + " · " + v.getDevice() + ")"
                        : who + " came back (visit #" + v.getVisits() + ")");
            } else {
                if (isNew) {
                    v.setVisits(1);
                }
                s.saveOrUpdate(v);
            }
            tx.commit();
        } catch (Exception e) {
            tx.rollback();
            log("Track failed", e);
        } finally {
            if (s.isOpen()) {
                s.close();
            }
        }
        Api.json(res, r);
    }

    static String label(Visitor v) {
        if (v.getName() != null && !v.getName().isEmpty()) {
            return v.getName();
        }
        return "Visitor #" + v.getId();
    }

    static String device(String ua) {
        if (ua == null) return "Unknown";
        String u = ua.toLowerCase();
        if (u.contains("ipad") || u.contains("tablet")) return "Tablet";
        if (u.contains("mobi") || u.contains("iphone") || u.contains("android")) return "Mobile";
        return "Desktop";
    }

    static String browser(String ua) {
        if (ua == null) return "Unknown";
        if (ua.contains("Edg/")) return "Edge";
        if (ua.contains("OPR/") || ua.contains("Opera")) return "Opera";
        if (ua.contains("Firefox/")) return "Firefox";
        if (ua.contains("Chrome/")) return "Chrome";
        if (ua.contains("Safari/")) return "Safari";
        return "Other";
    }
}