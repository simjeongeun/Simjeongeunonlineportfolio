# Create Online Portfolio

This is a code bundle for Create Online Portfolio. The original project is available at https://www.figma.com/design/nlIJwLsFfGYblJIE1xNIh9/Create-Online-Portfolio.

## Running the code

```bash
npm i
npm run dev
npm run typecheck
npm run build
```

## 관리자 편집 방법

화면 맨 아래 톱니바퀴 아이콘으로 로그인합니다. 점선 테두리가 있는 글과 사진을 누르면 화면 아래에 편집 패널이 열립니다.

| 하고 싶은 일 | 방법 |
| --- | --- |
| 글 고치기 | 글을 눌러 입력 → "완료" 또는 바깥을 누르면 저장, Esc는 취소 |
| 글상자 조절 | 패널에서 글자 크기, 정렬, 너비 조절, "끌어서 이동" 또는 화살표로 위치 이동 |
| 사진 올리기 | "사진 바꾸기", 파일 끌어다 놓기, 또는 선택한 뒤 붙여넣기(Ctrl+V) |
| 메인 이미지 | 프로젝트 맨 위 영역에서 올리기. 필요 없으면 오른쪽 위 "메인 이미지 숨기기" |
| 사진 크기·위치 | 틀 비율, 채우기, 확대, 너비 조절. 모서리를 끌어 크기 조절, 사진을 끌어 위치 조절 |
| 다이어그램 크기 맞추기 | 해당 영역의 "이미지 크기 맞추기" → 공통 틀 비율과 공통 크기 선택 |
| 좌우·위아래 바꾸기 | "좌우 바꾸기", "자리 바꾸기", "Target 이미지를 왼쪽으로" 버튼 |
| 카드 순서 | 카드 위의 ← → 버튼 |
| 영역 순서 | 영역 오른쪽 위 손잡이를 끌거나 ↑ ↓ |
| CV | 항목을 누르고 한 줄에 하나씩 입력. 줄 앞의 날짜는 자동 정렬 |

너비·위치 조정은 PC 화면에만 적용되고, 휴대폰에서는 자동으로 한 줄 배치됩니다.

## 배포

Vercel이 `main` 브랜치를 자동 배포합니다. `vercel.json`의 rewrite가 있어야 `/projects/...` 주소를 직접 열거나 새로고침해도 페이지가 열립니다.

---

## Environment

Copy `.env.example` to `.env.local` and fill in values. `.env*` files are git-ignored.

```bash
cp .env.example .env.local
```

Required values are documented in `.env.example`. The same keys must be added to Vercel → Settings → Environment Variables for production builds.

---

## Images (Cloudinary)

The frontend only uses the Cloudinary **cloud name** + an **unsigned upload preset**. The Cloudinary **API Key** and **API Secret** are never shipped to the browser; they are server-only credentials.

### One-time Cloudinary setup

1. Create an **unsigned upload preset** at Cloudinary → Settings → Upload → Upload presets:
   - Signing mode: **Unsigned**
   - Folder: `portfolio/uploads`
   - Allowed formats: `jpg, png, webp, avif, svg`
   - Max file size: reasonable limit (e.g. 10 MB)
2. Copy the preset name into `VITE_CLOUDINARY_UPLOAD_PRESET` in `.env.local` (and in Vercel).

Project default images come from the printed portfolio and live in `public/work/`. Admin uploads replace them; display copies are resized by Cloudinary (`sizedImage` in `src/app/lib/cloudinary.ts`).

---

## Admin / editable content (Firebase)

Site content (hero text, name, bio, contact info, project images) is editable at runtime by an authenticated admin. Edits and uploaded images persist in Firestore and Cloudinary; page refreshes keep them.

### Architecture

- **Auth:** Firebase Authentication (email/password).
- **Content store:** Firestore single document `content/site` holds all editable strings and image URLs as key/value pairs.
- **Image uploads:** Client uploads directly to Cloudinary via the unsigned preset above; the returned `secure_url` is saved in Firestore.

### One-time Firebase setup

1. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**.
2. Authentication → Users → Add user: create your admin account with a strong password. This replaces the old hardcoded `0000` password.
3. Firestore → Create database (production mode is fine).
4. Deploy the security rules from `firestore.rules` (via Firebase CLI `firebase deploy --only firestore:rules`, or paste them in the Firestore Rules editor).
5. In Google Cloud Console → APIs & Services → Credentials → edit your web API key → add HTTP referrer restrictions (your Vercel domain + `localhost`) so the key can only be used from your sites.

### Security notes

- **Never** commit Firebase or Cloudinary secrets. `.env*` is git-ignored (except `.env.example`).
- Firebase `apiKey` is a public identifier (not a secret). Its abuse potential is limited by:
  - Firestore security rules (`firestore.rules` — reads public, writes require auth).
  - HTTP referrer restrictions on the API key in Google Cloud Console.
- The Cloudinary unsigned upload preset allows anyone with the preset name to upload to the configured folder. Keep the folder scoped (`portfolio/uploads`) and restrict allowed formats; rotate the preset if it is abused.
- The old hardcoded admin password (`0000`) has been removed. There is no fallback — admin access requires a real Firebase user.

### Editable components

```tsx
<EditableText contentKey="hero.title" defaultValue="PORTFOLIO" as="span" />
<EditableImage contentKey="about.image" defaultSrc="" alt="..." />
```

Per-element layout settings are stored next to the content key (`<key>.box`, `.aspect`, `.fit`, `.position`), group sizes in `<group>.group`, and section order in `projects.<id>.blockOrder`.
