package hibernate;

import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

/**
 * Builds the SessionFactory. Connection details come from the environment:
 *
 *   DB_URL, DB_USER, DB_PASSWORD   full JDBC URL (local, or any host)
 *   or
 *   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD   (hosted, e.g. TiDB Cloud on port 4000)
 *   DB_SSL_MODE   DISABLED | REQUIRED | VERIFY_IDENTITY   (default VERIFY_IDENTITY for DB_HOST)
 *
 * DB_SCHEMA   validate | update | none   (Hibernate schema handling, default update)
 *
 * The old Railway names (MYSQLHOST, MYSQLPORT, MYSQLDATABASE, MYSQLUSER, MYSQLPASSWORD) still work.
 */
public class HibernateUtil {

    private static final SessionFactory sessionFactory;

    static {
        try {
            Configuration cfg = new Configuration();
            cfg.configure("hibernate.cfg.xml");

            String url = env("DB_URL");
            String user = first(env("DB_USER"), env("MYSQLUSER"));
            String pass = first(env("DB_PASSWORD"), env("MYSQLPASSWORD"));

            String host = first(env("DB_HOST"), env("MYSQLHOST"));
            if (url == null && host != null) {
                String port = first(first(env("DB_PORT"), env("MYSQLPORT")), "3306");
                String db = first(first(env("DB_NAME"), env("MYSQLDATABASE")), "amaan_naleem");
                // hosted databases (TiDB Cloud requires it) are reached over TLS
                String ssl = first(env("DB_SSL_MODE"), "VERIFY_IDENTITY");
                url = "jdbc:mysql://" + host + ":" + port + "/" + db
                        + "?sslMode=" + ssl
                        + "&characterEncoding=UTF-8&connectionTimeZone=UTC";
            }

            // DB_SCHEMA=validate in production once the tables exist (default "update" creates them on first run)
            String schema = env("DB_SCHEMA");
            if (schema != null && schema.matches("^(validate|update|none)$")) {
                cfg.setProperty("hibernate.hbm2ddl.auto", schema);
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

    private static String first(String a, String b) {
        return a != null ? a : b;
    }

    public static SessionFactory getSessionFactory() {
        return sessionFactory;
    }

    public static void shutdown() {
        getSessionFactory().close();
    }
}