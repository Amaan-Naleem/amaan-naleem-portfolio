FROM tomcat:9.0-jdk8-temurin

WORKDIR /build
COPY src/java ./src
COPY web ./web
COPY lib ./lib

RUN mkdir -p classes \
 && find src -name "*.java" > sources.txt \
 && javac -encoding UTF-8 -source 8 -target 8 \
      -cp "lib/*:/usr/local/tomcat/lib/servlet-api.jar" \
      -d classes @sources.txt \
 && cp src/hibernate.cfg.xml classes/ \
 && rm -rf /usr/local/tomcat/webapps/* \
 && mkdir -p /usr/local/tomcat/webapps/ROOT/WEB-INF/classes /usr/local/tomcat/webapps/ROOT/WEB-INF/lib \
 && cp -r web/. /usr/local/tomcat/webapps/ROOT/ \
 && rm -f /usr/local/tomcat/webapps/ROOT/WEB-INF/glassfish-web.xml \
 && cp -r classes/. /usr/local/tomcat/webapps/ROOT/WEB-INF/classes/ \
 && cp lib/*.jar /usr/local/tomcat/webapps/ROOT/WEB-INF/lib/ \
 && rm -rf /build \
 && sed -i 's/port="8005"/port="-1"/' /usr/local/tomcat/conf/server.xml

WORKDIR /usr/local/tomcat

# Render's free instance has 512 MB: keep the JVM small and start fast
ENV CATALINA_OPTS="-Xms64m -Xmx320m -XX:+UseSerialGC -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080
# listen on $PORT when the host provides one (Render does), otherwise 8080
CMD ["sh", "-c", "sed -i \"s/port=\\\"8080\\\"/port=\\\"${PORT:-8080}\\\"/\" conf/server.xml && exec catalina.sh run"]
