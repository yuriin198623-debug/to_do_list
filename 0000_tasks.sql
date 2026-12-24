CREATE TABLE tasks (
 owner text NOT NULL,
 id text NOT NULL,
 day text NOT NULL,
 title text NOT NULL,
 priority integer NOT NULL,
 done integer NOT NULL DEFAULT 0,
 PRIMARY KEY(owner,id)
);
