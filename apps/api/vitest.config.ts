import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/learn_test',
      COOKIE_SECURE: 'false',
      NODE_ENV: 'test',
    },
    // ทุกไฟล์ใช้ฐานข้อมูลทดสอบเดียวกัน
    fileParallelism: false,
  },
});
