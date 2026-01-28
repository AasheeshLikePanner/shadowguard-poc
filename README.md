# ShadowGuard POC 🛡️

**ShadowGuard POC** is a professional-grade Shadow AI Monitoring & Security Browser Extension. It provides organizations with real-time visibility into unmanaged AI usage, detects sensitive data leaks (PII), and audits the browser ecosystem for rogue AI extensions.

## 🚀 Key Features

- **Stealth Interception Engine:** Uses a Dual-World Architecture (MAIN world hooks + ISOLATED bridge) to capture AI traffic (fetch/XHR) bypassing modern CSP restrictions.
- **Deep Intent Parsing:** Advanced JSON drill-down logic for Gemini (`f.req`), ChatGPT, and Claude to extract clean human text from complex technical payloads.
- **PII Breach Detection:** Real-time scanning for AWS keys, Stripe secrets, GitHub tokens, and PII (Emails, SSNs) hidden in encoded traffic.
- **Enterprise Governance Dashboard:** A sleek, Linear-style "Zinc" dashboard to visualize "Value Leak" (Market-equivalent spend) and audit security violations.
- **Shadow IT Auditor:** Automatically detects other unmanaged AI extensions (e.g., "AI Job Copilots") that pose silent data-scraping risks.
- **Privacy First:** All processing and storage happen locally within the browser (`chrome.storage.local`).

## 🛠️ Tech Stack

- **Framework:** React + TypeScript + Vite
- **Styling:** Tailwind CSS (Flat, Minimalist Design)
- **Icons:** Lucide React + Google Favicon API
- **Extension:** Manifest V3

## 📦 Installation (Developer Mode)

1. Clone the repository.
2. Install dependencies: `npm install`
3. Build the project: `npm run build`
4. Open Chrome and navigate to `chrome://extensions/`.
5. Enable **Developer mode** (top right).
6. Click **Load unpacked** and select the `dist` folder.

## 📖 Usage

1. **Monitor:** Start using Gemini or ChatGPT as usual.
2. **Alert:** Open the ShadowGuard popup to see live "Market Value" tracking and any "Breach Risk" alerts.
3. **Audit:** Click **Insights Dashboard** to view the full-screen activity feed, inspect parsed intent, or export a security audit log.

## 🛡️ Governance Use Case

Companies are often unaware that employees use personal/free AI accounts, which grants AI providers the right to train on company data. ShadowGuard quantifies this risk by:
1. Identifying **Personal vs. Corporate** usage.
2. Showing the **Financial Value** of traffic being sent over unmanaged channels.
3. Providing **Forensic Detail** via the Payload Inspector to see exactly what was shared.

---
*Built as a Proof of Concept for the AI Governance & Security community.*