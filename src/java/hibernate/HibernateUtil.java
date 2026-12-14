package hibernate;

import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

public class HibernateUtil {

    private static final SessionFactory sessionFactory;

    static {
        try {
            Configuration cfg = new Configuration();
            cfg.configure("hibernate.cfg.xml");

            String url, user, pass;
            String host = env("MYSQLHOST");
            if (host != null) {
                // Railway / hosted MySQL
                String port = env("MYSQLPORT") == null ? "3306" : env("MYSQLPORT");
                url = "jdbc:mysql://" + host + ":" + port + "/" + env("MYSQLDATABASE")
                        + "?useSSL=false&allowPublicKeyRetrieval=true&characterEncoding=UTF-8";
                user = env("MYSQLUSER");
                pass = env("MYSQLPASSWORD");
            } else {
                // local development
                url = env("DB_URL");
                user = env("DB_USER");
                pass = env("DB_PASSWORD");
            }

            if (url != null) {
                cfg.setProperty("hibernate.connection.url", url);
            }
            if (user != null) {
                cfg.setProperty("hibernate.connection.username", user);
            }
            if (pass != null) {
                cfg.setProperty("hibernate.connection.password", pass);
            }

            sessionFactory = cfg.buildSessionFactory();
        } catch (Throwable ex) {
            System.err.println("SessionFactory creation failed: " + ex);
            throw new ExceptionInInitializerError(ex);
        }
    }

    private static String env(String key) {
        String v = System.getenv(key);
        if (v == null || v.isEmpty()) {
            v = System.getProperty(key);       // also allow -DDB_PASSWORD=... JVM options in GlassFish
        }
        return v == null || v.isEmpty() ? null : v;
    }

    public static SessionFactory getSessionFactory() {
        return sessionFactory;
    }

    public static void shutdown() {
        getSessionFactory().close();
    }
}