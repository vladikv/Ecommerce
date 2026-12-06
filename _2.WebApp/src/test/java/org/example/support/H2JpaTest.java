package org.example.support;

import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.core.annotation.AliasFor;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * A JPA test on in-memory H2. The Flyway migrations are MariaDB SQL, so here Hibernate builds the schema
 * from the entities instead; {@link org.example.migrations.MariaDbMigrationTest} checks the real migrations.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@DataJpaTest(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
})
public @interface H2JpaTest {
    @AliasFor(annotation = DataJpaTest.class, attribute = "showSql")
    boolean showSql() default false;
}
