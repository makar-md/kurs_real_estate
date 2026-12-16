create table roles(
	id serial primary key,
	name varchar(50) not null
);
insert into roles (name) values('user'),('admin');

create table statuses(
	id serial primary key,
	name varchar not null
);
insert into statuses(name) values ('active'), ('ban');


CREATE TABLE users (
    id serial PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    tel VARCHAR(16) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    sur_name VARCHAR(100) NOT NULL,
    hash_password VARCHAR(255) NOT NULL,
    avatar_file varchar,
    role_id INTEGER references roles(id) on delete cascade on update cascade,
    status_id INTEGER references statuses(id) on delete cascade on update cascade
);

create table repair_categories(
	id serial primary key,
	name varchar not null
);

create table apartments(
    id serial primary key,
    address varchar not null,
    count_rooms int check (count_rooms > 0),
    square decimal(6,2) check (square > 0),
    floor int check (floor > 0),
    price decimal(15,2) check (price > 0),
    repair_id int references repair_categories(id) on delete set null on update cascade,
    description varchar,
    user_id INTEGER references users(id) on delete cascade on update cascade,
    isRent boolean not null
);

create table apartments_images(
	id serial primary key,
	img varchar not null,
	apartments_id int references apartments(id) on delete set null on update cascade
);

INSERT INTO public.repair_categories ("name")
	VALUES ('без ремонта');
INSERT INTO public.repair_categories ("name")
	VALUES ('косметический');
INSERT INTO public.repair_categories ("name")
	VALUES ('дизайнерский');
INSERT INTO public.repair_categories ("name")
	VALUES ('предчистовой');

create table order_statuses(
	id serial primary key,
	name varchar(20)
);

create table orders(
	id serial primary key,
	user_id int references users(id) on delete cascade on update cascade,
	status_id int references order_statuses(id) on delete cascade on update cascade,
	apartment_id int references apartments(id) on delete cascade on update cascade,
	description text,
	created_at timestamp default now()
);

insert into order_statuses (name) values ('new'), ('Confirmed'), ('Completed'), ('Canceled')