CREATE TABLE topics (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id   bigint REFERENCES topics(id) ON DELETE RESTRICT,
  position    integer NOT NULL DEFAULT 0,
  title_th    text NOT NULL,
  title_en    text NOT NULL,
  summary_th  text NOT NULL,
  published   boolean NOT NULL DEFAULT true,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (parent_id IS DISTINCT FROM id)
);
CREATE INDEX topics_parent_idx ON topics (parent_id, position);

CREATE TABLE lessons (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_th    text NOT NULL,
  title_en    text NOT NULL,
  summary_th  text NOT NULL,
  body_md     text NOT NULL,
  minutes     integer NOT NULL CHECK (minutes > 0),
  level       text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  sources     jsonb NOT NULL DEFAULT '[]',
  published   boolean NOT NULL DEFAULT true,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- บทเรียนหนึ่งบทอยู่ได้หลายหัวข้อ
CREATE TABLE topic_lessons (
  topic_id   bigint NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  lesson_id  bigint NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  position   integer NOT NULL,
  PRIMARY KEY (topic_id, lesson_id)
);
CREATE INDEX topic_lessons_lesson_idx ON topic_lessons (lesson_id);

-- หน้าข้อความเดี่ยว เช่น เครดิตแหล่งข้อสอบ
CREATE TABLE pages (
  slug     text PRIMARY KEY,
  body_md  text NOT NULL
);

CREATE TABLE questions (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code            text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  type            text NOT NULL CHECK (type IN ('single', 'multiple')),
  difficulty      smallint NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  stem_en         text NOT NULL,
  stem_th         text NOT NULL,
  choices         jsonb NOT NULL CHECK (jsonb_typeof(choices) = 'array'),
  answer          text[] NOT NULL CHECK (cardinality(answer) >= 1),
  explanation_th  text NOT NULL,
  explanation_en  text,
  lesson_id       bigint REFERENCES lessons(id) ON DELETE SET NULL,
  source          jsonb NOT NULL,
  published       boolean NOT NULL DEFAULT true,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (type = 'multiple' OR cardinality(answer) = 1)
);
CREATE INDEX questions_lesson_idx ON questions (lesson_id);

CREATE TABLE question_topics (
  question_id  bigint NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  topic_id     bigint NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, topic_id)
);
CREATE INDEX question_topics_topic_idx ON question_topics (topic_id);

CREATE TABLE lesson_questions (
  lesson_id    bigint NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  question_id  bigint NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position     integer NOT NULL,
  PRIMARY KEY (lesson_id, question_id)
);
CREATE INDEX lesson_questions_question_idx ON lesson_questions (question_id);

CREATE TABLE exams (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug           text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  topic_id       bigint NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  title_th       text NOT NULL,
  title_en       text NOT NULL,
  summary_th     text NOT NULL,
  min_questions  integer NOT NULL CHECK (min_questions > 0),
  max_questions  integer NOT NULL,
  minutes        integer NOT NULL CHECK (minutes > 0),
  pass_score     integer NOT NULL CHECK (pass_score > 0),
  max_score      integer NOT NULL,
  adaptive       boolean NOT NULL,
  allow_back     boolean NOT NULL,
  notes_th       text NOT NULL DEFAULT '',
  source         jsonb NOT NULL,
  published      boolean NOT NULL DEFAULT true,
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (max_questions >= min_questions),
  CHECK (max_score >= pass_score),
  CHECK (NOT (adaptive AND allow_back))
);
CREATE INDEX exams_topic_idx ON exams (topic_id);

CREATE TABLE exam_domains (
  exam_id   bigint NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  topic_id  bigint NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  weight    numeric(5,2) NOT NULL CHECK (weight > 0),
  position  integer NOT NULL,
  PRIMARY KEY (exam_id, topic_id)
);
CREATE INDEX exam_domains_topic_idx ON exam_domains (topic_id);

-- ผู้เรียนที่ยังไม่สมัครมีแถวของตัวเองโดย email เป็น NULL
CREATE TABLE learners (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email          text UNIQUE CHECK (email = lower(email)),
  password_hash  text,
  name           text,
  role           text NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'admin')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CHECK ((email IS NULL) = (password_hash IS NULL)),
  CHECK (role = 'learner' OR email IS NOT NULL)
);

CREATE TABLE sessions (
  token_hash  bytea PRIMARY KEY,
  learner_id  bigint NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_learner_idx ON sessions (learner_id);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);

CREATE TABLE lesson_progress (
  learner_id    bigint NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  lesson_id     bigint NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner_id, lesson_id)
);
CREATE INDEX lesson_progress_lesson_idx ON lesson_progress (lesson_id);

CREATE TABLE attempts (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id     bigint NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  mode           text NOT NULL CHECK (mode IN ('practice', 'simulation')),
  title_th       text NOT NULL,
  topic_id       bigint REFERENCES topics(id) ON DELETE SET NULL,
  exam_id        bigint REFERENCES exams(id) ON DELETE SET NULL,
  -- กติกาถูกคัดลอกไว้ตอนเริ่ม การแก้ข้อสอบภายหลังจึงไม่กระทบรอบที่ทำอยู่
  min_questions  integer NOT NULL,
  max_questions  integer NOT NULL,
  pass_score     integer,
  max_score      integer,
  adaptive       boolean NOT NULL DEFAULT false,
  allow_back     boolean NOT NULL DEFAULT true,
  thai_help      boolean NOT NULL DEFAULT true,
  started_at     timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz,
  finished_at    timestamptz,
  score          integer,
  passed         boolean,
  CHECK ((mode = 'simulation') = (expires_at IS NOT NULL)),
  CHECK ((mode = 'simulation') = (pass_score IS NOT NULL))
);
CREATE INDEX attempts_learner_idx ON attempts (learner_id, started_at DESC);
CREATE INDEX attempts_topic_idx ON attempts (topic_id);
CREATE INDEX attempts_exam_idx ON attempts (exam_id);

CREATE TABLE attempt_items (
  attempt_id       uuid NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  seq              integer NOT NULL,
  question_id      bigint NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  domain_topic_id  bigint REFERENCES topics(id) ON DELETE SET NULL,
  choice_order     text[] NOT NULL,
  flagged          boolean NOT NULL DEFAULT false,
  response         text[],
  correct          boolean,
  answered_at      timestamptz,
  PRIMARY KEY (attempt_id, seq),
  UNIQUE (attempt_id, question_id),
  CHECK ((response IS NULL) = (answered_at IS NULL)),
  CHECK ((response IS NULL) = (correct IS NULL))
);
CREATE INDEX attempt_items_question_idx ON attempt_items (question_id);
CREATE INDEX attempt_items_domain_idx ON attempt_items (domain_topic_id);

-- หัวข้อหนึ่งพร้อมหัวข้อย่อยทุกชั้น
CREATE FUNCTION topic_subtree(root bigint) RETURNS SETOF bigint
LANGUAGE sql STABLE AS $$
  WITH RECURSIVE t AS (
    SELECT root AS id
    UNION
    SELECT c.id FROM topics c JOIN t ON c.parent_id = t.id
  )
  SELECT id FROM t
$$;
