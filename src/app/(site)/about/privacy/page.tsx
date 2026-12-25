import { localizedMetadata, siteCopy } from "@/lib/copy";
import styles from "./privacy.module.css";

export const generateMetadata = () => localizedMetadata({
  title: "隱私權政策",
  description: "了解本站如何處理瀏覽紀錄、語言偏好、互動作品資料與聯絡訊息，以及如何管理這些資料。",
  path: "/about/privacy",
});

const sections = [
  {
    zh: ["瀏覽網站時", "為了傳送網頁、排查錯誤及防止濫用，網站伺服器可能記錄你的 IP 位址、瀏覽器類型、請求時間、造訪的網址與回應狀態。部分作品會從外部服務載入字型或程式庫，這些服務也會收到載入資源所需的 IP 位址與瀏覽器資訊。"],
    en: ["When you visit", "To deliver pages, troubleshoot errors and prevent abuse, the server may log your IP address, browser type, request time, URL and response status. Some demos load fonts or code from external services. These services also receive the IP address and browser information needed to deliver those files."],
  },
  {
    zh: ["語言偏好與遊戲存檔", "本站會參考瀏覽器的語言設定。當你指定語言時，本站會用 tle-lang Cookie 記住你的選擇，有效期為一年。部分作品也會在瀏覽器的本機儲存空間保存偏好設定、分數或遊戲進度。", "你可以在瀏覽器設定中封鎖 Cookie 或清除本站資料。清除前請留意，這可能會一併刪除遊戲存檔，且無法復原。"],
    en: ["Language and saved games", "The site checks your browser’s language. When you choose a language, the tle-lang cookie remembers it for one year. Some demos also save preferences, scores or game progress in your browser’s local storage.", "You can block cookies or clear site data in your browser settings. Clearing site data may permanently erase your saved games."],
  },
  {
    zh: ["Google Analytics 4 網站分析", "只有在你同意後，本站才會載入 Google Analytics 4。Google 會使用分析 Cookie（如 _ga）區分瀏覽器和工作階段，處理頁面路徑、來源網站、語言、裝置資訊與互動事件，協助我了解讀者對哪些文章和作品有興趣。分析 Cookie 設定為一年，後續造訪可能更新期限。", "本站不會將遊戲暱稱、錄音或表單內容作為分析事件傳送，GA4 的廣告個人化功能也已關閉。你可以隨時在下方變更選擇。本站會以 Cookie 記住你的決定六個月。撤回同意將停止後續分析，不會刪除先前送出的資料。"],
    en: ["Google Analytics 4", "This site loads Google Analytics 4 only with your permission. Google uses analytics cookies such as _ga to distinguish browsers and sessions. Page paths, referring sites, language, device information and interactions help me understand which articles and demos visitors enjoy. Analytics cookies are set for one year and may be renewed on later visits.", "Analytics events exclude player names, recordings and form contents. Ad personalization is disabled for GA4. You can change your choice below at any time. A cookie remembers your choice for six months. Withdrawing consent stops future measurement without deleting data already sent."],
  },
  {
    zh: ["錄音與公開排行榜", "部分互動作品提供錄音功能。開始錄音前，瀏覽器會確認麥克風權限。錄音可能保存在這台裝置的瀏覽器中。你可以在網站設定中撤銷權限，並清除已儲存的資料。", "在《澆注》提交成績時，伺服器會收到暱稱、關卡、分數和操作紀錄，以驗證成績。每關排行榜會儲存並公開前十名的暱稱和分數。請避免使用真名或聯絡資訊。清除瀏覽器資料不會刪除公開排名。"],
    en: ["Recordings and public scores", "Some demos offer audio recording. Your browser checks microphone permission before recording starts. Recordings may be saved in the browser on this device. You can revoke permission and clear stored data in your browser’s site settings.", "When you submit an Iron Pour score, the server receives your nickname, level, score and gameplay inputs to verify the result. Each level’s public leaderboard stores and displays the top ten nicknames and scores. Avoid using your real name or contact details. Clearing browser data does not remove a public score."],
  },
  {
    zh: ["來信與聯絡表單", "透過電子郵件或 Google 表單聯絡我時，我會使用你提供的姓名、聯絡方式和訊息來回覆與跟進。請避免在訊息中填寫密碼或其他與問題無關的敏感資料。Google 也會依其隱私權政策處理表單資料。"],
    en: ["Email and contact forms", "When you email me or use Google Forms, I use the name, contact details and message you provide to respond and follow up. Please leave out passwords and sensitive information unrelated to your request. Google also processes form data under its privacy policy."],
  },
  {
    zh: ["Google AdSense 與廣告偏好", "部分獨立作品頁面含有 Google AdSense 廣告程式碼。上方的分析 Cookie 選項只控制 Google Analytics。投放廣告時，Google、廣告合作夥伴及其他第三方廣告商可能在你的瀏覽器設定或讀取 Cookie，並透過網路信標、IP 位址或裝置識別碼收集及分享資料，用於投放廣告、衡量成效及防範詐欺。", "在適用的同意設定下，這些服務可能根據你過去造訪本站和其他網站的紀錄提供個人化廣告。你可以在「我的廣告中心」關閉 Google 個人化廣告，也可以透過 YourAdChoices 管理參與廠商的廣告偏好。"],
    en: ["Google AdSense and ad preferences", "Some standalone pages include Google AdSense code. The analytics cookie setting above only controls Google Analytics. When ads are served, Google, its partners and other third-party vendors may set or read cookies in your browser. They may collect and share data through web beacons, IP addresses or device identifiers to deliver ads, measure performance and prevent fraud.", "Subject to applicable consent settings, these services may personalize ads based on past visits to this and other sites. You can turn off Google’s personalized ads in My Ad Center and manage preferences for participating vendors through YourAdChoices."],
  },
];

export default async function PrivacyPage() {
  const { en, t } = await siteCopy();
  const lang = en ? "en" : "zh";
  return (
    <main className={styles.policy}>
      <h1>{t("隱私權政策")}</h1>
      <time dateTime="2026-12-25">{en ? "Updated December 25, 2026" : "更新日期　2026 年 12 月 25 日"}</time>
      <p>{en
        ? "This policy covers The Lonesome Era, its blog and browser demos. External sites and downloadable apps such as Selfie Cat have their own privacy policies."
        : "本政策適用於 The Lonesome Era 網站、部落格及瀏覽器內的互動作品。外部網站和另行下載的 App（例如自拍貓）各有自己的隱私權政策。"}</p>
      {sections.map(section => {
        const [title, ...paragraphs] = section[lang];
        return (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map(text => <p key={text}>{text}</p>)}
            {title.startsWith("Google Analytics") && (
              <button type="button" data-analytics-settings hidden>
                {en ? "Manage analytics cookies" : "管理分析 Cookie"}
              </button>
            )}
          </section>
        );
      })}
      <ul>
        <li><a href="https://policies.google.com/privacy">{en ? "Google Privacy Policy" : "Google 隱私權政策"}</a></li>
        <li><a href="https://policies.google.com/technologies/partner-sites">{en ? "How Google uses data from partner sites" : "Google 如何使用合作網站的資料"}</a></li>
        <li><a href="https://myadcenter.google.com/">{en ? "My Ad Center" : "我的廣告中心"}</a></li>
        <li><a href="https://optout.aboutads.info/">YourAdChoices</a></li>
      </ul>
      <section>
        <h2>{en ? "Questions and data requests" : "隱私權問題與資料申請"}</h2>
        <p>{en
          ? "To ask about this policy or request access, correction or deletion of personal data you sent me, contact Kenny Lin at "
          : "如有隱私權疑問，或想查詢、更正或刪除曾提供給我的個人資料，請寫信給林中一，信箱為 "}
          <a href="mailto:argoskenny@gmail.com">argoskenny@gmail.com</a>{en ? "." : "。"}</p>
      </section>
    </main>
  );
}
