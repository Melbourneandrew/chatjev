CREATE TABLE turns (
  conversation TEXT NOT NULL,
  position INTEGER NOT NULL,
  request_id TEXT NOT NULL UNIQUE,
  prompt TEXT NOT NULL,
  reply TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'writing' CHECK(status IN ('writing','complete','interrupted','limit')),
  started INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (conversation, position)
);
