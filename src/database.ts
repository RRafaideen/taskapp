// Don't do this ! 
// Use a real migration system

export const MEMBER_SCHEMA = `
        create table if not exists members (
            member_id  varchar(17)  not null,
            email      varchar(256) not null,
            first_name varchar(255) default null,
            last_name  varchar(255) default null, 
            picture    text         default null,
            
            primary key (member_id),
            unique (email)
            check (email like '%_@__%.__%'),
            check (picture like 'http://%' or picture like 'https://%' or picture is null)
        );`;

export const TASK_SCHEMA = `
        create table if not exists tasks (
            task_id      varchar(17) not null,
            member_id    varchar(17) not null,
            title        varchar(255) not null, 
            detail       text default null,
            created_at   timestamp default current_timestamp,
            completed_at timestamp default null,
            _title as (task_id || ': ' || title) virtual,
    
            primary key (task_id),
            foreign key (member_id) 
                references members (member_id) 
                on delete cascade
        );`;
