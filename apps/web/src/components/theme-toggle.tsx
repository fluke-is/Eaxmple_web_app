'use client';

/** สคริปต์ใน layout ตั้ง data-theme ก่อนวาดหน้า ปุ่มนี้จึงไม่ต้องเก็บสถานะเอง */
export function ThemeToggle() {
  return (
    <button
      type="button"
      className="grid size-11 place-items-center rounded-md text-soft hover:text-ink"
      aria-label="สลับโหมดสว่างและโหมดมืด"
      onClick={() => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem('theme', next);
        } catch {}
      }}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
      </svg>
    </button>
  );
}
