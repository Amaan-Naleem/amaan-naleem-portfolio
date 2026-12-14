package controller;

import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.SiteData;
import java.io.IOException;
import java.util.Date;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;
import org.hibernate.Transaction;

/** Admin only: read / save the full content JSON. */
@WebServlet(name = "AdminSite", urlPatterns = {"/api/admin/site"})
public class AdminSite extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        if (!Api.requireAdmin(req, res)) {
            return;
        }
        String content = "{}";
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            SiteData d = (SiteData) s.get(SiteData.class, 1);
            if (d != null && d.getContent() != null) {
                content = d.getContent();
            }
        } finally {
            s.close();
        }
        Api.json(res, content);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        if (!Api.requireAdmin(req, res)) {
            return;
        }
        JsonObject body = Api.readBody(req);
        JsonObject r = new JsonObject();
        r.addProperty("status", false);
        if (body.entrySet().isEmpty()) {
            r.addProperty("message", "Empty or too large payload — server could not read it");
            Api.json(res, r);
            return;
        }
        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tx = s.beginTransaction();
        try {
            SiteData d = (SiteData) s.get(SiteData.class, 1);
            if (d == null) {
                d = new SiteData();
                d.setId(1);
                d.setContent(Api.GSON.toJson(body));
                d.setUpdatedAt(new Date());
                s.save(d);          // first save = INSERT (saveOrUpdate would try an UPDATE and fail)
            } else {
                d.setContent(Api.GSON.toJson(body));
                d.setUpdatedAt(new Date());
                s.update(d);
            }
            tx.commit();
            r.addProperty("status", true);
        } catch (Exception e) {
            tx.rollback();
            log("Request failed", e);
            Throwable root = e;
            while (root.getCause() != null && root.getCause() != root) { root = root.getCause(); }
            r.addProperty("message", "Could not save: " + root.getMessage());
        } finally {
            s.close();
        }
        Api.json(res, r);
    }
}