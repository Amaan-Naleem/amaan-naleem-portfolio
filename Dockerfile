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
 && rm -rf /build

WORKDIR /usr/local/tomcat
EXPOSE 8080
CMD ["catalina.sh", "run"]
