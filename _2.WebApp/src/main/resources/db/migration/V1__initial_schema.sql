-- Initial schema: exactly what Hibernate created with ddl-auto=update up to PR #23
-- (generated from the entities with the MariaDB dialect, constraint names included).
-- An existing database that Hibernate already created is not touched: Flyway baselines it at version 1
-- (spring.flyway.baseline-on-migrate). Change the schema only with a new V<n>__*.sql file from now on.

create table tbl_cart_items (
    id integer not null auto_increment,
    product_id integer not null,
    quantity integer not null,
    user_id integer not null,
    primary key (id)
) engine=InnoDB;

create table tbl_categories (
    id integer not null auto_increment,
    image varchar(200),
    name varchar(250) not null,
    description varchar(4000),
    primary key (id)
) engine=InnoDB;

create table tbl_order_items (
    id integer not null auto_increment,
    order_id integer not null,
    price decimal(10,2) not null,
    product_id integer,
    quantity integer not null,
    image varchar(250),
    product_name varchar(250) not null,
    primary key (id)
) engine=InnoDB;

create table tbl_orders (
    id integer not null auto_increment,
    total decimal(12,2) not null,
    user_id integer not null,
    created_at datetime(6) not null,
    phone varchar(20) not null,
    status enum ('CANCELLED','DELIVERED','NEW','SHIPPED') not null,
    full_name varchar(200) not null,
    address varchar(500) not null,
    comment varchar(1000),
    primary key (id)
) engine=InnoDB;

create table tbl_product_images (
    id integer not null auto_increment,
    product_id integer not null,
    image varchar(250) not null,
    primary key (id)
) engine=InnoDB;

create table tbl_products (
    category_id integer not null,
    id integer not null auto_increment,
    price decimal(10,2) default 0 not null,
    name varchar(250) not null,
    description varchar(4000),
    primary key (id)
) engine=InnoDB;

create table tbl_roles (
    id integer not null auto_increment,
    name varchar(255) not null,
    primary key (id)
) engine=InnoDB;

create table tbl_user_roles (
    role_id integer not null,
    user_id integer not null,
    primary key (role_id, user_id)
) engine=InnoDB;

create table tbl_users (
    id integer not null auto_increment,
    phone varchar(20) not null,
    email varchar(100) not null,
    first_name varchar(100) not null,
    last_name varchar(100) not null,
    password varchar(200) not null,
    primary key (id)
) engine=InnoDB;

alter table tbl_cart_items 
   add constraint uk_cart_user_product unique (product_id, user_id);

create index ix_orders_user 
   on tbl_orders (user_id);

alter table tbl_cart_items 
   add constraint FK9ujnjsnmbp4rb0rq9hryn4xy2 
   foreign key (product_id) 
   references tbl_products (id);

alter table tbl_cart_items 
   add constraint FK46cigagiwbb0ivxaq8cl326l1 
   foreign key (user_id) 
   references tbl_users (id);

alter table tbl_order_items 
   add constraint FKi5qvuwu0gqfww50julf2kq3d7 
   foreign key (order_id) 
   references tbl_orders (id);

alter table tbl_order_items 
   add constraint FKdk5nvbp3rrfhb6pxiifdk110k 
   foreign key (product_id) 
   references tbl_products (id);

alter table tbl_orders 
   add constraint FKpppim1yc9udwxeam99pmiarh3 
   foreign key (user_id) 
   references tbl_users (id);

alter table tbl_product_images 
   add constraint FKep0t8akj7epqe1jhlsu25xduy 
   foreign key (product_id) 
   references tbl_products (id);

alter table tbl_products 
   add constraint FKoft8x2nisdbe0wmrjeyo9nhwv 
   foreign key (category_id) 
   references tbl_categories (id);

alter table tbl_user_roles 
   add constraint FKm7ynujk9mh232fvdwx0qfl1m3 
   foreign key (user_id) 
   references tbl_users (id);

alter table tbl_user_roles 
   add constraint FKhyxi2wldijd6vrfaoaad6lgs8 
   foreign key (role_id) 
   references tbl_roles (id);
