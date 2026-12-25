-- หัวข้อที่เลือกฝึกในรอบนั้น ใช้เปิดรอบใหม่ด้วยตัวเลือกเดิม
ALTER TABLE attempts ADD COLUMN topic_slugs text[] NOT NULL DEFAULT '{}';
UPDATE attempts a SET topic_slugs = ARRAY[t.slug] FROM topics t WHERE t.id = a.topic_id AND a.mode = 'practice';
