# lilXii — AI · XR · UX Portfolio

以 React、TypeScript、Vite 與 Three.js 製作的靜態作品集。3D 車庫包含雙 FSAE 車、街機、VR 展示架與工作台相機；作品與經歷也能透過 HTML 導覽閱讀。支援中英切換、作品直接連結與圖片放大。

車輛 GLB 為風格化占位模型，可透過相同資源接口替換。

## 安裝與本機預覽

需要 Node.js 22.12 以上；CI 使用 Node.js 24。以 npm 與 package-lock.json 安裝依賴。

```powershell
npm ci
npm run dev
```

開啟終端顯示的網址，預設為 `http://127.0.0.1:5173/`。Ctrl+C 停止服務。

```powershell
npm run check
npm run build
npm run preview
```

正式預覽預設為 `http://127.0.0.1:5175/`，`PORT` 可更改連接埠。開發模式即時更新程式，正式預覽則驗證已產生的靜態 HTML。正式產物位於 `dist/`。請透過 HTTP 伺服器預覽，勿直接雙擊 HTML。一般開發、建置與部署不需要 Python 或 Blender。

## 操作

- 拖曳環繞，滾輪／雙指縮放；俯仰與距離設有邊界，可回到全景。
- 點選場景物件或導覽開啟內容面板；桌機滑鼠移入時顯示物件提示。
- 首頁入場動畫每次文件載入一次，可略過；減少動態偏好會略過入場。
- 直接開啟作品或其他內容頁時，只載入閱讀內容，返回車庫後才載入 3D。從首頁開啟作品則保留已載入場景，不重播入場。
- 手機支援時使用系統分享選單，其餘情況複製作品網址；若複製失敗，會提示使用旁邊的直接連結。
- 作品圖片可放大、切換、查看原尺寸及另開圖片；Escape 先關閉圖片，再關閉案例。
- EN／中切換會記住偏好並維持目前作品；從根網址進入時首次預設英文。分享網址明確指定 `/en/` 或 `/zh/` 時，以網址語言為準。
- 音效預設靜音，提供品質設定與 WebGL 載入失敗的 HTML 內容入口。

分享連結範例：`/en/work/foxrag/`、`/zh/work/little-spirit/`、`/zh/photography/`、`/zh/education/`。每個中英網址都有實際 HTML 檔案，GitHub Pages 直接開啟、重新整理與停用 JavaScript 均可閱讀。原本 `#/work/foxrag` 等分享連結仍可使用，開啟後會轉成對應語言的新網址。一般頁內連結仍保留 3D 鏡頭及面板互動，也支援另開分頁。

## 內容與資源維護

| 位置 | 用途 |
| --- | --- |
| `src/data/content.ts` | 品牌名稱與副標、個人介紹、聯絡連結、場景入口與模型配置 |
| `src/data/portfolio.ts` | 案例內容、職責、經歷、教育、技能與獎項 |
| `src/data/video.ts` | 影音作品、轉播分類與活動紀錄 |
| `src/data/media.ts` | 圖片對應、替代文字、圖說與來源註記 |
| `src/data/media-assets.json` | 圖片路徑、縮圖與尺寸 |
| `src/MediaGallery.tsx` | 圖片展示、放大與鍵盤操作 |
| `public/images/portfolio/` | 網頁圖片與縮圖 |
| `public/models/` | 已準備的 GLB 模型 |
| `src/scene/Garage.ts` | 3D 場景、相機與互動 |

缺少對外連結時維持 `null` 或空陣列。已提供的履歷放在 `public/documents/chenshi-liu-resume.pdf`，由 `profile.resume` 指向，下載名稱為 `ChenShi Liu.pdf`。模型以公尺為單位、Y 向上；既有車輛車頭朝 -X。模型配置由 `placement` 統一設定。

圖片重建工具為 `scripts/prepare_portfolio_images.py`，需 Pillow 及本機原始素材。論文圖 22 僅接受已移除 Email 的版本；圖 38 為兩張介面內嵌組成的單一 SVG。一般建置直接使用公開資產，不依賴原始素材。相機模型可由 `python scripts/generate_camera.py` 重建。

`references/`、`local-only/`、`AGENTS.md`、`website-spec/` 與其他內部 Markdown 不納入 Git；根目錄 README 為對外技術說明。環境檔、憑證、快取、測試輸出與原始素材封存檔亦由 `.gitignore` 排除。

## GitHub Pages 部署

`.github/workflows/pages.yml` 在分支推送、送往 `main` 的 PR 及手動執行時進行建置與測試。只有公開作品集倉庫 `lilXii/lilXii_PERSONAL-PORTFOLIO` 的 `main` 通過檢查後才部署；私人來源倉庫執行相同檢查，但不部署。流程不會改變任何倉庫的可見性。

1. 在已可使用 Pages 的倉庫中，設定 **Settings → Pages → Build and deployment → Source → GitHub Actions**。
2. 將更新推送或合併到公開倉庫的 `main`。也可在 **Actions → Validate and deploy portfolio → Run workflow** 選擇 `main` 手動執行。
3. 流程先執行型別檢查、根路徑與專案子路徑建置、靜態 HTML／SEO 驗證及互動測試。全部通過後，從 Pages 的 `base_path` 設定正式資源路徑，只上傳 `dist/`。
4. 完成後使用部署結果提供的網址。後續 `main` 更新會自動重新檢查與部署；檢查失敗時保留先前發布的版本。PR 及其他分支只做檢查。

預設資源根路徑為 `/`，正式部署使用 Pages 提供的專案路徑。以下以正式專案子路徑建置及預覽（必須保留環境變數直到停止預覽）：

```powershell
$env:VITE_BASE_PATH = '/lilXii_PERSONAL-PORTFOLIO/'
npm run build
npm run preview
# 停止預覽後
Remove-Item Env:VITE_BASE_PATH
```

## 靜態作品頁與 SEO

建置程序會從同一份 React 元件與內容資料產生中英文首頁、分類、案例及個人資訊的完整 HTML，再於瀏覽器接上互動；不需要線上伺服器。首頁保留 3D 車庫，並在下方提供姓名、介紹和精選案例。作品文字不必等待 3D 模型下載。

- `src/routing.tsx`：語言網址、一般連結、歷史返回及舊 hash 連結相容。
- `src/seo.ts`：各頁標題、摘要、canonical、hreflang、Open Graph、Twitter 及 JSON-LD。結構化資料只描述已提供的身份、作品與貢獻，不宣稱搜尋結果保證。
- `scripts/build-site.mjs`：產生 64 個 HTML 檔案（含入口與 404）、`sitemap.xml` 與 `.nojekyll`。目前 58 個主要中英網址列入網站地圖；車隊的兩個舊分類入口與案例內容相同，canonical 指向對應作品頁，避免重複收錄。
- `public/social-card.png`：1200 × 630 分享預覽圖；`scripts/create-social-card.mjs` 可重新產生。
- 錯誤網址回傳實際 404，頁面標示 `noindex`。本地預覽不使用把所有網址都回傳 200 的替代路由。

預設正式網址為 `https://lilxii.github.io/lilXii_PERSONAL-PORTFOLIO/`。若日後改用自訂網域，於建置時設定 `VITE_SITE_URL` 為完整網址（含專案路徑及結尾斜線）；Pages workflow 會使用 Pages 的實際網址。一般本地預覽的 canonical 仍指向正式站點。

GitHub Pages 專案站的 `robots.txt` 必須由 `https://lilxii.github.io/robots.txt` 管理；專案資料夾內同名檔案無效，因此本專案不假造一份。若改成網域根目錄部署，建置才會產生有效的 `robots.txt`。發布後可在 Google Search Console 驗證網址前綴並提交正式站的 `sitemap.xml`；本地修改不會改動 Search Console 或自動發布。

## 驗證

```powershell
npm test
npm run test:production
```

Playwright 預設使用本機 Chrome，測試伺服器為 `127.0.0.1:4173`。可用 `PLAYWRIGHT_CHANNEL=msedge` 切換 Edge；使用套件版 Chromium 時，先執行 `npx playwright install chromium`，再設定 `PLAYWRIGHT_CHANNEL=chromium`。

測試涵蓋 GLB 載入、場景互動、轉場、作品連結、語言持久化、鍵盤、手機模擬、圖片與錯誤復原。正式產物檢查涵蓋根路徑、`/lilXii_PERSONAL-PORTFOLIO/`、靜態 HTML、SEO 標記、停用 JavaScript、重新整理與資產清單。`?debug=1` 提供唯讀 `window.__garage()` 診斷。

手機模擬不等同實體手機或 Safari 驗證。發布前應在目標裝置檢查觸控、閱讀及效能。
