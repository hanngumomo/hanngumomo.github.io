# Hán ngữ cùng Momo 🐼

Ứng dụng ôn tập tiếng Trung theo **Giáo trình Hán ngữ 3 & 4** (25 bài, trình độ HSK 3): từ vựng, thẻ lật, bài khóa, ngữ pháp từng bước, luyện dịch Việt – Trung, đọc hiểu và trắc nghiệm.

- Chạy hoàn toàn trong một file `index.html`, không cần cài đặt.
- Đồng bộ tiến độ giữa các máy bằng Supabase (đăng nhập trong mục **Công cụ**).
- Giọng đọc AI tạo sẵn (từ mới: Matcha zh-baker giọng chuẩn; câu: MeloTTS tiếng Trung) cho từ vựng, bài khóa, ví dụ ngữ pháp và câu luyện dịch trong `audio/`. Câu không có file sẵn sẽ dùng Azure (nếu đã cấu hình) hoặc giọng của máy.
- Mục **Trò chơi**: 5 trò chơi (`games.html`) dùng từ vựng 25 bài; điểm Hạt Dẻ Vàng và từ tự thêm đồng bộ qua Supabase.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ ứng dụng |
| `games.html` | 5 trò chơi, nhúng trong mục Trò chơi |
| `audio/*.mp3`, `audio/manifest.json` | Giọng đọc AI tạo sẵn; tên file = FNV-1a 32-bit của câu (bỏ khoảng trắng và dấu ngoặc) |
| `supabase/supabase-setup.sql` | Bảng `hanngu_progress` + RLS + Realtime |
| `supabase/functions/hanngu-tts/index.ts` | Edge Function gọi Azure Speech (cần secret `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`) |

## Xuất bản bằng GitHub Pages

Đang chạy tại **https://hanngumomo.github.io** (Settings → Pages → Deploy from a branch → `main` / root).
