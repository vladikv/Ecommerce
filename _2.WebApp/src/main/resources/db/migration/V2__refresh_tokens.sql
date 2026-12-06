-- Refresh tokens (HttpOnly cookie sessions). Only the SHA-256 hash of each token is stored.
-- An exchanged token keeps its row (rotated_at), so a second use of it can be detected as theft;
-- revoked_at marks logout or detected theft.

create table tbl_refresh_tokens (
    id integer not null auto_increment,
    user_id integer not null,
    created_at datetime(6) not null,
    expires_at datetime(6) not null,
    rotated_at datetime(6),
    revoked_at datetime(6),
    token_hash varchar(64) not null,
    primary key (id)
) engine=InnoDB;

create index ix_refresh_tokens_user
    on tbl_refresh_tokens (user_id);

alter table tbl_refresh_tokens
    add constraint uk_refresh_token_hash unique (token_hash);

alter table tbl_refresh_tokens
    add constraint fk_refresh_tokens_user
    foreign key (user_id)
    references tbl_users (id);
