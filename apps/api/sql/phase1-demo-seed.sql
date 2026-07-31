-- Seed the Phase 1 prototype into one existing project only.
-- Usage: psql "$DATABASE_URL" -v project_id="'<PROJECT_UUID>'" -f apps/api/sql/phase1-demo-seed.sql

\set ON_ERROR_STOP on
BEGIN;

WITH ids AS (
  SELECT :'project_id'::uuid AS project_id,
    md5(:'project_id' || ':volume')::uuid AS volume_id,
    md5(:'project_id' || ':chapter')::uuid AS chapter_id
)
INSERT INTO manuscript_nodes (id, project_id, parent_id, type, title, position, status)
SELECT volume_id, project_id, NULL, 'VOLUME', '第一部《潮痕》', 0, 'PLANNED' FROM ids
UNION ALL
SELECT chapter_id, project_id, volume_id, 'CHAPTER', '第三章 · 雨夜病历', 0, 'DRAFTING' FROM ids
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, updated_at = CURRENT_TIMESTAMP;

WITH scene_seed(label, title, position, goal, obstacle, turn_text, result_text, pov, location, story_time, body) AS (
  VALUES
    ('scene-1', '雨中的来访者', 0, '林默想拿到病院封存的病历', '值班室拒绝查阅旧档', '来访者递出一张灰色磁卡', '林默决定进入废弃病区', '林默', '青岚病院门诊楼', '周五 23:10', '雨水沿着门诊楼的玻璃往下爬。林默收起伞时，那位陌生来访者已经站在挂号窗前。'),
    ('scene-2', '停电后的走廊', 1, '抵达旧病区档案室', '整层突然断电', '应急灯照出墙上的新鲜抓痕', '周询开始怀疑磁卡的来源', '周询', '青岚病院旧病区', '周五 23:32', '灯灭之后，走廊反而显得更长。周询握住林默的手腕，示意她不要出声。'),
    ('scene-3', '缺页的病历', 2, '确认病历中的身份记录', '关键一页被人为撕走', '页码夹层留下潮湿的盐粒', '线索指向封闭的海堤仓库', '林默', '旧病区档案室', '周五 23:47', '病历停在第十七页，装订线旁只剩不整齐的纸茬。林默用指腹捻起一粒白色晶体。'),
    ('scene-4', '磁卡里的回声', 3, '读取磁卡中的隐藏记录', '读卡器不断重启', '录音里出现林默童年的声音', '两人约定天亮前去海堤', '林默', '地下设备间', '周六 00:08', '第三次重启后，扬声器里先传来潮声，随后是一个孩子压低的数数声。')
), ids AS (
  SELECT :'project_id'::uuid AS project_id,
    md5(:'project_id' || ':chapter')::uuid AS chapter_id,
    md5(:'project_id' || ':' || label)::uuid AS scene_id,
    md5(:'project_id' || ':' || label || ':revision')::uuid AS revision_id,
    *
  FROM scene_seed
), inserted_nodes AS (
  INSERT INTO manuscript_nodes (id, project_id, parent_id, type, title, position, status)
  SELECT scene_id, project_id, chapter_id, 'SCENE', title, position, 'DRAFTING' FROM ids
  ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, position = EXCLUDED.position, updated_at = CURRENT_TIMESTAMP
  RETURNING id
), inserted_plans AS (
  INSERT INTO scene_plans (scene_id, goal, obstacle, turn, result, pov, location, story_time)
  SELECT scene_id, goal, obstacle, turn_text, result_text, pov, location, story_time FROM ids
  ON CONFLICT (scene_id) DO UPDATE SET goal = EXCLUDED.goal, obstacle = EXCLUDED.obstacle, turn = EXCLUDED.turn,
    result = EXCLUDED.result, pov = EXCLUDED.pov, location = EXCLUDED.location, story_time = EXCLUDED.story_time,
    updated_at = CURRENT_TIMESTAMP
  RETURNING scene_id
), inserted_revisions AS (
  INSERT INTO draft_revisions (id, scene_id, author_id, idempotency_key, content, plain_text, checksum, word_count)
  SELECT revision_id, scene_id, p.created_by_id, 'demo:init:' || scene_id,
    jsonb_build_array(jsonb_build_object('id', md5(scene_id::text || ':block')::uuid::text, 'type', 'paragraph', 'text', body)),
    body, md5(body) || md5(body || ':checksum'), char_length(body)
  FROM ids JOIN projects p ON p.id = ids.project_id
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id
)
INSERT INTO scene_documents (scene_id, current_revision_id)
SELECT scene_id, revision_id FROM ids
ON CONFLICT (scene_id) DO UPDATE SET current_revision_id = EXCLUDED.current_revision_id, updated_at = CURRENT_TIMESTAMP;

WITH seed(type, name, summary, details) AS (
  VALUES
    ('CHARACTER'::"StoryEntityType", '林默', '追查童年失踪病历的记者。', '{"身份":"调查记者","核心欲望":"确认自己的过去"}'::jsonb),
    ('CHARACTER'::"StoryEntityType", '周询', '熟悉青岚病院旧区的急诊医生。', '{"身份":"急诊医生","立场":"保护林默但隐瞒内情"}'::jsonb),
    ('LOCATION'::"StoryEntityType", '青岚病院', '临海而建、旧病区已封闭的市立医院。', '{"区域":"门诊楼、旧病区、地下设备间"}'::jsonb),
    ('ITEM'::"StoryEntityType", '灰色磁卡', '能开启旧病区并存有一段异常录音。', '{"首次出现":"雨中的来访者"}'::jsonb)
)
INSERT INTO story_entities (id, project_id, type, name, status, summary, details)
SELECT md5(:'project_id' || ':entity:' || name)::uuid, :'project_id'::uuid, type, name, 'CONFIRMED', summary, details FROM seed
ON CONFLICT (project_id, type, name) DO UPDATE SET summary = EXCLUDED.summary, details = EXCLUDED.details, status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP;

WITH seed(title, type, status, description) AS (
  VALUES
    ('缺失的第十八页', 'MYSTERY'::"StoryThreadType", 'OPEN'::"StoryThreadStatus", '是谁撕走了病历，内容指向什么？'),
    ('林默的童年录音', 'MYSTERY', 'ADVANCING', '磁卡为何保存着林默童年的声音？'),
    ('周询隐瞒的值班记录', 'RELATIONSHIP', 'OPEN', '周询对旧病区的了解超过他的承认。'),
    ('海堤仓库的盐迹', 'ITEM', 'OPEN', '盐粒把病院线索引向封闭仓库。')
)
INSERT INTO story_threads (id, project_id, title, type, status, description)
SELECT md5(:'project_id' || ':thread:' || title)::uuid, :'project_id'::uuid, title, type, status, description FROM seed
ON CONFLICT (project_id, title) DO UPDATE SET type = EXCLUDED.type, status = EXCLUDED.status, description = EXCLUDED.description, updated_at = CURRENT_TIMESTAMP;

UPDATE projects SET last_opened_scene_id = md5(:'project_id' || ':scene-1')::uuid, updated_at = CURRENT_TIMESTAMP
WHERE id = :'project_id'::uuid;

COMMIT;
