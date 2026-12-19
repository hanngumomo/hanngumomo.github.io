# Hán ngữ cùng Momo 🐼

Ứng dụng ôn tập tiếng Trung theo **Giáo trình Hán ngữ 3 & 4** (25 bài, trình độ HSK 3): từ vựng, thẻ lật, bài khóa, ngữ pháp từng bước, luyện dịch Việt – Trung, đọc hiểu và trắc nghiệm.

- Chạy hoàn toàn trong một file `index.html`, không cần cài đặt.
- Đồng bộ tiến độ giữa các máy bằng Supabase (đăng nhập trong mục **Công cụ**).
- Giọng đọc Azure Neural qua Supabase Edge Function `hanngu-tts` (tự quay về giọng của máy nếu chưa cấu hình).

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ ứng dụng |
| `supabase/supabase-setup.sql` | Bảng `hanngu_progress` + RLS + Realtime |
| `supabase/functions/hanngu-tts/index.ts` | Edge Function gọi Azure Speech (cần secret `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`) |

## Xuất bản bằng GitHub Pages

Đang chạy tại **https://hanngumomo.github.io** (Settings → Pages → Deploy from a branch → `main` / root).
