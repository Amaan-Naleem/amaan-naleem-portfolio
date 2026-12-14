package hibernate;

import java.io.Serializable;
import java.util.Date;
import javax.persistence.*;

/** A real person/browser that opened the public portfolio. */
@Entity
@Table(name = "visitor")
public class Visitor implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private int id;

    @Column(name = "visitor_key", length = 64, nullable = false, unique = true)
    private String visitorKey;

    @Column(name = "name", length = 100)
    private String name;

    @Column(name = "email", length = 100)
    private String email;

    @Column(name = "device", length = 40)
    private String device;

    @Column(name = "browser", length = 40)
    private String browser;

    @Column(name = "timezone", length = 60)
    private String timezone;

    @Column(name = "referrer", length = 255)
    private String referrer;

    @Column(name = "visits", nullable = false)
    private int visits = 0;

    @Temporal(TemporalType.TIMESTAMP)
    @Column(name = "first_seen", nullable = false)
    private Date firstSeen = new Date();

    @Temporal(TemporalType.TIMESTAMP)
    @Column(name = "last_seen", nullable = false)
    private Date lastSeen = new Date();

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getVisitorKey() { return visitorKey; }
    public void setVisitorKey(String visitorKey) { this.visitorKey = visitorKey; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getDevice() { return device; }
    public void setDevice(String device) { this.device = device; }
    public String getBrowser() { return browser; }
    public void setBrowser(String browser) { this.browser = browser; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public String getReferrer() { return referrer; }
    public void setReferrer(String referrer) { this.referrer = referrer; }
    public int getVisits() { return visits; }
    public void setVisits(int visits) { this.visits = visits; }
    public Date getFirstSeen() { return firstSeen; }
    public void setFirstSeen(Date firstSeen) { this.firstSeen = firstSeen; }
    public Date getLastSeen() { return lastSeen; }
    public void setLastSeen(Date lastSeen) { this.lastSeen = lastSeen; }
}
