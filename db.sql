create table roles(
	id serial primary key,
	name varchar(50) not null
)
insert into roles (name) values('пользователь'),('администратор')

create table statuses(
	id serial primary key,
	name varchar not null
)
insert into statuses(name) values ('active'), ('ban')


CREATE TABLE users (
    id serial PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    tel VARCHAR(16) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    sur_name VARCHAR(100) NOT NULL,
    hash_password VARCHAR(255) NOT NULL,
    role_id INTEGER references roles(id) on delete cascade on update cascade
    status_id INTEGER references statuses(id) on delete cascade on update cascade
)