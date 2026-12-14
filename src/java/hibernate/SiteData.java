package hibernate;

import java.io.Serializable;
import java.util.Date;
import javax.persistence.*;

/** Single-row table: the whole admin content (projects, skills, settings...) as JSON. */
@Entity
@Table(name = "site_data")
public class SiteData implements Serializable {

    @Id
    @Column(name = "id")
    private int id = 1;

    @Lob
    @Column(name = "content", columnDefinition = "LONGTEXT")
    private String content;

    @Temporal(TemporalType.TIMESTAMP)
    @Column(name = "updated_at")
    private Date updatedAt = new Date();

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public Date getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Date updatedAt) { this.updatedAt = updatedAt; }
}
