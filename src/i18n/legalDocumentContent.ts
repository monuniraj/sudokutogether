import { Language } from "./translations";

export type ContactTopicId = "bug" | "privacy" | "deletion";

export interface LabeledText {
  label: string;
  text: string;
}

export interface LegalDocumentLocaleContent {
  metaLine: string;
  privacy: {
    title: string;
    intro: string;
    s1Header: string;
    s1Intro: string;
    s1LocalStorage: LabeledText;
    s1Firestore: {
      label: string;
      intro: string;
      bullets: string[];
    };
    s1Fcm: LabeledText & {
      controlLabel: string;
      controlText: string;
    };
    s1Auth: LabeledText;
    s1ServerLogs: LabeledText;
    s2Header: string;
    s2P1: string;
    s2P2: string;
    s2BoxTitle: string;
    s2BoxIntro: string;
    s2AndroidAaid: LabeledText;
    s2GooglePartnerSitesLabel: string;
    s2Portals: Array<{ name: string; url: string }>;
    s2Quality: LabeledText;
    s3Header: string;
    s3Intro: string;
    s3BoxTitle: string;
    s3InApp: LabeledText;
    s3Email: LabeledText;
    s3RightsIntro: string;
    s3RightsBullets: [LabeledText, LabeledText, LabeledText];
    s4Header: string;
    s4Text: string;
    s5Header: string;
    s5Text: string;
    s6Header: string;
    s6Text: string;
    s7Header: string;
    s7Intro: string;
    s7TurnaroundLabel: string;
    s7TurnaroundValue: string;
  };
  terms: {
    title: string;
    intro: string;
    s1Header: string;
    s1Text: string;
    s2Header: string;
    s2Intro: string;
    s2BoxTitle: string;
    s2Bullets: [LabeledText, LabeledText, LabeledText, LabeledText, LabeledText];
    s2Penalty: LabeledText;
    s3Header: string;
    s3Intro: string;
    s3Bullets: [LabeledText, LabeledText, LabeledText, LabeledText, LabeledText];
    s4Header: string;
    s4Text: string;
    s5Header: string;
    s5Text: string;
    s6Header: string;
    s6Text: string;
    s7Header: string;
    s7Text: string;
    s8Header: string;
    s8Intro: string;
    s8TurnaroundLabel: string;
    s8TurnaroundValue: string;
  };
  contactComposer: {
    sectionLabel: string;
    helperText: string;
    subjectLabel: string;
    messageLabel: string;
    copyMessageBtn: string;
    messageCopiedBtn: string;
    copyEmailBtn: string;
    emailCopiedBtn: string;
    openPrivacyBtn: string;
    openDeleteSettingsBtn: string;
    topics: Record<ContactTopicId, { label: string; subject: string; body: string }>;
  };
  about: {
    publisherBadge: string;
    publisherHeader: string;
    publisherText: string;
    engineHeader: string;
    engineIntro: string;
    difficultySpecs: Array<{
      level: "EASY" | "MEDIUM" | "HARD" | "EXPERT";
      label: string;
      cluesBadge: string;
      summary: string;
    }>;
    multiplayerHeader: string;
    multiplayerText: string;
    assistantsText: string;
    exploreHeader: string;
    exploreRulesLabel: string;
    exploreSolverLabel: string;
    exploreDailyLabel: string;
    exploreContactLabel: string;
  };
}

export const GOOGLE_PARTNER_SITES_URL = "https://policies.google.com/technologies/partner-sites";

const OPT_OUT_PORTALS: Array<{ name: string; url: string }> = [
  { name: "Google Ads Settings", url: "https://adssettings.google.com" },
  { name: "Network Advertising Initiative (NAI)", url: "https://www.networkadvertising.org" },
  { name: "Digital Advertising Alliance (DAA / AboutAds)", url: "https://www.aboutads.info/choices" },
  { name: "European Interactive Digital Advertising Alliance (EDAA)", url: "https://www.youronlinechoices.eu/" },
];

export const LEGAL_DOCUMENT_CONTENT: Record<Language, LegalDocumentLocaleContent> = {
  en: {
    metaLine: "Effective Date: August 12, 2026 | Version: 1.0.3 | Platform: Web & Android App",
    privacy: {
      title: "Privacy Policy",
      intro:
        "At Mo Logic (operating Sudoku Sync, Block Sync, Memory Sync, and all connected puzzle games, cross-game multiplayer rooms, web portals at https://sudokusync.com, and official Android mobile applications), we consider the privacy of our visitors and players to be of extreme importance. This Privacy Policy document describes in comprehensive detail the types of information collected, stored, and processed across the Mo Logic platform, and how we uphold global privacy standards including the General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA/CPRA), the Children's Online Privacy Protection Act (COPPA), Google Play Store Data Safety Policies, Google AdSense Program Policies, and Google AdMob Policies.",
      s1Header: "1. Information Collection & Storage Architecture",
      s1Intro:
        "We operate on strict data minimization principles, clearly distinguishing between client-only local data and cloud database records:",
      s1LocalStorage: {
        label: "Client-Side Local Storage (Browser & Device Only):",
        text: "Standard browser localStorage is used strictly on your device to persist UI preferences (Dark Mode, sound synthesis, haptics), mistake counter limits, timer visibility, active Sudoku board states/notes, saved Block Sync runs, Memory Sync sessions/daily streaks, and single-player progress. This data remains on your device and is never sold, shared, or transmitted to third-party marketing entities.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (Real-Time Multiplayer & Leaderboards):",
        intro:
          "When participating in multiplayer rooms, challenges, or global matches across Mo Logic games, the following non-sensitive game parameters are stored on Google Cloud Firestore:",
        bullets: [
          "Anonymous Challenge / Room ID, seed number, and difficulty or mode level.",
          "Player display nickname (user-chosen alphanumeric string) and user ID.",
          "Match performance metrics: Completion time (seconds), mistake/move count, accuracy, and win/loss completion status.",
          "Cross-game multiplayer room telemetry across Mo Logic titles (including game type such as sudoku, blocks, or memory, modes such as Classic, Time Rush, Smart Pairs, or Flash Match, scores, and room standings) visible to room participants and Recent Players, with automatic room expiry and cleanup.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) & Device Identifiers:",
        text: "When notification permissions are granted, an anonymous Firebase Cloud Messaging (FCM) registration token and anonymous device identifier are generated strictly to deliver real-time challenge invites, opponent duel alerts, and match completion updates. Push tokens are never used for cross-app tracking, device fingerprinting, behavioral profiling, or unsolicited advertising.",
        controlLabel: "User Control & Revocation:",
        controlText:
          'Players maintain total control over notifications and may enable or disable notifications at any time via the in-game toggle under Settings -> "Push Notifications" or through the operating system / web browser application settings.',
      },
      s1Auth: {
        label: "Firebase Authentication & Cloud Synchronization (Optional):",
        text: "When players choose to sign in with Google via Firebase Authentication (Google OAuth), we receive basic profile identity credentials (Display Name, Email address, and unique authentication User ID) solely to authenticate user sessions, securely synchronize personal stats and puzzle records across devices, and manage player profile settings. Anonymous Guest sessions run in a physically isolated local vault and never write to private authenticated user profiles without explicit sign-in. We do NOT collect, access, or store passwords, contacts, personal device files, or financial details. Authentication credentials are used strictly for game functionality and cross-device continuity, and are never sold, rented, or shared with third-party advertisers.",
      },
      s1ServerLogs: {
        label: "Infrastructure & Diagnostic Server Logs:",
        text: "Standard web server request logs (including IP addresses, browser user-agent, timestamps, and rate limiting metrics) are processed automatically by Google Firebase Hosting and our Express server solely for operational security, DDoS prevention, and rate-limiting integrity.",
      },
      s2Header: "2. Advertising, Google AdSense, AdMob SDK, AAID & Google UMP Consent",
      s2P1: "We partner with Google LLC to keep Mo Logic games (including Sudoku Sync, Block Sync, and Memory Sync) free across platforms using Google AdSense on the web and the Google AdMob SDK in our official Android mobile application. Depending on your region and privacy choices, Google and third-party ad partners may serve either personalized ads (based on prior visits or app activity) or non-personalized / limited ads (contextual ads served when you decline personalized ad consent or opt out). On the web, Google and third-party vendors use cookies (including the DoubleClick / DART cookie), web beacons, and device identifiers to measure ad performance and deliver ads. On Android, the AdMob SDK may process the Android Advertising ID (AAID), app interaction events, and diagnostic signals for ad delivery, frequency capping, and fraud prevention.",
      s2P2: "Before requesting ads for users in regulated jurisdictions (including the EEA, the UK, and Switzerland), our mobile app uses the Google UMP (User Messaging Platform) Consent SDK to present a clear privacy choices dialog so you can grant, manage, or withdraw your consent at any time. If you decline personalized ads, only non-personalized / limited ads are served where permitted. You can review or revoke your ad consent at any time in Sudoku Sync via Settings -> \"Ad Privacy & Consent Preferences\", or in Block Sync and Memory Sync via Settings -> \"Account & Legal\" -> \"Ad Privacy & Consent Preferences\". On the web, visitors in the EEA, the UK, and Switzerland can also manage or withdraw ad consent at any time through Google's Web Consent Management Platform (CMP) and/or their browser cookie settings.",
      s2BoxTitle: "Advertising Transparency, AAID Controls & Opt-Out Portals:",
      s2BoxIntro:
        "Google's use of advertising cookies, including the DoubleClick cookie (DART cookie), enables it and its partners to serve ads to our users based on their visit to our sites and/or other sites on the Internet. Users may opt out of personalized advertising, reset/delete their mobile advertising ID, or manage cookie/consent preferences at any time:",
      s2AndroidAaid: {
        label: "Android Advertising ID (AAID) Opt-Out / Reset:",
        text: "Open Android Settings -> Google -> Ads (or Settings -> Privacy -> Ads) to reset your Advertising ID or opt out of Ads Personalization.",
      },
      s2GooglePartnerSitesLabel: "How Google uses information from sites or apps that use our services",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "Ad Traffic & Quality Protection:",
        text: "Automated bots, click-farms, repeated manual ad clicks, ad-block tampering, or proxy manipulations are strictly prohibited and actively filtered to preserve ecosystem integrity.",
      },
      s3Header: "3. Right to Erasure / Account & Data Deletion (Google Play & Global Privacy Standards)",
      s3Intro:
        "Under global privacy frameworks (GDPR, CCPA/CPRA, DPDP) and Google Play Store Data Safety Guidelines, every player maintains the absolute right to request the permanent deletion of their account, gameplay records, and associated personal or telemetry data.",
      s3BoxTitle: "Account & Data Deletion Methods:",
      s3InApp: {
        label: "Directly In-App (Instant Self-Service):",
        text: 'In Sudoku Sync, open Settings -> SUPPORT & ABOUT -> "Delete Account & All Data". In Block Sync and Memory Sync, open Settings -> "Account & Legal" -> "Delete Mo Logic Account (All Games)". This immediately purges your Firestore cloud profile, real-time presence documents, active multiplayer room player documents, stored FCM push notification tokens, device localStorage and sessionStorage cache, and revokes your authentication session.',
      },
      s3Email: {
        label: "Web & Email Request (Alternative Channel):",
        text: "If you cannot access the application or have uninstalled it, you may submit a data deletion request by contacting sudokutogethermode@gmail.com (use Contact Support to copy the email or message template). Please provide your player display name or associated email address. Deletion requests are processed and confirmed within 24 to 48 business hours.",
      },
      s3RightsIntro: "Additional statutory rights for users in the EEA, UK, and worldwide include:",
      s3RightsBullets: [
        {
          label: "Right of Access:",
          text: "Request a copy of your stored player and leaderboard records.",
        },
        {
          label: "Right to Rectification:",
          text: "Update or modify your player display nickname at any time in-game.",
        },
        {
          label: "Right to Restriction & Data Portability:",
          text: "Request limitations on processing or export of your match telemetry.",
        },
      ],
      s4Header: "4. California Privacy Rights (CCPA / CPRA)",
      s4Text:
        "Under the California Consumer Privacy Act as amended by the CPRA, California residents are entitled to know what data categories are collected and to request data deletion. We do NOT sell or share your personal information with third parties for monetary or commercial consideration.",
      s5Header: "5. Children's Privacy Protection (COPPA)",
      s5Text:
        "Protecting the privacy of young children is especially important. Mo Logic games (including Sudoku Sync, Block Sync, and Memory Sync) do not knowingly collect or solicit personally identifiable information from children under the age of 13 (or under 16 in the EEA/UK). Our games do not require real names, physical addresses, or phone numbers to play. If a parent or guardian believes their child has submitted personal information to our servers, please contact us immediately at sudokutogethermode@gmail.com and we will expeditiously remove such records.",
      s6Header: "6. Data Retention & Security Controls",
      s6Text:
        "Multiplayer rooms expire automatically and challenge match records older than 30 days are pruned automatically from our databases. All client-to-server traffic is encrypted in transit using industry-standard TLS/HTTPS protocols. Strict Firestore security rules enforce document-level ownership and prevent unauthorized data tampering.",
      s7Header: "7. Contact Us",
      s7Intro:
        "For any questions regarding this Privacy Policy or our data handling practices, please contact our Data Protection desk:",
      s7TurnaroundLabel: "Response Turnaround:",
      s7TurnaroundValue: "Within 24 to 48 business hours.",
    },
    terms: {
      title: "Terms of Service",
      intro:
        "By accessing, browsing, installing, or playing any game on the Mo Logic multi-game puzzle platform — including Sudoku Sync, Block Sync, Memory Sync, and future Mo Logic games (accessible from https://sudokusync.com or our official Android application) — you agree to be bound by these Terms of Service, all applicable laws and regulations, and agree that you are responsible for compliance with any applicable local laws. If you do not agree with any of these terms, you are prohibited from using or accessing this application.",
      s1Header: "1. Description of Service & Free Access",
      s1Text:
        'Mo Logic provides free-to-play digital logic, block-placement, and memory puzzle games (including Sudoku Sync, Block Sync, Memory Sync, and upcoming titles), deterministic seeded matchmaking rooms, real-time leaderboards, and training tools. The service is provided on an "AS IS" and "AS AVAILABLE" basis. We reserve the right to modify, update, or discontinue features of our games at any time without prior notice, and joining newer games or multiplayer rooms may require updating to the latest app version (Update Required compatibility guard).',
      s2Header: "2. Fair Play, Anti-Cheat & Community Standards",
      s2Intro:
        "Mo Logic is committed to maintaining an honest, merit-based puzzle ecosystem across Sudoku Sync, Block Sync, Memory Sync, and future Mo Logic releases. To ensure a fair and enjoyable environment for all players across single-player leaderboards and real-time multiplayer rooms, you agree strictly to abide by our Fair Play standards:",
      s2BoxTitle: "Fair Play & Anti-Cheat Policy:",
      s2Bullets: [
        {
          label: "No Automated Bots or Solvers:",
          text: "You may not deploy automated bots, algorithmic solving scripts, auto-clickers, or headless browsers to solve puzzles or simulate gameplay.",
        },
        {
          label: "No Client Tampering or Memory Injection:",
          text: "You may not modify client-side application code, inject scripts or debugging tools, alter memory values, or tamper with runtime variables to artificially accelerate completion times or bypass puzzle rules.",
        },
        {
          label: "No Network or API Manipulation:",
          text: "You may not intercept, forge, replay, or flood sync packets, manipulate multiplayer matchmaking, or falsify match results.",
        },
        {
          label: "Appropriate Player Nicknames:",
          text: "Offensive, vulgar, defamatory, or abusive display names are strictly prohibited. Automated profanity filters and alphanumeric validation are enforced on all player profiles.",
        },
        {
          label: "Zero Ad-Fraud:",
          text: "Engaging in automated, fraudulent, or deceptive clicks on advertisements is strictly prohibited.",
        },
      ],
      s2Penalty: {
        label: "Penalties for Violation:",
        text: "Any detection of cheat scripts, memory manipulation, or unauthorized tampering results in immediate disqualification of solve times, removal from public leaderboards, and temporary or permanent suspension of player profiles and device access.",
      },
      s3Header: "3. Cloud Account & Synchronization Usage",
      s3Intro:
        "Players may choose to access Mo Logic games (Sudoku Sync, Block Sync, Memory Sync, and connected titles) as a guest or connect their personal Google Account for enhanced functionality:",
      s3Bullets: [
        {
          label: "Cross-Device Synchronization:",
          text: "Linking a Google Account enables secure cloud synchronization of your personal statistics, solve history, best completion times, custom preferences, and saved puzzle states across multiple web browsers and Android devices.",
        },
        {
          label: "Account Confidentiality & Responsibility:",
          text: "You are responsible for maintaining the confidentiality and security of your Google account credentials. All activities occurring under your authenticated session are your sole responsibility.",
        },
        {
          label: "Personal, Non-Commercial Use:",
          text: "Cloud synchronization is provided solely for personal, lawful entertainment and skill development. Commercial exploitation, automated account generation, or sharing credentials to manipulate multiplayer records is prohibited.",
        },
        {
          label: "Service Availability & Termination:",
          text: "Cloud synchronization is provided on a reliable best-effort basis. We reserve the right to suspend or terminate cloud synchronization features or revoke account access if malicious activity, data corruption attempts, or terms violations are detected.",
        },
        {
          label: "Self-Service Account & Data Deletion:",
          text: 'You retain complete control over your cloud data. You may disconnect synchronization or permanently purge your cloud profile, match records, stored push notification tokens, and local storage cache at any time directly in the app under Settings -> Support & Info -> "Delete Account & Data", or by submitting a written request to sudokutogethermode@gmail.com.',
        },
      ],
      s4Header: "4. Intellectual Property Rights",
      s4Text:
        "All game logic engines, procedural sound synthesis code, user interface designs, Mo Logic Design System tokens, graphics, logos, and software code across Sudoku Sync, Block Sync, Memory Sync, and future Mo Logic games are the intellectual property of Mo Logic and protected by international copyright and trademark laws.",
      s5Header: "5. Third-Party Advertisements (AdSense & AdMob)",
      s5Text:
        "The service is kept free via Google AdSense on Web and the Google AdMob SDK (including optional interstitial or rewarded video ads, subject to Google UMP consent in applicable regions) on Android. We do not control or endorse the content of third-party advertisements or external links. Any interactions or transactions with advertised third parties are solely between you and the respective advertiser.",
      s6Header: "6. Disclaimer of Warranties & Limitation of Liability",
      s6Text:
        "The materials and software across Mo Logic (including Sudoku Sync, Block Sync, and Memory Sync) are provided on an 'as is' basis. Mo Logic makes no warranties, expressed or implied, and hereby disclaims all other warranties including, without limitation, implied warranties of merchantability, fitness for a particular purpose, or non-infringement. In no event shall Mo Logic or its developers be liable for any damages (including, without limitation, damages for loss of data or profit) arising out of the use or inability to use our games.",
      s7Header: "7. Account Deletion & Termination",
      s7Text:
        'You may stop using the application at any time. You can delete all your stored profile data instantly using the in-app "Delete Account & Data" button under Settings, which purges all cloud records, stored push notification tokens, and local storage. We reserve the right to ban or remove player nicknames or access for users who violate these Terms of Service.',
      s8Header: "8. Contact Us",
      s8Intro: "If you have questions or legal notices regarding these Terms of Service, please contact us:",
      s8TurnaroundLabel: "Response Turnaround:",
      s8TurnaroundValue: "Within 24 to 48 business hours.",
    },
    contactComposer: {
      sectionLabel: "Support Message Composer",
      helperText:
        "Pick a topic to generate a ready-to-send message, edit if needed, and copy the full message or support email cleanly without opening a blank browser window.",
      subjectLabel: "Subject",
      messageLabel: "Message Template",
      copyMessageBtn: "Copy Message",
      messageCopiedBtn: "Message Copied",
      copyEmailBtn: "Copy Email",
      emailCopiedBtn: "Email Copied",
      openPrivacyBtn: "Open Privacy & Ad/UMP Opt-Out",
      openDeleteSettingsBtn: "Go to Settings -> Delete Account & Data",
      topics: {
        bug: {
          label: "Bug Report",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "App Version: v1.0.3\nGame (Sudoku Sync / Block Sync / Memory Sync): \nPlatform (Web / Android): \nScreen or Feature: \nSteps to Reproduce: \nExpected vs Actual Result: ",
        },
        privacy: {
          label: "Privacy / UMP Consent",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "App Version: v1.0.3\nGame (Sudoku Sync / Block Sync / Memory Sync): \nPlatform (Web / Android): \nTopic (GDPR / CCPA / AdSense / AdMob AAID / UMP Consent): \nDetails of Request: ",
        },
        deletion: {
          label: "Account & Data Deletion",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "App Version: v1.0.3\nPlayer Display Name / Email: \nRequest: Please permanently delete my Mo Logic (Sudoku Sync, Block Sync & Memory Sync) Firestore profile, leaderboard/match records, and push notification tokens.",
        },
      },
    },
    about: {
      publisherBadge: "Published by Mo Logic",
      publisherHeader: "Independent Puzzle Studio & Editorial Standards",
      publisherText:
        "Mo Logic develops and independently publishes Sudoku Sync, Block Sync, and Memory Sync across Web (https://sudokusync.com, /blocks, and /memory) and Google Play Android (com.mologic.sudokusync) within one unified puzzle ecosystem. Alongside classic 9x9 Sudoku, Block Sync delivers 9x9 block placement with 3x3 clears (Classic & Time Rush), while Memory Sync offers Classic Pairs, Smart Pairs, and 3-wave Flash Match — all built with a borderless pastel design system, Light/Dark themes, and offline persistence.",
      engineHeader: "Deterministic 9x9 Puzzle Engine & Verified Clue Tiers",
      engineIntro:
        "Every classic 9x9 board is produced by our seeded Mulberry32 PRNG generator and checked by our human-logic difficulty engine plus bitmask MRV solver verification to guarantee a mathematically unique single solution before play begins:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Easy",
          cluesBadge: "51 Clues",
          summary: "Row, column, and 3x3 box Singles designed for relaxed warm-up solving.",
        },
        {
          level: "MEDIUM",
          label: "Medium",
          cluesBadge: "39 Clues",
          summary: "Balanced multi-step scanning across intersecting rows, columns, and boxes.",
        },
        {
          level: "HARD",
          label: "Hard",
          cluesBadge: "30 Clues",
          summary: "Pairs, pointing intersections, and candidate note workflows with Auto-Notes support.",
        },
        {
          level: "EXPERT",
          label: "Expert",
          cluesBadge: "25 Clues",
          summary: "Deep candidate deduction chains, X-Wing patterns, and minimal starting clues.",
        },
      ],
      multiplayerHeader: "Unified Cross-Game Live & Asynchronous Multiplayer",
      multiplayerText:
        "Under one shared Mo Logic multiplayer ecosystem, compete in Sudoku Sync (same 9x9 seed), Block Sync (Classic & Time Rush), or Memory Sync (Classic Pairs, Smart Pairs, and Flash Match) using 6-digit Room Codes, optional PIN locks, and ?room= share links. Signed-in Google players sync stats across games, manage Friends & Recent Players, and toggle Ghost Mode anytime.",
      assistantsText:
        "Seven verified Smart Assistants tailor the board to your style: Highlight Identical Numbers, Show Remaining Numbers, Highlight Related Area, Auto-Switch Completed Numbers, Auto-Remove Notes, Auto-Notes (Hard and Expert modes), and Fast Fill (Number-First), paired with configurable mistake limits and timer toggles.",
      exploreHeader: "Explore Rules, Tools & Support",
      exploreRulesLabel: "Rules & Strategies Hub",
      exploreSolverLabel: "Interactive Sudoku Solver",
      exploreDailyLabel: "Daily Challenge",
      exploreContactLabel: "Contact & Data Support",
    },
  },

  hi: {
    metaLine: "प्रभावी तिथि: 12 अगस्त 2026 | वर्ज़न: 1.0.3 | प्लेटफॉर्म: वेब और Android ऐप",
    privacy: {
      title: "प्राइवेसी पॉलिसी",
      intro:
        "Mo Logic (जो Sudoku Sync, Block Sync, Memory Sync और सभी जुड़े हुए पज़ल गेम्स, क्रॉस-गेम मल्टीप्लेयर रूम्स, https://sudokusync.com वेब पोर्टल और ऑफिशियल Android ऐप्स संचालित करता है) पर हम अपने सभी विज़िटर्स और प्लेयर्स की प्राइवेसी को सबसे ज़्यादा अहमियत देते हैं। यह प्राइवेसी पॉलिसी बताती है कि पूरे Mo Logic इकोसिस्टम में कौनसा डेटा कलेक्ट, स्टोर और प्रोसेस होता है, और हम GDPR, California Consumer Privacy Act (CCPA/CPRA), COPPA, Google Play Store Data Safety Policies, Google AdSense Program Policies और Google AdMob Policies को कैसे फॉलो करते हैं।",
      s1Header: "1. जानकारी कलेक्शन और स्टोरेज आर्किटेक्चर",
      s1Intro:
        "हम सख्त डेटा मिनिमाइज़ेशन फॉलो करते हैं और डिवाइस-लोकल डेटा तथा क्लाउड डेटाबेस रिकॉर्ड्स के बीच साफ अंतर रखते हैं:",
      s1LocalStorage: {
        label: "क्लाइंट-साइड लोकल स्टोरेज (सिर्फ ब्राउज़र और डिवाइस):",
        text: "आपके डिवाइस पर ब्राउज़र localStorage सिर्फ UI प्रेफरेंसेस (डार्क मोड, साउंड सिंथेसिस, हैप्टिक्स), मिस्टेक लिमिट, टाइमर विज़िबिलिटी, एक्टिव Sudoku बोर्ड/नोट्स, सेव्ड Block Sync सोलो व रूम रन और Memory Sync सेशंस व डेली स्ट्रीक को याद रखने के लिए यूज़ होता है। यह डेटा आपके डिवाइस पर ही रहता है और कभी किसी थर्ड-पार्टी मार्केटिंग एजेंसी को बेचा या शेयर नहीं किया जाता।",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (रियल-टाइम मल्टीप्लेयर और लीडरबोर्ड):",
        intro:
          "Mo Logic गेम्स में मल्टीप्लेयर रूम्स, चैलेंजेज़ या ग्लोबल मैचेज़ खेलते समय सिर्फ नॉन-सेंसिटिव गेम पैरामीटर्स Google Cloud Firestore पर सेव होते हैं:",
        bullets: [
          "एनोनिमस चैलेंज / रूम ID, पज़ल सीड नंबर और डिफिकल्टी या मोड लेवल।",
          "प्लेयर डिस्प्ले निकनेम (यूज़र का चुना हुआ अल्फ़ान्यूमेरिक नाम) और यूज़र ID।",
          "मैच परफॉर्मेंस मेट्रिक्स: कम्प्लीशन टाइम (सेकंड्स), मिस्टेक/मूव काउंट, सटीकता और जीत/हार स्टेटस।",
          "Mo Logic गेम्स के क्रॉस-गेम मल्टीप्लेयर रूम डेटा (जैसे game type sudoku / blocks / memory, मोड Classic / Time Rush / Smart Pairs / Flash Match, स्कोर और रूम स्टैंडिंग्स) जो रूम में शामिल प्लेयर्स और Recent Players को दिखते हैं, और समय पूरा होने पर रूम्स अपने आप एक्सपायर व क्लियर हो जाते हैं।",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) और डिवाइस आइडेंटिफायर्स:",
        text: "जब आप नोटिफिकेशन परमिशन देते हैं, तब सिर्फ रियल-टाइम चैलेंज इनवाइट्स, डुएल अलर्ट्स और मैच अपडेट्स भेजने के लिए एक एनोनिमस FCM टोकन और एनोनिमस डिवाइस ID जेनरेट होता है। पुश टोकन्स कभी क्रॉस-ऐप ट्रैकिंग, डिवाइस फिंगरप्रिंटिंग या अनचाहे ऐड्स के लिए यूज़ नहीं होते।",
        controlLabel: "यूज़र कंट्रोल और बंद करने का विकल्प:",
        controlText:
          'आप कभी भी सेटिंग्स -> "पुश नोटिफिकेशन" टॉगल या अपने Android / वेब ब्राउज़र सेटिंग्स से नोटिफिकेशन को बंद या चालू कर सकते हैं।',
      },
      s1Auth: {
        label: "Firebase Authentication और क्लाउड सिंक (ऑप्शनल):",
        text: "अगर आप Firebase Authentication (Google OAuth) से Google Sign-In करते हैं, तो हमें सिर्फ बेसिक प्रोफाइल आइडेंटिटी (डिस्प्ले नेम, ईमेल और यूज़र ID) मिलती है ताकि आपका सेशन वेरिफाई हो और स्टैट्स/सेव्ड पज़ल्स सभी डिवाइस पर सिंक हो सकें। एनोनिमस गेस्ट सेशंस बिल्कुल अलग आइसोलेटेड लोकल वॉल्ट में चलते हैं और बिना साइन-इन किए प्राइवेट यूज़र प्रोफाइल्स में कुछ राइट नहीं करते। हम कभी पासवर्ड, कॉन्टैक्ट्स, पर्सनल फाइल्स या फाइनेंशियल डिटेल्स कलेक्ट नहीं करते और न ही किसी एडवरटाइज़र के साथ ऑथ डेटा शेयर करते हैं।",
      },
      s1ServerLogs: {
        label: "इंफ्रास्ट्रक्चर और डायग्नोस्टिक सर्वर लॉग्स:",
        text: "Google Firebase Hosting और हमारा Express सर्वर ऑपरेशनल सिक्योरिटी, DDoS प्रोटेक्शन और रेट-लिमिटिंग के लिए स्टैंडर्ड वेब सर्वर रिक्वेस्ट लॉग्स (IP एड्रेस, ब्राउज़र यूज़र-एजेंट, टाइमस्टैम्प) अपने आप प्रोसेस करते हैं।",
      },
      s2Header: "2. विज्ञापन, Google AdSense, AdMob SDK, AAID और Google UMP कंसेंट",
      s2P1: "Mo Logic गेम्स (Sudoku Sync, Block Sync और Memory Sync समेत) को फ्री रखने के लिए हम Google LLC की सर्विसेज़ यूज़ करते हैं — वेब पर Google AdSense और ऑफिशियल Android ऐप में Google AdMob SDK। आपके रीजन और प्राइवेसी चॉइस के आधार पर Google और पार्टनर नेटवर्क पर्सनलाइज़्ड ऐड्स या नॉन-पर्सनलाइज़्ड / लिमिटेड ऐड्स (जब आप पर्सनलाइज़्ड कंसेंट अस्वीकार या opt-out करते हैं) दिखा सकते हैं। वेब पर कुकीज़ (DoubleClick / DART cookie समेत), वेब बीकन्स और डिवाइस आइडेंटिफायर्स यूज़ होते हैं, और Android पर AdMob SDK ऐड डिलीवरी, फ्रीक्वेंसी कैपिंग और फ्रॉड प्रिवेंशन के लिए Android Advertising ID (AAID), ऐप इंटरैक्शन इवेंट्स और डायग्नोस्टिक सिग्नल्स प्रोसेस कर सकता है।",
      s2P2: "रेगुलेटेड रीजन (जैसे EEA, UK और स्विट्ज़रलैंड) में ऐड्स रिक्वेस्ट करने से पहले हमारा मोबाइल ऐप Google UMP (User Messaging Platform) Consent SDK से क्लियर प्राइवेसी चॉइस डायलॉग दिखाता है। अगर आप पर्सनलाइज़्ड ऐड्स नहीं चुनते, तो केवल नॉन-पर्सनलाइज़्ड / लिमिटेड ऐड्स दिखाए जाते हैं। आप कभी भी Sudoku Sync में सेटिंग्स -> \"ऐड प्राइवेसी और कंसेंट सेटिंग्स\" या Block Sync और Memory Sync में सेटिंग्स -> \"अकाउंट और कानूनी\" -> \"ऐड प्राइवेसी और कंसेंट सेटिंग्स\" से अपनी कंसेंट बदल या वापस ले सकते हैं। वेब पर EEA, UK और स्विट्ज़रलैंड के विज़िटर्स कभी भी Google के Web Consent Management Platform (CMP) और/या अपने ब्राउज़र की कुकी सेटिंग्स से ऐड कंसेंट मैनेज या वापस ले सकते हैं।",
      s2BoxTitle: "विज्ञापन ट्रांसपेरेंसी, AAID कंट्रोल्स और Opt-Out पोर्टल्स:",
      s2BoxIntro:
        "Google की एडवरटाइजिंग कुकीज़ (DART कुकी समेत) आपकी विज़िट्स के आधार पर ऐड्स दिखाने में मदद करती हैं। आप कभी भी पर्सनलाइज़्ड ऐड्स बंद कर सकते हैं, AAID रीसेट कर सकते हैं या कुकी प्रेफरेंसेस मैनेज कर सकते हैं:",
      s2AndroidAaid: {
        label: "Android Advertising ID (AAID) Opt-Out / रीसेट:",
        text: "अपने Android फोन में Settings -> Google -> Ads (या Settings -> Privacy -> Ads) खोलकर Advertising ID रीसेट करें या Ads Personalization बंद करें।",
      },
      s2GooglePartnerSitesLabel: "हमारी सर्विसेज़ यूज़ करने वाली साइट्स या ऐप्स से Google जानकारी कैसे यूज़ करता है",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "ऐड ट्रैफिक और क्वालिटी प्रोटेक्शन:",
        text: "ऑटोमेटेड बॉट्स, क्लिक-फार्म्स, बार-बार मैनुअल ऐड क्लिक्स, ऐड-ब्लॉक टैम्परिंग या प्रॉक्सी मैनिपुलेशन बिल्कुल मना है और फ़िल्टर किया जाता है।",
      },
      s3Header: "3. डेटा मिटाने का अधिकार / अकाउंट और डेटा डिलीशन (Google Play और ग्लोबल स्टैंडर्ड्स)",
      s3Intro:
        "GDPR, CCPA/CPRA, DPDP और Google Play Store Data Safety Guidelines के तहत हर प्लेयर को अपना अकाउंट, गेम रिकॉर्ड्स और टेलीमेट्री डेटा हमेशा के लिए डिलीट करने का पूरा अधिकार है।",
      s3BoxTitle: "अकाउंट और डेटा डिलीशन के तरीके:",
      s3InApp: {
        label: "सीधे ऐप के अंदर (इंस्टेंट सेल्फ-सर्विस):",
        text: 'Sudoku Sync में सेटिंग्स -> सपोर्ट और जानकारी -> "अकाउंट और डेटा डिलीट करें" खोलें, या Block Sync और Memory Sync में सेटिंग्स -> "अकाउंट और कानूनी" -> "Mo Logic अकाउंट हटाएँ (सभी गेम्स)" पर टैप करें। इससे तुरंत आपका Firestore क्लाउड प्रोफाइल, प्रेजेंस डॉक्यूमेंट्स, एक्टिव मल्टीप्लेयर प्लेयर डॉक्यूमेंट्स, FCM टोकन्स और डिवाइस का localStorage / sessionStorage कैश हमेशा के लिए डिलीट हो जाता है और सेशन साइन आउट हो जाता है।',
      },
      s3Email: {
        label: "वेब और ईमेल रिक्वेस्ट (वैकल्पिक तरीका):",
        text: "अगर आप ऐप एक्सेस नहीं कर पा रहे हैं या ऐप अनइंस्टॉल कर दिया है, तो sudokutogethermode@gmail.com पर डिलीशन रिक्वेस्ट भेजें (ईमेल या टेम्पलेट कॉपी करने के लिए हमसे संपर्क करें पेज यूज़ करें)। अपना प्लेयर डिस्प्ले नेम या ईमेल बताएँ; 24 से 48 बिज़नेस आवर्स में डिलीशन कन्फर्म कर दिया जाएगा।",
      },
      s3RightsIntro: "EEA, UK और ग्लोबल यूज़र्स के लिए अतिरिक्त कानूनी अधिकार:",
      s3RightsBullets: [
        {
          label: "डेटा एक्सेस का अधिकार (Right of Access):",
          text: "अपने स्टोर्ड प्लेयर और लीडरबोर्ड रिकॉर्ड्स की कॉपी माँगने का अधिकार।",
        },
        {
          label: "सुधार का अधिकार (Right to Rectification):",
          text: "ऐप के अंदर कभी भी अपना प्लेयर डिस्प्ले निकनेम अपडेट करने का अधिकार।",
        },
        {
          label: "डेटा लिमिट और पोर्टेबिलिटी का अधिकार:",
          text: "डेटा प्रोसेसिंग पर लिमिट लगाने या मैच टेलीमेट्री एक्सपोर्ट माँगने का अधिकार।",
        },
      ],
      s4Header: "4. कैलिफ़ोर्निया प्राइवेसी अधिकार (CCPA / CPRA)",
      s4Text:
        "CCPA/CPRA के तहत कैलिफ़ोर्निया निवासियों को यह जानने का अधिकार है कि कौनसा डेटा कलेक्ट होता है और वे डिलीशन रिक्वेस्ट कर सकते हैं। हम आपकी पर्सनल जानकारी कभी किसी थर्ड पार्टी को पैसे या कमर्शियल फायदे के लिए बेचते या शेयर नहीं करते।",
      s5Header: "5. बच्चों की प्राइवेसी सुरक्षा (COPPA)",
      s5Text:
        "बच्चों की प्राइवेसी हमारे लिए बेहद ज़रूरी है। Mo Logic गेम्स (Sudoku Sync, Block Sync और Memory Sync समेत) 13 साल से कम (या EEA/UK में 16 साल से कम) बच्चों से जान-बूझकर कोई पर्सनल जानकारी कलेक्ट नहीं करते। खेलने के लिए असली नाम, घर का पता या फोन नंबर ज़रूरी नहीं है। अगर किसी पेरेंट को लगे कि उनके बच्चे ने कोई पर्सनल जानकारी सबमिट कर दी है, तो तुरंत sudokutogethermode@gmail.com पर ईमेल करें — हम तुरंत वे रिकॉर्ड्स हटा देंगे।",
      s6Header: "6. डेटा रिटेंशन और सिक्योरिटी कंट्रोल्स",
      s6Text:
        "मल्टीप्लेयर रूम्स तय समय के बाद अपने आप एक्सपायर हो जाते हैं और 30 दिन से पुराने चैलेंज मैच रिकॉर्ड्स हमारे डेटाबेस से अपने आप डिलीट हो जाते हैं। सभी क्लाइंट-टू-सर्वर ट्रैफिक TLS/HTTPS एन्क्रिप्शन से सुरक्षित रहता है और सख्त Firestore सिक्योरिटी रूल्स अनचाही छेड़छाड़ रोकते हैं।",
      s7Header: "7. हमसे संपर्क करें",
      s7Intro:
        "इस प्राइवेसी पॉलिसी या डेटा हैंडलिंग से जुड़े किसी भी सवाल के लिए हमारे सपोर्ट डेस्क से संपर्क करें:",
      s7TurnaroundLabel: "रिस्पॉन्स टाइम:",
      s7TurnaroundValue: "24 से 48 बिज़नेस आवर्स के अंदर।",
    },
    terms: {
      title: "सेवा की शर्तें (Terms of Service)",
      intro:
        "Mo Logic के मल्टी-गेम पज़ल प्लेटफॉर्म (जिसमें Sudoku Sync, Block Sync, Memory Sync और आने वाले Mo Logic गेम्स शामिल हैं — https://sudokusync.com या ऑफिशियल Android एप्लिकेशन) को एक्सेस करने, इंस्टॉल करने या खेलने से आप इन सेवा की शर्तों और सभी लागू नियमों को मानते हैं। अगर आप इन शर्तों से सहमत नहीं हैं, तो कृपया इस ऐप का उपयोग न करें।",
      s1Header: "1. सर्विस का विवरण और फ्री एक्सेस",
      s1Text:
        'Mo Logic फ्री डिजिटल लॉजिक, ब्लॉक-प्लेसमेंट और मेमोरी पज़ल गेम्स (Sudoku Sync, Block Sync, Memory Sync और नए टाइटल्स), डिटरमिनिस्टिक सीडेड मल्टीप्लेयर रूम्स, रियल-टाइम लीडरबोर्ड और ट्रेनिंग टूल्स देता है। यह सर्विस "AS IS" और "AS AVAILABLE" आधार पर दी जाती है। हम बिना पूर्व सूचना के फीचर्स अपडेट या बदलने का अधिकार रखते हैं, और नए गेम्स या मल्टीप्लेयर रूम्स जॉइन करने के लिए लेटेस्ट ऐप वर्ज़न पर अपडेट करना ज़रूरी हो सकता है (Update Required कम्पैटिबिलिटी गार्ड)।',
      s2Header: "2. फेयर प्ले, एंटी-चीट और कम्युनिटी स्टैंडर्ड्स",
      s2Intro:
        "Mo Logic अपने सभी गेम्स (Sudoku Sync, Block Sync, Memory Sync और भविष्य के Mo Logic टाइटल्स) में एक फेयर और स्किल-बेस्ड पज़ल प्लेटफॉर्म बनाए रखने के लिए प्रतिबद्ध है। सिंगल-प्लेयर लीडरबोर्ड और मल्टीप्लेयर मुकाबलों में ईमानदारी रखने के लिए आप इन नियमों का पालन करेंगे:",
      s2BoxTitle: "फेयर प्ले और एंटी-चीट पॉलिसी:",
      s2Bullets: [
        {
          label: "कोई ऑटोमेटेड बॉट्स या सॉल्वर्स नहीं:",
          text: "पज़ल सॉल्व करने या गेमप्ले सिमुलेट करने के लिए बॉट्स, सॉल्वर स्क्रिप्ट्स, ऑटो-क्लिकर्स या हेडलेस ब्राउज़र्स यूज़ करना मना है।",
        },
        {
          label: "कोई क्लाइंट टैम्परिंग या मेमोरी इंजेक्शन नहीं:",
          text: "क्लाइंट कोड बदलना, डीबगिंग स्क्रिप्ट्स इंजेक्ट करना या रनटाइम मेमोरी बदलकर सॉल्व टाइम तेज़ दिखाना मना है।",
        },
        {
          label: "कोई नेटवर्क या API मैनिपुलेशन नहीं:",
          text: "सिंक पैकेट्स इंटरसेप्ट/फेक करना, मैचमेकिंग मैनिपुलेट करना या नकली मैच रिज़ल्ट्स भेजना बिल्कुल मना है।",
        },
        {
          label: "उचित प्लेयर निकनेम्स:",
          text: "अपमानजनक, गाली-गलौज वाले या गलत डिस्प्ले नाम अनुमत नहीं हैं। सभी प्रोफाइल्स पर प्रोफेनिटी फ़िल्टर और अल्फ़ान्यूमेरिक चेक लागू होते हैं।",
        },
        {
          label: "ज़ीरो ऐड-फ्रॉड:",
          text: "ऐड्स पर ऑटोमेटेड, नकली या भ्रामक क्लिक्स करना पूरी तरह मना है।",
        },
      ],
      s2Penalty: {
        label: "नियम तोड़ने पर कार्रवाई:",
        text: "किसी भी चीट स्क्रिप्ट, टैम्परिंग या नियम तोड़ने पर आपके सॉल्व टाइम्स तुरंत डिसक्वालिफाई कर दिए जाएँगे, लीडरबोर्ड से नाम हटा दिया जाएगा, और प्रोफाइल/डिवाइस एक्सेस सस्पेंड या बैन हो सकता है।",
      },
      s3Header: "3. क्लाउड अकाउंट और सिंक्रोनाइज़ेशन उपयोग",
      s3Intro:
        "प्लेयर्स Mo Logic गेम्स (Sudoku Sync, Block Sync, Memory Sync और जुड़े हुए टाइटल्स) को गेस्ट मोड में खेल सकते हैं या बेहतर निरंतरता के लिए अपना Google अकाउंट लिंक कर सकते हैं:",
      s3Bullets: [
        {
          label: "क्रॉस-डिवाइस सिंक्रोनाइज़ेशन:",
          text: "Google अकाउंट लिंक करने से आपके स्टैट्स, सॉल्व हिस्ट्री, बेस्ट टाइम्स, प्रेफरेंसेस और सेव्ड गेम्स वेब और Android डिवाइस के बीच सुरक्षित रूप से सिंक होते हैं।",
        },
        {
          label: "अकाउंट गोपनीयता और ज़िम्मेदारी:",
          text: "अपने Google अकाउंट क्रेडेंशियल्स को सेफ रखने की ज़िम्मेदारी आपकी है। आपके सेशन से होने वाली सभी गतिविधियों के लिए आप खुद ज़िम्मेदार हैं।",
        },
        {
          label: "पर्सनल और नॉन-कमर्शियल उपयोग:",
          text: "क्लाउड सिंक सिर्फ पर्सनल एंटरटेनमेंट और ब्रेन ट्रेनिंग के लिए है। कमर्शियल दुरुपयोग या नकली अकाउंट्स बनाना मना है।",
        },
        {
          label: "सर्विस उपलब्धता और टर्मिनेशन:",
          text: "क्लाउड सिंक बेस्ट-एफर्ट आधार पर चलता है। दुरुपयोग, टैम्परिंग या नियम तोड़ने पर हम सिंक एक्सेस सस्पेंड या रद्द कर सकते हैं।",
        },
        {
          label: "सेल्फ-सर्विस अकाउंट और डेटा डिलीशन:",
          text: 'आप कभी भी सेटिंग्स -> सपोर्ट और जानकारी -> "अकाउंट और डेटा डिलीट करें" दबाकर अपना क्लाउड प्रोफाइल, मैच रिकॉर्ड्स, पुश टोकन्स और लोकल कैश तुरंत डिलीट कर सकते हैं, या sudokutogethermode@gmail.com पर ईमेल रिक्वेस्ट भेज सकते हैं।',
        },
      ],
      s4Header: "4. इंटेलेक्चुअल प्रॉपर्टी अधिकार",
      s4Text:
        "Sudoku Sync, Block Sync, Memory Sync और भविष्य के Mo Logic गेम्स के सभी पज़ल लॉजिक इंजन्स, प्रोसीजरल साउंड सिंथेसिस कोड, UI डिज़ाइंस, Mo Logic Design System टोकन्स, ग्राफिक्स, लोगोज़ और सॉफ्टवेयर कोड Mo Logic की इंटेलेक्चुअल प्रॉपर्टी हैं और कॉपीराइट कानूनों से सुरक्षित हैं।",
      s5Header: "5. थर्ड-पार्टी विज्ञापन (AdSense और AdMob)",
      s5Text:
        "ऐप को फ्री रखने के लिए वेब पर Google AdSense और Android पर Google AdMob SDK (जिसमें लागू रीजन में Google UMP कंसेंट के साथ इंटरस्टीशियल या रिवॉर्डेड ऐड्स शामिल हो सकते हैं) यूज़ होता है। थर्ड-पार्टी ऐड्स या बाहरी लिंक्स के कंटेंट के लिए हम ज़िम्मेदार नहीं हैं।",
      s6Header: "6. वारंटी अस्वीकरण और दायित्व की सीमा",
      s6Text:
        "Mo Logic (Sudoku Sync, Block Sync और Memory Sync समेत) का सॉफ्टवेयर और मटीरियल 'as is' आधार पर दिया जाता है। हम किसी तरह की वारंटी नहीं देते और गेम्स यूज़ करने या न कर पाने से होने वाले किसी भी डेटा या प्रॉफिट नुकसान के लिए डेवलपर ज़िम्मेदार नहीं होगा।",
      s7Header: "7. अकाउंट डिलीशन और समाप्ति",
      s7Text:
        'आप कभी भी ऐप यूज़ करना बंद कर सकते हैं और सेटिंग्स में "अकाउंट और डेटा डिलीट करें" से सारा डेटा तुरंत डिलीट कर सकते हैं। शर्तें तोड़ने पर निकनेम्स या एक्सेस हटाने का अधिकार हमारे पास सुरक्षित है।',
      s8Header: "8. हमसे संपर्क करें",
      s8Intro: "इन सेवा की शर्तों से जुड़े किसी भी सवाल या लीगल नोटिस के लिए हमें ईमेल करें:",
      s8TurnaroundLabel: "रिस्पॉन्स टाइम:",
      s8TurnaroundValue: "24 से 48 बिज़नेस आवर्स के अंदर।",
    },
    contactComposer: {
      sectionLabel: "सपोर्ट मैसेज कम्पोज़र",
      helperText:
        "टॉपिक चुनें, अपना मैसेज कस्टमाइज़ करें और सीधे कॉपी करें — कोई खाली मेल पॉपअप विंडो नहीं खुलेगी।",
      subjectLabel: "सब्जेक्ट (Subject)",
      messageLabel: "मैसेज टेम्पलेट",
      copyMessageBtn: "मैसेज कॉपी करें",
      messageCopiedBtn: "मैसेज कॉपी हो गया",
      copyEmailBtn: "ईमेल कॉपी करें",
      emailCopiedBtn: "ईमेल कॉपी हो गया",
      openPrivacyBtn: "प्राइवेसी और Ad/UMP Opt-Out खोलें",
      openDeleteSettingsBtn: "सेटिंग्स -> अकाउंट और डेटा डिलीट पर जाएँ",
      topics: {
        bug: {
          label: "बग रिपोर्ट",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "App Version: v1.0.3\nGame (Sudoku Sync / Block Sync / Memory Sync): \nPlatform (Web / Android): \nस्क्रीन या फीचर: \nदिक्कत कैसे हुई: \nक्या होना चाहिए था vs क्या हुआ: ",
        },
        privacy: {
          label: "प्राइवेसी / UMP कंसेंट",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "App Version: v1.0.3\nGame (Sudoku Sync / Block Sync / Memory Sync): \nPlatform (Web / Android): \nटॉपिक (GDPR / CCPA / AdSense / AdMob AAID / UMP Consent): \nअपनी रिक्वेस्ट लिखें: ",
        },
        deletion: {
          label: "अकाउंट और डेटा डिलीशन",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "App Version: v1.0.3\nप्लेयर डिस्प्ले नेम / ईमेल: \nरिक्वेस्ट: कृपया मेरा Mo Logic (Sudoku Sync, Block Sync और Memory Sync) Firestore प्रोफाइल, लीडरबोर्ड/मैच रिकॉर्ड्स और पुश नोटिफिकेशन टोकन्स हमेशा के लिए डिलीट करें।",
        },
      },
    },
    about: {
      publisherBadge: "Mo Logic की तरफ से पब्लिश्ड",
      publisherHeader: "इंडिपेंडेंट पज़ल स्टूडियो और क्वालिटी स्टैंडर्ड्स",
      publisherText:
        "Mo Logic एक ही यूनिफाइड पज़ल इकोसिस्टम के तहत वेब (https://sudokusync.com, /blocks और /memory) और Google Play Android (com.mologic.sudokusync) पर Sudoku Sync, Block Sync और Memory Sync बनाता और पब्लिश करता है। क्लासिक 9x9 Sudoku के साथ Block Sync में 3x3 बॉक्स क्लियर्स (Classic & Time Rush) और Memory Sync में Classic Pairs, Smart Pairs व 3-वेव Flash Match शामिल हैं — बॉर्डरलेस पेस्टल UI, लाइट/डार्क थीम और ऑफलाइन सपोर्ट के साथ।",
      engineHeader: "डिटरमिनिस्टिक 9x9 पज़ल इंजन और वेरिफाइड क्लूज़",
      engineIntro:
        "हर क्लासिक 9x9 बोर्ड हमारे सीडेड Mulberry32 PRNG जेनरेटर से बनता है और ह्यूमन-लॉजिक डिफिकल्टी इंजन तथा बिटमास्क MRV सॉल्वर से चेक होता है ताकि हर पज़ल का सिर्फ एक ही सही सॉल्यूशन हो:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Easy",
          cluesBadge: "51 क्लूज़",
          summary: "आसान रो, कॉलम और 3x3 बॉक्स Singles के साथ स्मूथ वार्म-अप सॉल्विंग।",
        },
        {
          level: "MEDIUM",
          label: "Medium",
          cluesBadge: "39 क्लूज़",
          summary: "इंटरसेक्टिंग रोज़, कॉलम्स और बॉक्सेज़ में बैलेंस्ड लॉजिकल डिडक्शंस।",
        },
        {
          level: "HARD",
          label: "Hard",
          cluesBadge: "30 क्लूज़",
          summary: "पेयर्स, पॉइंटिंग पैटर्न्स और कैंडिडेट नोट्स — Auto-Notes ऑप्शन के साथ।",
        },
        {
          level: "EXPERT",
          label: "Expert",
          cluesBadge: "25 क्लूज़",
          summary: "डीप कैंडिडेट एलिमिनेशन चेन्स, X-Wing पैटर्न्स और कम स्टार्टिंग क्लूज़।",
        },
      ],
      multiplayerHeader: "यूनिफाइड क्रॉस-गेम लाइव और एसिंक्रोनस मल्टीप्लेयर",
      multiplayerText:
        "Mo Logic के शेयर्ड मल्टीप्लेयर इकोसिस्टम में 6-डिजिट रूम कोड्स, ऑप्शनल PIN लॉक और ?room= शेयर लिंक्स से Sudoku Sync (9x9 सीड), Block Sync (Classic और Time Rush) या Memory Sync (Classic Pairs, Smart Pairs और Flash Match) में लाइव या async मुकाबला खेलें। Google Sign-In से स्टैट्स, Friends, Recent Players और Ghost Mode सिंक रहते हैं।",
      assistantsText:
        "बोर्ड पर 7 Smart Assistants मिलते हैं: Highlight Identical Numbers, Show Remaining Numbers, Highlight Related Area, Auto-Switch Completed Numbers, Auto-Remove Notes, Auto-Notes (सिर्फ Hard/Expert), और Fast Fill (Number-First)।",
      exploreHeader: "रूल्स, टूल्स और सपोर्ट देखें",
      exploreRulesLabel: "रूल्स और स्ट्रैटेजीज़ हब",
      exploreSolverLabel: "इंटरैक्टिव सुडोकू सॉल्वर",
      exploreDailyLabel: "डेली चैलेंज",
      exploreContactLabel: "संपर्क और प्राइवेसी सपोर्ट",
    },
  },

  de: {
    metaLine: "Gültig ab: 12. August 2026 | Version: 1.0.3 | Plattform: Web & Android App",
    privacy: {
      title: "Datenschutzerklärung",
      intro:
        "Bei Mo Logic (Betreiber von Sudoku Sync, Block Sync, Memory Sync sowie allen verbundenen Logikspielen, spielübergreifenden Mehrspielerräumen, Web-Portalen unter https://sudokusync.com und offiziellen Android-Apps) hat der Schutz deiner Daten höchste Priorität. Diese Datenschutzerklärung erläutert, welche Daten im gesamten Mo Logic-Ökosystem erfasst, gespeichert und verarbeitet werden, gemäß DSGVO (GDPR), CCPA/CPRA, COPPA, Google Play Data Safety, Google AdSense und Google AdMob.",
      s1Header: "1. Datenerhebung & Speicherarchitektur",
      s1Intro:
        "Wir arbeiten nach strenger Datensparsamkeit und trennen strikt zwischen rein lokalen Gerätedaten und Cloud-Datenbankeinträgen:",
      s1LocalStorage: {
        label: "Lokaler Speicher (nur Browser & Gerät):",
        text: "Standard-localStorage wird ausschließlich lokal auf deinem Gerät genutzt, um Einstellungen (Dark Mode, Sounds, Haptik), Fehlerlimits, Timer-Anzeige, aktive Sudoku-Notizen, gespeicherte Block-Sync-Läufe sowie Memory-Sync-Sitzungen und Tages-Serien zu sichern. Diese Daten verlassen dein Gerät nicht für Marketingzwecke.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (Multiplayer & Bestenlisten):",
        intro: "Bei Mehrspielerräumen, Duellen oder Bestenlisten über alle Mo Logic-Spiele hinweg werden nur folgende nicht-sensible Parameter gespeichert:",
        bullets: [
          "Anonyme Challenge-/Raum-ID, Seed-Nummer und Schwierigkeitsgrad bzw. Modus.",
          "Spieler-Spitzname (alphanumerisch gewählt) und Benutzer-ID.",
          "Match-Leistungswerte: Lösungszeit (Sekunden), Fehler-/Zuganzahl, Genauigkeit und Sieg/Niederlage.",
          "Spielübergreifende Raum-Telemetrie der Mo Logic-Titel (einschließlich Spieltyp wie sudoku, blocks oder memory, Modi wie Classic, Time Rush, Smart Pairs oder Flash Match, Punktestand und Raumrangliste), sichtbar für Raumteilnehmer und Letzte Mitspieler, mit automatischem Raumablauf und Bereinigung.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) & Gerätekennungen:",
        text: "Bei erteilter Benachrichtigungserlaubnis wird ein anonymer FCM-Token samt anonymer Geräte-ID erstellt, um Echtzeit-Einladungen, Duell-Alarme und Match-Updates zuzustellen. Push-Tokens werden niemals für Tracking über Apps hinweg, Fingerprinting oder Werbung genutzt.",
        controlLabel: "Kontrolle & Widerruf:",
        controlText:
          'Du kannst Benachrichtigungen jederzeit in den In-App-Einstellungen unter Einstellungen -> "Push-Benachrichtigungen" sowie in den System- oder Browsereinstellungen aktivieren oder deaktivieren.',
      },
      s1Auth: {
        label: "Firebase Authentication & Cloud-Sync (Optional):",
        text: "Bei Anmeldung mit Google über Firebase Authentication (Google OAuth) erhalten wir grundlegende Profildaten (Anzeigename, E-Mail-Adresse, eindeutige User-ID) ausschließlich zur Sitzungsauthentifizierung und geräteübergreifenden Synchronisierung von Statistiken und Spielständen. Anonyme Gast-Sitzungen laufen in einem physisch isolierten lokalen Vault ohne Schreibzugriff auf private Nutzerprofile. Passwörter, Kontakte, Dateien oder Finanzdaten werden niemals erhoben oder an Werbetreibende verkauft.",
      },
      s1ServerLogs: {
        label: "Infrastruktur- & Diagnose-Serverlogs:",
        text: "Standard-Webserverlogs (IP-Adresse, Browser User-Agent, Zeitstempel, Rate-Limiting) werden von Google Firebase Hosting und unserem Express-Server ausschließlich zur Betriebssicherheit und DDoS-Abwehr verarbeitet.",
      },
      s2Header: "2. Werbung, Google AdSense, AdMob SDK, AAID & Google UMP-Einwilligung",
      s2P1: "Um Mo Logic-Spiele (einschließlich Sudoku Sync, Block Sync und Memory Sync) kostenlos anzubieten, nutzen wir Google AdSense im Web und das Google AdMob SDK in der Android-App. Je nach Region und Einwilligung können Google und Werbepartner sowohl personalisierte Werbung als auch nicht personalisierte bzw. eingeschränkte Werbung (wenn du personalisierte Werbung ablehnst oder deaktivierst) ausspielen. Im Web werden Cookies (inklusive DoubleClick-/DART-Cookie) und Web-Beacons genutzt; auf Android kann das AdMob SDK die Android Advertising ID (AAID), App-Interaktionen und Diagnosesignale für Anzeigenauslieferung, Frequency Capping und Betrugsabwehr verarbeiten.",
      s2P2: "Vor Anzeigenanfragen in regulierten Regionen (einschließlich EWR, Vereinigtes Königreich und Schweiz) zeigt unsere Android-App über das Google UMP (User Messaging Platform) Consent SDK einen Einwilligungsdialog an. Lehnst du personalisierte Werbung ab, werden — sofern zulässig — nur nicht personalisierte bzw. eingeschränkte Anzeigen ausgespielt. Du kannst deine Einwilligung jederzeit in Sudoku Sync unter Einstellungen -> \"Anzeigen-Datenschutz & Einwilligung\" sowie in Block Sync und Memory Sync unter Einstellungen -> \"Konto & Rechtliches\" -> \"Anzeigen-Datenschutz & Einwilligung\" anpassen oder widerrufen. Im Web können Besucher im EWR, im Vereinigten Königreich und in der Schweiz ihre Werbe-Einwilligung zudem jederzeit über Googles Web Consent Management Platform (CMP) und/oder ihre Browser-Cookie-Einstellungen verwalten oder widerrufen.",
      s2BoxTitle: "Werbetransparenz, AAID-Kontrolle & Opt-Out-Portale:",
      s2BoxIntro:
        "Du kannst personalisierte Werbung jederzeit deaktivieren, deine mobile Werbe-ID zurücksetzen oder Cookie-Präferenzen verwalten:",
      s2AndroidAaid: {
        label: "Android Advertising ID (AAID) Opt-Out / Reset:",
        text: "Öffne auf Android Einstellungen -> Google -> Anzeigen (oder Einstellungen -> Datenschutz -> Anzeigen), um deine Werbe-ID zurückzusetzen oder personalisierte Werbung zu deaktivieren.",
      },
      s2GooglePartnerSitesLabel: "Wie Google Daten von Websites oder Apps verwendet, die unsere Dienste nutzen",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "Schutz der Anzeigenqualität:",
        text: "Automatisierte Bots, Klickfarmen, wiederholte manuelle Anzeigenklicks oder Proxy-Manipulationen sind streng untersagt.",
      },
      s3Header: "3. Recht auf Löschung / Konto- & Datenlöschung (Google Play & Globale Standards)",
      s3Intro:
        "Nach DSGVO, CCPA/CPRA, DPDP sowie den Google Play Data Safety-Richtlinien hast du das uneingeschränkte Recht auf dauerhafte Löschung deines Kontos und aller zugehörigen Spieldaten.",
      s3BoxTitle: "Methoden zur Konto- & Datenlöschung:",
      s3InApp: {
        label: "Direkt in der App (Sofort-Selbstbedienung):",
        text: 'In Sudoku Sync öffne Einstellungen -> SUPPORT & INFO -> "Konto & alle Daten löschen". In Block Sync und Memory Sync öffne Einstellungen -> "Konto & Rechtliches" -> "Mo Logic Konto löschen (Alle Spiele)". Dadurch werden dein Firestore-Profil, Presence-Dokumente, aktive Raum-Einträge, gespeicherte FCM-Tokens sowie lokaler localStorage/sessionStorage sofort gelöscht und die Sitzung beendet.',
      },
      s3Email: {
        label: "Web- & E-Mail-Anfrage (Alternativer Weg):",
        text: "Falls du keinen App-Zugriff hast, sende eine Löschanfrage an sudokutogethermode@gmail.com mit deinem Spielernamen oder deiner E-Mail-Adresse. Bearbeitung und Bestätigung erfolgen innerhalb von 24 bis 48 Geschäftsstunden.",
      },
      s3RightsIntro: "Weitere gesetzliche Rechte im EWR, Vereinigten Königreich und weltweit:",
      s3RightsBullets: [
        { label: "Auskunftsrecht:", text: "Kopie deiner gespeicherten Spieler- und Bestenlistendaten anfordern." },
        { label: "Recht auf Berichtigung:", text: "Deinen Spielernamen jederzeit in der App ändern." },
        { label: "Einschränkung & Datenübertragbarkeit:", text: "Einschränkung der Verarbeitung oder Export deiner Match-Telemetrie verlangen." },
      ],
      s4Header: "4. Datenschutzrechte in Kalifornien (CCPA / CPRA)",
      s4Text:
        "Nach CCPA/CPRA haben Einwohner Kaliforniens Anspruch auf Auskunft und Löschung. Wir verkaufen oder teilen deine personenbezogenen Daten NICHT gegen Geld oder kommerzielle Gegenleistung an Dritte.",
      s5Header: "5. Schutz von Kindern (COPPA)",
      s5Text:
        "Mo Logic-Spiele (einschließlich Sudoku Sync, Block Sync und Memory Sync) erfassen wissentlich keine personenbezogenen Daten von Kindern unter 13 Jahren (bzw. unter 16 im EWR/UK). Für das Spiel sind weder Klarnamen noch Adressen oder Telefonnummern erforderlich. Eltern können uns bei Bedenken sofort unter sudokutogethermode@gmail.com kontaktieren, damit Einträge umgehend gelöscht werden.",
      s6Header: "6. Aufbewahrungsfristen & Sicherheitskontrollen",
      s6Text:
        "Mehrspielerräume laufen automatisch ab und Matchdatensätze älter als 30 Tage werden automatisch gelöscht. Jeglicher Datenverkehr ist per TLS/HTTPS verschlüsselt, und strenge Firestore-Sicherheitsregeln erzwingen Eigentumsrechte auf Dokumentebene.",
      s7Header: "7. Kontakt",
      s7Intro: "Bei Fragen zu dieser Datenschutzerklärung wende dich bitte an unser Datenschutzteam:",
      s7TurnaroundLabel: "Antwortzeit:",
      s7TurnaroundValue: "Innerhalb von 24 bis 48 Geschäftsstunden.",
    },
    terms: {
      title: "Nutzungsbedingungen",
      intro:
        "Durch den Zugriff, die Installation oder das Spielen eines Spiels auf der Multi-Game-Plattform von Mo Logic — einschließlich Sudoku Sync, Block Sync, Memory Sync und künftiger Mo Logic-Spiele (https://sudokusync.com oder offizielle Android-App) — erkennst du diese Nutzungsbedingungen sowie alle geltenden Gesetze verbindlich an.",
      s1Header: "1. Leistungsbeschreibung & Kostenloser Zugang",
      s1Text:
        'Mo Logic bietet kostenlose digitale Logik-, Blockplatzierungs- und Gedächtnisspiele (darunter Sudoku Sync, Block Sync, Memory Sync und künftige Titel), deterministische Mehrspielerräume, Echtzeit-Bestenlisten und Trainingswerkzeuge auf "AS IS"- und "AS AVAILABLE"-Basis. Wir behalten uns vor, Funktionen jederzeit anzupassen oder einzustellen; der Beitritt zu neueren Spielen oder Mehrspielerräumen kann ein Update auf die neueste App-Version erfordern (Update-Required-Kompatibilitätsschutz).',
      s2Header: "2. Fair Play, Anti-Cheat & Community-Standards",
      s2Intro:
        "Mo Logic steht für ein faires, leistungsorientiertes Rätselumfeld in Sudoku Sync, Block Sync, Memory Sync und künftigen Veröffentlichungen. Alle Spieler verpflichten sich zu folgenden Fair-Play-Regeln:",
      s2BoxTitle: "Fair-Play- & Anti-Cheat-Richtlinie:",
      s2Bullets: [
        { label: "Keine Bots oder automatischen Solver:", text: "Bots, Solver-Skripte, Auto-Clicker oder Headless-Browser sind verboten." },
        { label: "Keine Client- oder Speichermanipulation:", text: "Code-Modifikationen, Script-Injektionen oder Speicherveränderungen zur Zeitmanipulation sind untersagt." },
        { label: "Keine Netzwerk- oder API-Manipulation:", text: "Abfangen, Fälschungen oder Fluten von Sync-Paketen sowie Match-Manipulation sind verboten." },
        { label: "Angemessene Spielernamen:", text: "Beleidigende oder missbräuchliche Namen sind untersagt; automatische Filter prüfen alle Profile." },
        { label: "Kein Anzeigenbetrug:", text: "Automatisierte oder täuschende Klicks auf Werbung sind streng verboten." },
      ],
      s2Penalty: {
        label: "Sanktionen bei Verstößen:",
        text: "Bei Erkennung von Cheats oder Manipulation werden Zeiten disqualifiziert, Bestenlisten-Einträge gelöscht und Konten/Geräte gesperrt.",
      },
      s3Header: "3. Cloud-Konto & Synchronisierung",
      s3Intro: "Du kannst Mo Logic-Spiele (Sudoku Sync, Block Sync, Memory Sync und verbundene Titel) als Gast spielen oder optional dein Google-Konto verknüpfen:",
      s3Bullets: [
        { label: "Geräteübergreifende Synchronisierung:", text: "Sichert Statistiken, Lösungsverlauf, Bestzeiten, Einstellungen und gespeicherte Partien über Web und Android." },
        { label: "Vertraulichkeit:", text: "Du bist für die Sicherheit deiner Google-Zugangsdaten und alle Aktivitäten in deiner Sitzung selbst verantwortlich." },
        { label: "Persönliche, nicht-kommerzielle Nutzung:", text: "Nur für private Unterhaltung und Logiktraining; kommerzieller Missbrauch ist untersagt." },
        { label: "Verfügbarkeit & Beendigung:", text: "Bereitstellung nach Best-Effort-Prinzip; bei Missbrauch kann der Zugang gesperrt werden." },
        { label: "Selbstständige Kontolöschung:", text: 'Jederzeit direkt unter Einstellungen -> Support & Info -> "Konto & Daten löschen" oder per Anfrage an sudokutogethermode@gmail.com.' },
      ],
      s4Header: "4. Geistiges Eigentum",
      s4Text:
        "Alle Spiel-Engines, prozedurale Audio-Synthese, UI-Designs, Mo Logic Design-System-Tokens, Grafiken, Logos und Quellcodes in Sudoku Sync, Block Sync, Memory Sync und künftigen Mo Logic-Spielen sind geistiges Eigentum von Mo Logic.",
      s5Header: "5. Werbung Dritter (AdSense & AdMob)",
      s5Text:
        "Die Finanzierung erfolgt über Google AdSense (Web) und das Google AdMob SDK (Android, inklusive optionaler Interstitial-/Rewarded-Ads vorbehaltlich Google UMP-Einwilligung). Für Inhalte externer Werbetreibender übernehmen wir keine Haftung.",
      s6Header: "6. Gewährleistungs- & Haftungsausschluss",
      s6Text:
        "Die Software innerhalb von Mo Logic (einschließlich Sudoku Sync, Block Sync und Memory Sync) wird ohne Mängelgewähr ('as is') bereitgestellt. Mo Logic schließt jede ausdrückliche oder stillschweigende Haftung für Datenverluste, entgangenen Gewinn oder Nutzungsausfälle aus, soweit gesetzlich zulässig.",
      s7Header: "7. Kontolöschung & Kündigung",
      s7Text:
        'Du kannst die Nutzung jederzeit beenden und über "Konto & Daten löschen" in den Einstellungen sämtliche Cloud- und Lokaldaten sofort entfernen. Bei Verstößen behalten wir uns Profil- und Zugangssperrungen vor.',
      s8Header: "8. Kontakt",
      s8Intro: "Bei rechtlichen Fragen zu diesen Nutzungsbedingungen kontaktiere uns bitte:",
      s8TurnaroundLabel: "Antwortzeit:",
      s8TurnaroundValue: "Innerhalb von 24 bis 48 Geschäftsstunden.",
    },
    contactComposer: {
      sectionLabel: "Support-Nachrichten-Vorlage",
      helperText:
        "Wähle ein Thema, passe die Nachricht bei Bedarf an und kopiere den gesamten Text oder die E-Mail-Adresse ohne leere Mail-Popups.",
      subjectLabel: "Betreff",
      messageLabel: "Nachrichtenvorlage",
      copyMessageBtn: "Nachricht kopieren",
      messageCopiedBtn: "Nachricht kopiert",
      copyEmailBtn: "E-Mail kopieren",
      emailCopiedBtn: "E-Mail kopiert",
      openPrivacyBtn: "Datenschutz & UMP-Opt-Out öffnen",
      openDeleteSettingsBtn: "Zu Einstellungen -> Konto & Daten löschen",
      topics: {
        bug: {
          label: "Fehlerbericht",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "App-Version: v1.0.3\nSpiel (Sudoku Sync / Block Sync / Memory Sync): \nPlattform (Web / Android): \nBereich / Bildschirm: \nSchritte zur Reproduktion: \nErwartet vs. Tatsächlich: ",
        },
        privacy: {
          label: "Datenschutz / UMP",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "App-Version: v1.0.3\nSpiel (Sudoku Sync / Block Sync / Memory Sync): \nPlattform (Web / Android): \nThema (DSGVO / CCPA / AdSense / AdMob AAID / UMP): \nAnliegen: ",
        },
        deletion: {
          label: "Konto & Daten löschen",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "App-Version: v1.0.3\nSpielername / E-Mail: \nAnfrage: Bitte löscht mein Mo Logic-Firestore-Profil (Sudoku Sync, Block Sync & Memory Sync), Bestenlisten- und Match-Daten sowie Push-Tokens dauerhaft.",
        },
      },
    },
    about: {
      publisherBadge: "Veröffentlicht von Mo Logic",
      publisherHeader: "Unabhängiges Puzzle-Studio & Qualitätsstandards",
      publisherText:
        "Mo Logic entwickelt und veröffentlicht Sudoku Sync, Block Sync und Memory Sync unabhängig unter einem gemeinsamen Ökosystem für das Web (https://sudokusync.com, /blocks und /memory) und Google Play Android (com.mologic.sudokusync). Neben klassischem 9x9-Sudoku bietet Block Sync 9x9-Blockplatzierung (Classic & Time Rush) und Memory Sync Classic Pairs, Smart Pairs und 3-Wellen-Flash-Match mit randloser Pastell-UI, Hell-/Dunkelmodus und Offline-Speicher.",
      engineHeader: "Deterministische 9x9-Engine & Verifizierte Hinweise",
      engineIntro:
        "Jedes klassische 9x9-Brett wird per Mulberry32-PRNG erzeugt und durch unsere Human-Logic-Bewertung sowie Bitmask-MRV-Verifikation auf genau eine eindeutige Lösung geprüft:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Leicht",
          cluesBadge: "51 Hinweise",
          summary: "Klarer Einstieg über Zeilen-, Spalten- und 3x3-Block-Singles.",
        },
        {
          level: "MEDIUM",
          label: "Mittel",
          cluesBadge: "39 Hinweise",
          summary: "Ausgewogene logische Kombinationen über sich kreuzende Einheiten.",
        },
        {
          level: "HARD",
          label: "Schwer",
          cluesBadge: "30 Hinweise",
          summary: "Paare, Pointing-Muster und strukturierte Notizen mit Auto-Notizen.",
        },
        {
          level: "EXPERT",
          label: "Experte",
          cluesBadge: "25 Hinweise",
          summary: "Tiefe Kandidatenketten, X-Wing-Techniken und wenige Startziffern.",
        },
      ],
      multiplayerHeader: "Spielübergreifender Live- & Async-Mehrspielermodus",
      multiplayerText:
        "Spiele im gemeinsamen Mo Logic-Mehrspieler-Ökosystem live oder asynchron Sudoku Sync (gleicher 9x9-Seed), Block Sync (Classic & Time Rush) oder Memory Sync (Classic Pairs, Smart Pairs & Flash Match) per 6-stelligem Raumcode, PIN-Sperre und ?room=-Link. Mit Google-Anmeldung synchronisierst du Statistiken, Freunde, letzte Mitspieler und den Geistmodus.",
      assistantsText:
        "Sieben verifizierte Smart-Assistenten unterstützen dein Spiel: Gleiche Zahlen markieren, Verbleibende Zahlen anzeigen, Zugehörige Bereiche markieren, Vollständige Zahlen automatisch wechseln, Notizen automatisch entfernen, Auto-Notizen (nur Schwer/Experte) und Schnelleingabe.",
      exploreHeader: "Regeln, Werkzeuge & Kontakt entdecken",
      exploreRulesLabel: "Regeln & Strategien",
      exploreSolverLabel: "Interaktiver Sudoku-Löser",
      exploreDailyLabel: "Tages-Challenge",
      exploreContactLabel: "Kontakt & Datenschutz",
    },
  },

  ja: {
    metaLine: "施行日: 2026年8月12日 | バージョン: 1.0.3 | 対象: Web・Androidアプリ",
    privacy: {
      title: "プライバシーポリシー",
      intro:
        "Mo Logic（Sudoku Sync、Block Sync、Memory Sync、および連携するすべてのパズルゲーム、クロスゲーム・マルチプレイルーム、Webポータル https://sudokusync.com、公式Androidアプリを運営）では、プレイヤーのプライバシー保護を最重要事項としています。本ポリシーでは、Mo Logicプラットフォーム全体で収集・保存・処理される情報の種類、および GDPR、CCPA/CPRA、COPPA、Google Play データセーフティ、Google AdSense、Google AdMob ポリシーの遵守について詳しく説明します。",
      s1Header: "1. 情報収集とデータ保存アーキテクチャ",
      s1Intro: "当社は厳格なデータ最小化原則に基づき、端末内データとクラウド記録を明確に分離しています。",
      s1LocalStorage: {
        label: "クライアント側ローカル保存（ブラウザ・端末のみ）：",
        text: "標準的な localStorage は、UI設定（ダークモード、効果音、触覚）、ミス上限、タイマー表示、進行中のSudoku盤面・メモ、保存済みBlock Syncの進行、およびMemory Syncの記録・デイリー連続記録の保持のみに使用され、外部マーケティング業者へ販売・送信されることはありません。",
      },
      s1Firestore: {
        label: "Google Cloud Firestore（リアルタイム対戦・ランキング）：",
        intro: "Mo Logic各ゲームのマルチプレイルーム、チャレンジ、またはグローバルマッチに参加した際、以下の非機密ゲームデータのみが保存されます：",
        bullets: [
          "匿名のチャレンジ／ルームID、シード番号、難易度またはモード。",
          "プレイヤー表示名（ユーザー指定の英数字）およびユーザーID。",
          "成績指標：クリア時間（秒）、ミス/手数、正確率、勝敗ステータス。",
          "Mo Logicタイトル間のクロスゲーム・マルチプレイルーム情報（sudoku、blocks、memory などのゲーム種別、Classic／Time Rush／Smart Pairs／Flash Match などのモード、スコア、ルーム順位）はルーム参加者および最近のプレイヤーに公開され、ルームは期限到来後に自動期限切れ・削除されます。",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) および端末識別子：",
        text: "通知が許可された場合、招待や対戦通知を配信するためだけに匿名のFCMトークンおよび匿名デバイスIDが生成されます。クロスアプリ追跡や広告プロファイリングには一切使用されません。",
        controlLabel: "管理・解除方法：",
        controlText: "アプリ内の 設定 -> 「プッシュ通知」 またはOS・ブラウザのアプリ設定からいつでもオン/オフを切り替えられます。",
      },
      s1Auth: {
        label: "Firebase Authentication およびクラウド同期（任意）：",
        text: "Googleサインイン（Firebase Authentication / Google OAuth）を利用する場合、認証と成績同期のためだけに基本プロフィール（表示名、メールアドレス、ユーザーID）を受け取ります。匿名ゲストセッションは物理的に隔離されたローカル保管庫で動作し、ログインなしに個人アカウントへ書き込むことはありません。パスワード、連絡先、端末ファイル、決済情報は収集しません。",
      },
      s1ServerLogs: {
        label: "インフラ・診断用サーバーログ：",
        text: "Google Firebase Hosting および当社サーバーは、DDoS防御やレート制限・セキュリティ維持のみを目的として、標準的なアクセスログ（IPアドレス、User-Agent、タイムスタンプ）を自動処理します。",
      },
      s2Header: "2. 広告配信（Google AdSense / AdMob SDK / AAID / Google UMP同意管理）",
      s2P1: "Mo Logic の各ゲーム（Sudoku Sync、Block Sync、Memory Sync を含む）を無料で提供するため、Webでは Google AdSense、Androidアプリでは Google AdMob SDK を使用しています。地域や同意設定に応じて、Google および配信パートナーはパーソナライズ広告または非パーソナライズ広告・制限付き広告（同意を拒否またはオプトアウトした場合）を配信します。WebではCookie（DoubleClick / DART Cookie含む）や識別子が利用され、Androidでは広告配信・フリークエンシー制限・不正防止のために Android広告ID（AAID）、操作イベント、診断シグナルが処理される場合があります。",
      s2P2: "EEA・英国・スイスなどの規制地域で広告をリクエストする前には、Google UMP (User Messaging Platform) Consent SDK により明確な同意ダイアログを表示します。パーソナライズ広告を拒否した場合、許可される範囲で非パーソナライズ広告・制限付き広告のみが表示されます。同意はいつでも Sudoku Sync の 設定 -> 「広告プライバシーと同意設定」、または Block Sync・Memory Sync の 設定 -> 「アカウント・規約」 -> 「広告プライバシーと同意設定」から変更・撤回できます。ウェブ版では、EEA・英国・スイスの訪問者は Google のウェブ版 Consent Management Platform (CMP) および／またはブラウザの Cookie 設定から、いつでも広告同意を管理・撤回できます。",
      s2BoxTitle: "広告の透明性、AAID管理およびオプトアウト窓口：",
      s2BoxIntro: "以下の手順・公式ポータルからパーソナライズ広告の停止や広告IDのリセットが可能です：",
      s2AndroidAaid: {
        label: "Android 広告ID (AAID) のオプトアウト / リセット：",
        text: "Androidの 設定 -> Google -> 広告（または 設定 -> プライバシー -> 広告）から、広告IDのリセットや広告のパーソナライズ解除が行えます。",
      },
      s2GooglePartnerSitesLabel: "Google のサービスを使用するサイトやアプリから収集した情報の Google による使用",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "広告トラフィックと品質保護：",
        text: "自動ボット、クリックファーム、意図的な連続クリック、不正なプロキシ操作などは厳格に禁止・排除されます。",
      },
      s3Header: "3. 削除権・アカウントおよびデータ削除（Google Play・国際基準）",
      s3Intro:
        "GDPR、CCPA/CPRA、DPDP および Google Play データセーフティ指針に基づき、すべてのプレイヤーはアカウントおよび関連データの完全削除を請求できます。",
      s3BoxTitle: "アカウント・データ削除の方法：",
      s3InApp: {
        label: "アプリ内での即時削除：",
        text: "Sudoku Sync では 設定 -> サポート＆情報 -> 「アカウントと全データを削除」、Block Sync・Memory Sync では 設定 -> 「アカウント・規約」 -> 「Mo Logic アカウントを削除 (全ゲーム)」から、Firestoreプロフィール、プレゼンス、対戦ルーム情報、FCMトークン、端末の localStorage/sessionStorage を即時に消去し認証を失効できます。",
      },
      s3Email: {
        label: "Web・メールでの申請（代替手段）：",
        text: "アプリを削除済みなどで操作できない場合は、sudokutogethermode@gmail.com 宛に表示名またはメールアドレスを添えてご連絡ください。24〜48営業時間以内に削除・確認いたします。",
      },
      s3RightsIntro: "EEA・英国および各地域における追加の法的権利：",
      s3RightsBullets: [
        { label: "アクセス権：", text: "保存されているプレイヤーおよびランキング記録の開示請求。" },
        { label: "訂正権：", text: "アプリ内でいつでもプレイヤー表示名を変更可能。" },
        { label: "制限権・データポータビリティ権：", text: "処理制限または対戦テレメトリのエクスポート請求。" },
      ],
      s4Header: "4. カリフォルニア州プライバシー権（CCPA / CPRA）",
      s4Text:
        "CCPA/CPRAに基づき、カリフォルニア州居住者は収集データの開示・削除を請求できます。当社が利用者の個人情報を金銭的対価や商業目的で第三者に販売・共有することは一切ありません。",
      s5Header: "5. 児童のプライバシー保護（COPPA）",
      s5Text:
        "Mo Logic の各ゲーム（Sudoku Sync、Block Sync、Memory Sync を含む）は13歳未満（EEA/UKでは16歳未満）の児童から意図的に個人情報を収集しません。本名・住所・電話番号の登録は不要です。万が一お子様が情報を送信したと思われる場合は sudokutogethermode@gmail.com までご連絡ください。速やかに削除いたします。",
      s6Header: "6. データ保持期間とセキュリティ管理",
      s6Text:
        "マルチプレイルームは自動的に期限切れとなり、30日を超えた対戦記録はデータベースから自動削除されます。すべての通信は TLS/HTTPS で暗号化され、厳格な Firestore セキュリティルールによってデータ改ざんを防いでいます。",
      s7Header: "7. お問い合わせ",
      s7Intro: "本プライバシーポリシーやデータ取扱いに関するご質問はこちらまでご連絡ください：",
      s7TurnaroundLabel: "返信目安：",
      s7TurnaroundValue: "24〜48営業時間以内。",
    },
    terms: {
      title: "利用規約",
      intro:
        "Mo Logic のマルチゲーム・パズルプラットフォーム（Sudoku Sync、Block Sync、Memory Sync、および今後の Mo Logic タイトルを含む、https://sudokusync.com および公式Androidアプリ）にアクセス、インストール、またはプレイすることで、本利用規約および適用法令に同意したものとみなされます。同意されない場合はご利用をお控えください。",
      s1Header: "1. サービス内容と無料提供",
      s1Text:
        "Mo Logic は無料のロジック／ブロック配置／記憶パズルゲーム（Sudoku Sync、Block Sync、Memory Sync、および今後追加されるタイトル）、決定論的シード対戦ルーム、リアルタイムランキング、トレーニング機能を提供します。本サービスは現状有姿（「AS IS」「AS AVAILABLE」）で提供され、予告なく機能を変更・終了する場合があります。また、新しいゲームやマルチプレイルームへの参加には最新アプリバージョンへの更新が必要となる場合があります（Update Required 互換性保護機能）。",
      s2Header: "2. フェアプレイ・不正対策・コミュニティ基準",
      s2Intro: "Sudoku Sync、Block Sync、Memory Sync、および今後の Mo Logic 作品で公平かつ健全な環境を守るため、すべてのユーザーは以下の基準に従うものとします：",
      s2BoxTitle: "フェアプレイ・不正防止ポリシー：",
      s2Bullets: [
        { label: "自動ボット・ソルバーの禁止：", text: "自動解答スクリプト、ボット、自動クリッカー、ヘッドレスブラウザの使用禁止。" },
        { label: "クライアント改ざん・メモリ注入の禁止：", text: "コード改変、スクリプト注入、メモリ値の改ざんによるタイム操作の禁止。" },
        { label: "通信・API操作の禁止：", text: "同期パケットの傍受・偽造・大量送信や対戦結果の改ざん禁止。" },
        { label: "適切なニックネーム：", text: "不適切・誹謗中傷を含む表示名は禁止され、自動フィルターが適用されます。" },
        { label: "広告不正の禁止：", text: "広告への自動・不正・虚偽クリックは厳禁です。" },
      ],
      s2Penalty: {
        label: "違反時の措置：",
        text: "不正行為が検出された場合、記録の失格、ランキングからの削除、プロフィールや端末アクセスの停止を行います。",
      },
      s3Header: "3. クラウドアカウントと同期の利用",
      s3Intro: "Mo Logic の各ゲーム（Sudoku Sync、Block Sync、Memory Sync、連携タイトル）ではゲストプレイのほか、任意でGoogleアカウントを連携してクラウド機能を利用できます：",
      s3Bullets: [
        { label: "端末間同期：", text: "統計、履歴、ベストタイム、設定、保存済みパズルをWeb・Android間で同期します。" },
        { label: "認証情報の管理責任：", text: "Googleアカウントの管理および認証下での操作はユーザー自身の責任となります。" },
        { label: "個人・非商用利用：", text: "個人の娯楽・脳トレ目的に限定され、商業利用や不正な複数アカウント作成は禁止です。" },
        { label: "提供と停止：", text: "同期はベストエフォートで提供され、不正行為時には停止される場合があります。" },
        { label: "セルフサービス削除：", text: "設定 -> サポートと情報 -> 「アカウントとデータを削除」または sudokutogethermode@gmail.com 宛の申請でいつでも全削除できます。" },
      ],
      s4Header: "4. 知的財産権",
      s4Text:
        "Sudoku Sync、Block Sync、Memory Sync、および今後の Mo Logic ゲームにおけるすべてのゲームロジック、音声合成コード、UIデザイン、Mo Logic デザインシステムトークン、画像、ロゴ、ソースコードの知的財産権は Mo Logic に帰属します。",
      s5Header: "5. 第三者広告（AdSense & AdMob）",
      s5Text:
        "無料提供のため、Webでは Google AdSense、Androidでは Google AdMob SDK（対象地域での Google UMP 同意に基づくインタースティシャル／リワード広告を含む）を表示します。外部広告主の内容について当社は責任を負いません。",
      s6Header: "6. 保証の否認と責任制限",
      s6Text:
        "Mo Logic（Sudoku Sync、Block Sync、Memory Sync を含む）のソフトウェアは現状のまま提供され、明示・黙示を問わず一切の保証を行いません。データ損失や逸失利益を含むいかなる損害についても、開発者は責任を負わないものとします。",
      s7Header: "7. アカウント削除および利用終了",
      s7Text:
        "利用はいつでも終了でき、設定の「アカウントとデータを削除」から全データを即座に削除できます。規約違反時にはアクセス停止を行う権利を有します。",
      s8Header: "8. お問い合わせ",
      s8Intro: "本利用規約に関するお問い合わせ・法的通知はこちらまでお送りください：",
      s8TurnaroundLabel: "返信目安：",
      s8TurnaroundValue: "24〜48営業時間以内。",
    },
    contactComposer: {
      sectionLabel: "サポートメッセージ作成",
      helperText:
        "トピックを選択して本文を編集・コピーできます。空のメールウィンドウが開く心配はありません。",
      subjectLabel: "件名",
      messageLabel: "メッセージテンプレート",
      copyMessageBtn: "メッセージをコピー",
      messageCopiedBtn: "コピーしました",
      copyEmailBtn: "メールアドレスをコピー",
      emailCopiedBtn: "メールをコピーしました",
      openPrivacyBtn: "プライバシー・UMPオプトアウトを開く",
      openDeleteSettingsBtn: "設定 -> アカウントとデータを削除へ",
      topics: {
        bug: {
          label: "不具合報告",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "アプリバージョン: v1.0.3\n対象ゲーム (Sudoku Sync / Block Sync / Memory Sync): \n利用環境 (Web / Android): \n該当画面・機能: \n再現手順: \n期待する動作と実際の動作: ",
        },
        privacy: {
          label: "プライバシー / UMP同意",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "アプリバージョン: v1.0.3\n対象ゲーム (Sudoku Sync / Block Sync / Memory Sync): \n利用環境 (Web / Android): \n区分 (GDPR / CCPA / AdSense / AdMob AAID / UMP): \nお問い合わせ内容: ",
        },
        deletion: {
          label: "アカウント・データ削除",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "アプリバージョン: v1.0.3\nプレイヤー表示名 / メールアドレス: \n依頼内容: Mo Logic（Sudoku Sync、Block Sync、Memory Sync）の Firestore プロフィール、対戦・ランキング記録、FCM 通知トークンの完全削除を希望します。",
        },
      },
    },
    about: {
      publisherBadge: "開発・公開: Mo Logic",
      publisherHeader: "独立パズルスタジオと品質方針",
      publisherText:
        "Mo Logic は Web（https://sudokusync.com、/blocks、/memory）ならびに Google Play Android（com.mologic.sudokusync）向けに、Sudoku Sync、Block Sync、Memory Sync をひとつの統合パズルエコシステムとして独立開発・公開しています。クラシック9x9数独に加え、Block Sync（Classic／Time Rush）や Memory Sync（Classic／Smart Pairs／Flash Match）をボーダーレスなパステルUI・ライト/ダーク対応・オフライン保存でお楽しみいただけます。",
      engineHeader: "決定的9x9エンジンと難易度別ヒント数",
      engineIntro:
        "すべてのクラシック9x9盤面は Mulberry32 PRNG により生成され、人間向けロジック評価と MRV ビットマスク検証によって「唯一解」であることが数学的に確認されています。",
      difficultySpecs: [
        {
          level: "EASY",
          label: "初級 (Easy)",
          cluesBadge: "ヒント 51",
          summary: "行・列・3x3ブロックの基本スキャンで気持ちよく解ける入門レベル。",
        },
        {
          level: "MEDIUM",
          label: "中級 (Medium)",
          cluesBadge: "ヒント 39",
          summary: "交差する候補の絞り込みを練習できるバランスの良い難易度。",
        },
        {
          level: "HARD",
          label: "上級 (Hard)",
          cluesBadge: "ヒント 30",
          summary: "ペアやポインティング、上級/達人限定の自動メモを活用する論理勝負。",
        },
        {
          level: "EXPERT",
          label: "達人 (Expert)",
          cluesBadge: "ヒント 25",
          summary: "X-Wing などの連鎖消去が鍵になる最小限の初期配置。",
        },
      ],
      multiplayerHeader: "統合クロスゲーム・ライブ＆非同期マルチプレイ",
      multiplayerText:
        "Mo Logic 共通のマルチプレイ基盤により、6桁のルーム番号、任意のPIN保護、?room= 共有リンクを使って、Sudoku Sync（同一9x9シード）、Block Sync（Classic／Time Rush）、Memory Sync（Classic／Smart Pairs／Flash Match）でライブおよび非同期対戦を楽しめます。Google ログインで戦績やフレンド、最近のプレイヤー、ゴーストモードを同期できます。",
      assistantsText:
        "同一数字の強調、残り数字の表示、関連エリア強調、完了数字の自動切替、メモの自動削除、自動メモ（上級・達人限定）、ファストフィルの7つのスマートアシストを搭載しています。",
      exploreHeader: "ルール・ツール・サポートを見る",
      exploreRulesLabel: "ルール＆戦略ハブ",
      exploreSolverLabel: "インタラクティブ・ソルバー",
      exploreDailyLabel: "デイリーチャレンジ",
      exploreContactLabel: "お問い合わせ",
    },
  },

  ko: {
    metaLine: "시행일: 2026년 8월 12일 | 버전: 1.0.3 | 플랫폼: 웹 및 Android 앱",
    privacy: {
      title: "개인정보 처리방침",
      intro:
        "Mo Logic(Sudoku Sync, Block Sync, Memory Sync 및 모든 연동 퍼즐 게임, 크로스 게임 멀티플레이어 방, 웹 포털 https://sudokusync.com, 공식 Android 앱 운영)은 플레이어의 개인정보 보호를 최우선으로 생각합니다. 본 방침은 Mo Logic 플랫폼 전반에서 수집·저장·처리되는 정보 유형과 GDPR, CCPA/CPRA, COPPA, Google Play 데이터 보안 정책, Google AdSense 및 Google AdMob 정책 준수 방식을 상세히 안내합니다.",
      s1Header: "1. 정보 수집 및 데이터 저장 아키텍처",
      s1Intro: "당사는 엄격한 데이터 최소화 원칙을 따르며 기기 내 로컬 저장소와 클라우드 기록을 명확히 구분합니다:",
      s1LocalStorage: {
        label: "클라이언트 로컬 저장소(브라우저 및 기기 전용):",
        text: "표준 브라우저 localStorage는 다크 모드, 사운드, 햅틱, 실수 제한, 타이머 표시, 진행 중인 Sudoku 보드/메모, 저장된 Block Sync 기록 및 Memory Sync 세션/일일 연속 기록 등 UI 환경설정 유지를 위해서만 기기 내부에 사용되며 외부 마케팅 업체에 판매되거나 전송되지 않습니다.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore(실시간 멀티플레이어 및 순위표):",
        intro: "Mo Logic 게임 전반의 멀티플레이어 방, 챌린지 또는 글로벌 매치 참여 시 다음의 비민감 게임 정보만 저장됩니다:",
        bullets: [
          "익명 챌린지 / 방 ID, 시드 번호 및 난이도 또는 모드.",
          "플레이어 닉네임(사용자 지정 영숫자) 및 사용자 ID.",
          "매치 성과 지표: 완료 시간(초), 실수/이동 횟수, 정확도 및 승패 결과.",
          "Mo Logic 타이틀 간 크로스 게임 멀티플레이어 방 텔레메트리(sudoku/blocks/memory 등의 게임 유형, Classic/Time Rush/Smart Pairs/Flash Match 모드, 점수, 방 순위 포함)는 방 참여자와 최근 플레이어에게 공개되며, 만료 시 자동 정리·삭제됩니다.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging(FCM) 및 기기 식별자:",
        text: "알림 권한을 허용하면 실시간 초대, 대결 알림 및 매치 결과 업데이트 전송을 위해서만 익명 FCM 토큰과 익명 기기 ID가 생성됩니다. 푸시 토큰은 앱 간 추적, 핑거프린팅 또는 광고 목적으로 절대 사용되지 않습니다.",
        controlLabel: "사용자 제어 및 철회:",
        controlText: '설정 -> "푸시 알림" 토글 또는 기기/브라우저 앱 설정에서 언제든 알림을 켜거나 끌 수 있습니다.',
      },
      s1Auth: {
        label: "Firebase Authentication 및 클라우드 동기화(선택 사항):",
        text: "Firebase Authentication(Google OAuth)으로 로그인 시 세션 인증과 통계/저장 상태 기기 간 동기화를 위해서만 기본 프로필 정보(표시 이름, 이메일, 고유 사용자 ID)를 수신합니다. 익명 게스트 세션은 물리적으로 격리된 로컬 보관함에서 실행되며 명시적 로그인 없이 개인 계정에 기록하지 않습니다. 비밀번호, 연락처, 기기 파일, 금융 정보는 일절 수집하지 않습니다.",
      },
      s1ServerLogs: {
        label: "인프라 및 진단 서버 로그:",
        text: "Google Firebase Hosting과 당사 서버는 운영 보안, DDoS 방어 및 요청 제한 무결성 유지를 위해서만 표준 웹 요청 로그(IP 주소, User-Agent, 타임스탬프)를 자동 처리합니다.",
      },
      s2Header: "2. 광고, Google AdSense, AdMob SDK, AAID 및 Google UMP 동의",
      s2P1: "Mo Logic 게임(Sudoku Sync, Block Sync 및 Memory Sync 포함)을 무료로 제공하기 위해 웹에서는 Google AdSense, Android 앱에서는 Google AdMob SDK를 사용합니다. 지역 및 동의 선택에 따라 Google과 파트너는 맞춤형 광고 또는 비맞춤형/제한적 광고(맞춤형 광고 동의를 거부하거나 수신 거부한 경우)를 게재할 수 있습니다. 웹에서는 쿠키(DoubleClick / DART 쿠키 포함)와 식별자가 사용되며, Android에서는 광고 게재, 빈도 제한 및 사기 방지를 위해 Android 광고 ID(AAID), 앱 상호작용 이벤트 및 진단 신호가 처리될 수 있습니다.",
      s2P2: "EEA, 영국 및 스위스 등 규제 지역에서 광고를 요청하기 전에 모바일 앱은 Google UMP(User Messaging Platform) Consent SDK를 통해 명확한 개인정보 선택 창을 표시합니다. 맞춤형 광고를 거부한 경우 허용 범위 내에서 비맞춤형/제한적 광고만 제공됩니다. 동의는 언제든 Sudoku Sync의 설정 -> \"광고 개인정보 및 동의 설정\", 또는 Block Sync와 Memory Sync의 설정 -> \"계정 및 약관\" -> \"광고 개인정보 및 동의 설정\"에서 변경하거나 철회할 수 있습니다. 웹에서는 EEA, 영국 및 스위스 방문자도 Google의 웹 Consent Management Platform(CMP) 및/또는 브라우저 쿠키 설정을 통해 언제든 광고 동의를 관리하거나 철회할 수 있습니다.",
      s2BoxTitle: "광고 투명성, AAID 제어 및 수신 거부 포털:",
      s2BoxIntro: "언제든 맞춤형 광고를 거부하거나 모바일 광고 ID 재설정 및 쿠키 설정을 관리할 수 있습니다:",
      s2AndroidAaid: {
        label: "Android 광고 ID(AAID) 수신 거부 / 재설정:",
        text: "Android 기기에서 설정 -> Google -> 광고(또는 설정 -> 개인정보 보호 -> 광고)로 이동하여 광고 ID를 재설정하거나 광고 맞춤설정을 해제할 수 있습니다.",
      },
      s2GooglePartnerSitesLabel: "Google 서비스를 사용하는 사이트 또는 앱의 정보를 Google에서 사용하는 방법",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "광고 트래픽 및 품질 보호:",
        text: "자동화 봇, 클릭 팜, 반복적인 수동 광고 클릭, 프록시 조작 등은 엄격히 금지되며 자동 필터링됩니다.",
      },
      s3Header: "3. 삭제권 / 계정 및 데이터 삭제(Google Play 및 글로벌 기준)",
      s3Intro:
        "GDPR, CCPA/CPRA, DPDP 및 Google Play 데이터 보안 가이드라인에 따라 모든 플레이어는 계정 및 관련 데이터의 영구 삭제를 요청할 권리가 있습니다.",
      s3BoxTitle: "계정 및 데이터 삭제 방법:",
      s3InApp: {
        label: "앱 내 즉시 삭제(셀프 서비스):",
        text: 'Sudoku Sync에서는 설정 -> 지원 및 정보 -> "계정 및 모든 데이터 삭제"를, Block Sync와 Memory Sync에서는 설정 -> "계정 및 약관" -> "Mo Logic 계정 삭제 (전체 게임)"을 누르면 Firestore 클라우드 프로필, 접속 상태, 활성 멀티플레이어 방 문서, 저장된 FCM 토큰, 기기 localStorage/sessionStorage 캐시가 즉시 영구 삭제되고 인증 세션이 해지됩니다.',
      },
      s3Email: {
        label: "웹 및 이메일 요청(대체 경로):",
        text: "앱에 접근할 수 없거나 삭제한 경우 sudokutogethermode@gmail.com 으로 닉네임 또는 이메일과 함께 삭제를 요청해 주세요. 24~48영업시간 이내에 처리 및 안내드립니다.",
      },
      s3RightsIntro: "EEA, 영국 및 전 세계 이용자의 추가 법적 권리:",
      s3RightsBullets: [
        { label: "열람권:", text: "저장된 플레이어 및 순위표 기록 사본 요청." },
        { label: "정정권:", text: "앱 내에서 언제든 플레이어 닉네임 수정 가능." },
        { label: "처리 제한 및 이동권:", text: "처리 제한 또는 매치 텔레메트리 내보내기 요청." },
      ],
      s4Header: "4. 캘리포니아 개인정보 보호 권리(CCPA / CPRA)",
      s4Text:
        "캘리포니아 거주자는 수집 데이터 범주 확인 및 삭제를 요청할 수 있습니다. 당사는 금전적 또는 상업적 대가를 위해 귀하의 개인정보를 제3자에게 판매하거나 공유하지 않습니다.",
      s5Header: "5. 아동 개인정보 보호(COPPA)",
      s5Text:
        "Mo Logic 게임(Sudoku Sync, Block Sync 및 Memory Sync 포함)은 만 13세 미만(EEA/UK에서는 만 16세 미만) 아동의 개인정보를 고의로 수집하지 않습니다. 플레이를 위해 실명, 주소, 전화번호를 요구하지 않으며, 아동 정보 제출이 확인될 경우 sudokutogethermode@gmail.com 으로 연락 주시면 즉시 삭제합니다.",
      s6Header: "6. 데이터 보유 기간 및 보안 제어",
      s6Text:
        "멀티플레이어 방은 만료 시 자동 삭제되며 30일이 지난 매치 기록도 데이터베이스에서 자동 정리됩니다. 모든 클라이언트-서버 통신은 TLS/HTTPS로 암호화되며 엄격한 Firestore 보안 규칙으로 무단 변조를 차단합니다.",
      s7Header: "7. 문의처",
      s7Intro: "개인정보 처리방침 및 데이터 관리에 대한 문의는 아래로 연락해 주세요:",
      s7TurnaroundLabel: "응답 시간:",
      s7TurnaroundValue: "24~48영업시간 이내.",
    },
    terms: {
      title: "서비스 이용약관",
      intro:
        "Mo Logic 멀티게임 퍼즐 플랫폼(Sudoku Sync, Block Sync, Memory Sync 및 향후 Mo Logic 게임 포함, https://sudokusync.com 및 공식 Android 앱)에 접속·설치하거나 플레이함으로써 귀하는 본 이용약관 및 관련 법령을 준수할 것에 동의합니다. 동의하지 않는 경우 앱을 이용할 수 없습니다.",
      s1Header: "1. 서비스 설명 및 무료 제공",
      s1Text:
        'Mo Logic은 무료 디지털 논리, 블록 배치 및 기억력 퍼즐 게임(Sudoku Sync, Block Sync, Memory Sync 및 향후 출시작), 결정적 시드 멀티플레이어 방, 실시간 순위표 및 훈련 도구를 "있는 그대로(AS IS)" 및 "이용 가능한 범위(AS AVAILABLE)" 기준으로 제공합니다. 최신 게임이나 멀티플레이어 방에 참여하려면 최신 앱 버전으로 업데이트해야 할 수 있습니다(Update Required 호환성 보호).',
      s2Header: "2. 페어플레이, 부정행위 방지 및 커뮤니티 기준",
      s2Intro: "Sudoku Sync, Block Sync, Memory Sync 및 향후 Mo Logic 게임에서 공정한 경쟁 환경을 유지하기 위해 모든 플레이어는 다음 페어플레이 규칙을 준수해야 합니다:",
      s2BoxTitle: "페어플레이 및 부정행위 방지 정책:",
      s2Bullets: [
        { label: "자동 봇 및 솔버 금지:", text: "퍼즐을 풀거나 플레이를 모방하는 봇, 스크립트, 오토클리커, 헤드리스 브라우저 사용 금지." },
        { label: "클라이언트 변조 및 메모리 조작 금지:", text: "코드 수정, 디버깅 스크립트 삽입, 런타임 메모리 변조로 기록을 조작하는 행위 금지." },
        { label: "네트워크 및 API 조작 금지:", text: "동기화 패킷 가로채기·위조·과부하 전송 및 매치 결과 조작 금지." },
        { label: "건전한 닉네임 사용:", text: "모욕적이거나 부적절한 닉네임은 금지되며 자동 욕설 필터 및 영숫자 검증이 적용됩니다." },
        { label: "광고 부정행위 금지:", text: "자동화되거나 기만적인 광고 클릭 행위는 엄격히 금지됩니다." },
      ],
      s2Penalty: {
        label: "위반 시 제재:",
        text: "부정행위 탐지 시 기록 실격, 공개 순위표 제거 및 프로필·기기 이용 제한 조치가 취해집니다.",
      },
      s3Header: "3. 클라우드 계정 및 동기화 이용",
      s3Intro: "Mo Logic 게임(Sudoku Sync, Block Sync, Memory Sync 및 연동 타이틀)을 게스트로 플레이하거나 Google 계정을 연결해 확장 기능을 사용할 수 있습니다:",
      s3Bullets: [
        { label: "기기 간 동기화:", text: "통계, 해결 기록, 최고 기록, 설정 및 저장된 퍼즐 상태를 웹과 Android 간 안전하게 동기화합니다." },
        { label: "계정 보안 책임:", text: "Google 계정 보안 유지와 인증 세션에서 발생하는 모든 활동에 대한 책임은 본인에게 있습니다." },
        { label: "개인적·비상업적 이용:", text: "개인 오락 및 두뇌 훈련 목적에 한하며 상업적 악용이나 다중 부정 계정 생성을 금지합니다." },
        { label: "서비스 제공 및 중지:", text: "최선의 노력으로 제공되며 악의적 행위 발견 시 동기화 기능이 제한될 수 있습니다." },
        { label: "셀프 삭제:", text: '설정 -> 지원 및 정보 -> "계정 및 데이터 삭제" 또는 sudokutogethermode@gmail.com 요청을 통해 언제든 완전 삭제할 수 있습니다.' },
      ],
      s4Header: "4. 지식재산권",
      s4Text:
        "Sudoku Sync, Block Sync, Memory Sync 및 향후 Mo Logic 게임의 모든 게임 로직 엔진, 사운드 합성 코드, UI 디자인, Mo Logic 디자인 시스템 토큰, 그래픽, 로고 및 소프트웨어 코드는 Mo Logic의 지식재산권으로 보호됩니다.",
      s5Header: "5. 제3자 광고(AdSense 및 AdMob)",
      s5Text:
        "서비스 무료 운영을 위해 웹에서는 Google AdSense, Android에서는 Google AdMob SDK(해당 지역 Google UMP 동의 하에 전면·보상형 광고 포함 가능)가 제공됩니다. 외부 광고주의 콘텐츠에 대해서는 책임지지 않습니다.",
      s6Header: "6. 보증의 부인 및 책임의 제한",
      s6Text:
        "Mo Logic(Sudoku Sync, Block Sync 및 Memory Sync 포함)의 자료와 소프트웨어는 '있는 그대로' 제공되며 명시적·묵시적 보증을 부인합니다. 이용 또는 이용 불능으로 인한 데이터 손실 등의 손해에 대해 개발자는 책임을 지지 않습니다.",
      s7Header: "7. 계정 삭제 및 이용 해지",
      s7Text:
        '언제든 앱 사용을 중단하고 설정의 "계정 및 데이터 삭제"로 모든 데이터를 즉시 삭제할 수 있습니다. 약관 위반 시 닉네임 삭제 및 접근 제한 권리를 보유합니다.',
      s8Header: "8. 문의처",
      s8Intro: "이용약관 관련 문의 및 법적 통지는 아래 이메일로 보내주세요:",
      s8TurnaroundLabel: "응답 시간:",
      s8TurnaroundValue: "24~48영업시간 이내.",
    },
    contactComposer: {
      sectionLabel: "지원 메시지 작성기",
      helperText:
        "주제를 선택하고 메시지를 수정·복사한 뒤 지원 이메일로 보내세요. 빈 메일 팝업 창이 열리지 않습니다.",
      subjectLabel: "제목",
      messageLabel: "메시지 템플릿",
      copyMessageBtn: "메시지 복사",
      messageCopiedBtn: "복사됨",
      copyEmailBtn: "이메일 복사",
      emailCopiedBtn: "이메일 복사됨",
      openPrivacyBtn: "개인정보 처리방침 및 UMP 설정 열기",
      openDeleteSettingsBtn: "설정 -> 계정 및 데이터 삭제로 이동",
      topics: {
        bug: {
          label: "버그 제보",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "앱 버전: v1.0.3\n게임 (Sudoku Sync / Block Sync / Memory Sync): \n플랫폼 (Web / Android): \n화면 / 기능: \n재현 방법: \n예상 동작 vs 실제 동작: ",
        },
        privacy: {
          label: "개인정보 / UMP 동의",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "앱 버전: v1.0.3\n게임 (Sudoku Sync / Block Sync / Memory Sync): \n플랫폼 (Web / Android): \n항목 (GDPR / CCPA / AdSense / AdMob AAID / UMP): \n문의 내용: ",
        },
        deletion: {
          label: "계정 및 데이터 삭제",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "앱 버전: v1.0.3\n플레이어 닉네임 / 이메일: \n요청 내용: Mo Logic(Sudoku Sync, Block Sync 및 Memory Sync) Firestore 프로필, 순위/매치 기록 및 푸시 알림 토큰의 영구 삭제를 요청합니다.",
        },
      },
    },
    about: {
      publisherBadge: "Mo Logic 제작 · 퍼블리싱",
      publisherHeader: "독립 퍼즐 스튜디오 및 품질 기준",
      publisherText:
        "독립 퍼즐 스튜디오 Mo Logic은 통합 생태계 안에서 웹(https://sudokusync.com, /blocks, /memory)과 Google Play Android(com.mologic.sudokusync)용으로 Sudoku Sync, Block Sync, Memory Sync를 함께 제작·배포합니다. 클래식 9x9 스도쿠 외에도 Block Sync(Classic·Time Rush)와 Memory Sync(Classic Pairs, Smart Pairs, 3웨이브 Flash Match)를 파스텔 UI, 라이트/다크 테마, 오프라인 저장과 함께 제공합니다.",
      engineHeader: "결정론적 9x9 퍼즐 엔진 및 단서 수 검증",
      engineIntro:
        "모든 클래식 9x9 퍼즐은 시드 기반 Mulberry32 PRNG 생성기와 휴먼 로직 난이도 엔진, MRV 비트마스크 솔버 검증을 거쳐 단 하나의 유일한 정답이 보장됩니다:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "쉬움 (Easy)",
          cluesBadge: "단서 51개",
          summary: "가로줄, 세로줄, 3x3 박스 스캔 중심의 가벼운 워밍업 퍼즐.",
        },
        {
          level: "MEDIUM",
          label: "보통 (Medium)",
          cluesBadge: "단서 39개",
          summary: "교차 추론과 기본 후보 소거를 연습하는 균형 잡힌 난이도.",
        },
        {
          level: "HARD",
          label: "어려움 (Hard)",
          cluesBadge: "단서 30개",
          summary: "페어, 포인팅 기법과 어려움/전문가 전용 자동 메모 활용 모드.",
        },
        {
          level: "EXPERT",
          label: "전문가 (Expert)",
          cluesBadge: "단서 25개",
          summary: "고급 연쇄 소거와 X-Wing 패턴을 요구하는 최소 단서 보드.",
        },
      ],
      multiplayerHeader: "통합 크로스 게임 실시간 & 비동기 멀티플레이어",
      multiplayerText:
        "Mo Logic 공유 멀티플레이어 생태계에서 6자리 숫자 방 코드, 선택적 PIN 잠금, ?room= 공유 링크로 Sudoku Sync(동일 9x9 시드), Block Sync(Classic & Time Rush), Memory Sync(Classic Pairs, Smart Pairs & Flash Match) 모두 실시간 및 비동기 대결을 즐길 수 있습니다. Google 로그인 시 기록, 친구, 최근 플레이어 및 고스트 모드를 동기화합니다.",
      assistantsText:
        "동일 숫자 강조, 남은 숫자 표시, 관련 영역 강조, 완료 숫자 자동 전환, 메모 자동 삭제, 자동 메모(어려움/전문가 전용), 빠른 채우기의 7가지 검증된 스마트 어시스턴트를 제공합니다.",
      exploreHeader: "규칙, 도구 및 지원 바로가기",
      exploreRulesLabel: "규칙 및 전략 허브",
      exploreSolverLabel: "스도쿠 솔버",
      exploreDailyLabel: "일일 챌린지",
      exploreContactLabel: "문의 및 데이터 지원",
    },
  },

  es: {
    metaLine: "Fecha de entrada en vigor: 12 de agosto de 2026 | Versión: 1.0.3 | Plataforma: Web y App Android",
    privacy: {
      title: "Política de Privacidad",
      intro:
        "En Mo Logic (operador de Sudoku Sync, Block Sync, Memory Sync y todos los juegos de lógica conectados, salas multijugador entre juegos, portales web en https://sudokusync.com y aplicaciones oficiales para Android), consideramos la privacidad de nuestros jugadores de suma importancia. Este documento detalla qué información se recopila, almacena y procesa en todo el ecosistema Mo Logic, cumpliendo con GDPR, CCPA/CPRA, COPPA, Google Play Data Safety, Google AdSense y Google AdMob.",
      s1Header: "1. Recopilación de Información y Arquitectura de Almacenamiento",
      s1Intro:
        "Operamos bajo minimización estricta de datos, diferenciando claramente entre almacenamiento local y registros en la nube:",
      s1LocalStorage: {
        label: "Almacenamiento Local en el Dispositivo (Solo Navegador y Dispositivo):",
        text: "El localStorage del navegador se usa estrictamente en tu dispositivo para guardar preferencias (Modo oscuro, sonido, vibración), límites de errores, temporizador, tableros y notas activas de Sudoku, partidas de Block Sync y sesiones y rachas diarias de Memory Sync. Nunca se vende ni comparte con terceros con fines comerciales.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (Multijugador en Tiempo Real y Clasificaciones):",
        intro: "Al participar en salas multijugador, desafíos o clasificaciones globales en los juegos de Mo Logic, solo se almacenan parámetros no sensibles:",
        bullets: [
          "ID anónimo del desafío o sala, semilla y nivel de dificultad o modo.",
          "Apodo alfanumérico elegido por el jugador e ID de usuario.",
          "Métricas de rendimiento: tiempo de resolución (segundos), errores/movimientos, precisión y victoria/derrota.",
          "Telemetría de salas multijugador entre juegos de Mo Logic (incluyendo el tipo de juego como sudoku, blocks o memory, modos como Classic, Time Rush, Smart Pairs o Flash Match, puntuación y clasificación de sala) visible para los participantes de la sala y Jugadores Recientes, con caducidad y limpieza automática de salas.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) e Identificadores de Dispositivo:",
        text: "Si concedes permiso de notificaciones, se genera un token anónimo FCM y un identificador anónimo solo para enviar invitaciones, alertas de duelo y resultados. Nunca se usan para seguimiento entre apps ni publicidad.",
        controlLabel: "Control y Revocación del Usuario:",
        controlText: 'Puedes activar o desactivar las notificaciones en Ajustes -> "Notificaciones Push" o desde los ajustes de tu navegador o sistema operativo.',
      },
      s1Auth: {
        label: "Firebase Authentication y Sincronización en la Nube (Opcional):",
        text: "Al iniciar sesión con Google mediante Firebase Authentication (Google OAuth), recibimos credenciales básicas (Nombre visible, correo e ID de usuario) únicamente para autenticar la sesión y sincronizar tus estadísticas y partidas entre dispositivos. Las sesiones de Invitado anónimas funcionan en un espacio local aislado sin escribir en perfiles privados. No recopilamos contraseñas, contactos ni datos financieros.",
      },
      s1ServerLogs: {
        label: "Registros de Infraestructura y Diagnóstico:",
        text: "Google Firebase Hosting y nuestro servidor Express procesan registros estándar (IP, user-agent, marcas de tiempo y limitación de tasa) exclusivamente para seguridad operativa y prevención de DDoS.",
      },
      s2Header: "2. Publicidad, Google AdSense, AdMob SDK, AAID y Consentimiento Google UMP",
      s2P1: "Para mantener gratuitos los juegos de Mo Logic (incluidos Sudoku Sync, Block Sync y Memory Sync) usamos Google AdSense en la web y Google AdMob SDK en nuestra app oficial de Android. Según tu región y preferencias, Google y sus socios pueden mostrar tanto anuncios personalizados como anuncios no personalizados o limitados (cuando rechazas el consentimiento personalizado o desactivas la personalización). En la web se emplean cookies (incluida DoubleClick / DART) y balizas web; en Android, el SDK de AdMob puede procesar el Android Advertising ID (AAID), eventos de interacción y señales técnicas para entrega de anuncios, límite de frecuencia y prevención de fraude.",
      s2P2: "Antes de solicitar anuncios en regiones reguladas (incluidos el EEE, el Reino Unido y Suiza), la app utiliza Google UMP (User Messaging Platform) Consent SDK para ofrecer un diálogo claro de privacidad. Si rechazas los anuncios personalizados, solo se mostrarán anuncios no personalizados o limitados cuando corresponda. Puedes gestionar o revocar tu consentimiento en cualquier momento en Sudoku Sync desde Ajustes -> \"Privacidad de Anuncios y Consentimiento\", o en Block Sync y Memory Sync desde Ajustes -> \"Cuenta y Legal\" -> \"Privacidad de Anuncios y Consentimiento\". En la web, los visitantes del EEE, el Reino Unido y Suiza también pueden gestionar o revocar su consentimiento publicitario en cualquier momento mediante la Plataforma de Gestión del Consentimiento (CMP) web de Google y/o la configuración de cookies de su navegador.",
      s2BoxTitle: "Transparencia Publicitaria, Controles AAID y Portales de Exclusión:",
      s2BoxIntro: "Puedes desactivar anuncios personalizados, restablecer tu ID de publicidad móvil o gestionar cookies en cualquier momento:",
      s2AndroidAaid: {
        label: "Exclusión / Restablecimiento de AAID en Android:",
        text: "Abre Ajustes de Android -> Google -> Anuncios (o Ajustes -> Privacidad -> Anuncios) para restablecer tu ID de publicidad o desactivar la personalización.",
      },
      s2GooglePartnerSitesLabel: "Cómo utiliza Google la información de sitios web o aplicaciones que utilizan nuestros servicios",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "Protección contra Tráfico Inválido:",
        text: "Los bots, granjas de clics, clics repetidos manuales o manipulaciones por proxy están estrictamente prohibidos.",
      },
      s3Header: "3. Derecho de Supresión / Eliminación de Cuenta y Datos (Google Play y Normas Globales)",
      s3Intro:
        "Bajo GDPR, CCPA/CPRA, DPDP y las normas Google Play Data Safety, todo jugador tiene derecho a eliminar permanentemente su cuenta y registros asociados.",
      s3BoxTitle: "Métodos de Eliminación de Cuenta y Datos:",
      s3InApp: {
        label: "Directamente en la App (Autoservicio Instantáneo):",
        text: 'En Sudoku Sync, abre Ajustes -> SOPORTE E INFORMACIÓN -> "Eliminar cuenta y datos". En Block Sync y Memory Sync, abre Ajustes -> "Cuenta y Legal" -> "Eliminar cuenta Mo Logic (Todos los juegos)". Esto borra de inmediato tu perfil de Firestore, documentos de presencia, salas activas, tokens FCM, localStorage y sessionStorage del dispositivo y revoca la sesión.',
      },
      s3Email: {
        label: "Solicitud Web y por Correo (Canal Alternativo):",
        text: "Si ya no tienes acceso a la app, solicita la eliminación escribiendo a sudokutogethermode@gmail.com indicando tu nombre de jugador o correo. Procesamos y confirmamos en un plazo de 24 a 48 horas hábiles.",
      },
      s3RightsIntro: "Derechos legales adicionales en el EEE, Reino Unido y el resto del mundo:",
      s3RightsBullets: [
        { label: "Derecho de Acceso:", text: "Solicitar copia de tus registros de jugador y clasificaciones." },
        { label: "Derecho de Rectificación:", text: "Modificar tu apodo de jugador en cualquier momento en la app." },
        { label: "Limitación y Portabilidad:", text: "Solicitar limitación del tratamiento o exportación de tu telemetría." },
      ],
      s4Header: "4. Derechos de Privacidad en California (CCPA / CPRA)",
      s4Text:
        "Los residentes de California tienen derecho a conocer y solicitar la eliminación de sus datos. NO vendemos ni compartimos tu información personal con terceros por consideración monetaria o comercial.",
      s5Header: "5. Privacidad Infantil (COPPA)",
      s5Text:
        "Los juegos de Mo Logic (incluidos Sudoku Sync, Block Sync y Memory Sync) no recopilan intencionadamente datos personales de menores de 13 años (o de 16 en EEE/Reino Unido). No exigimos nombres reales, direcciones ni teléfonos. Si crees que un menor ha enviado información personal, escríbenos a sudokutogethermode@gmail.com para borrarla de inmediato.",
      s6Header: "6. Conservación de Datos y Controles de Seguridad",
      s6Text:
        "Las salas multijugador caducan automáticamente y los registros de partidas mayores de 30 días se purgan de forma automática. Todo el tráfico va cifrado mediante TLS/HTTPS y reglas estrictas de Firestore protegen cada documento.",
      s7Header: "7. Contacto",
      s7Intro: "Para consultas sobre esta Política de Privacidad o gestión de datos, contacta con nuestro equipo:",
      s7TurnaroundLabel: "Tiempo de Respuesta:",
      s7TurnaroundValue: "En un plazo de 24 a 48 horas hábiles.",
    },
    terms: {
      title: "Términos de Servicio",
      intro:
        "Al acceder, instalar o jugar a cualquier título de la plataforma multijuego de Mo Logic — incluidos Sudoku Sync, Block Sync, Memory Sync y futuros juegos de Mo Logic (en https://sudokusync.com o en nuestra app oficial para Android) — aceptas quedar vinculado por estos Términos de Servicio y las leyes aplicables.",
      s1Header: "1. Descripción del Servicio y Acceso Gratuito",
      s1Text:
        'Mo Logic ofrece juegos digitales gratuitos de lógica, colocación de bloques y memoria (incluidos Sudoku Sync, Block Sync, Memory Sync y próximos títulos), salas deterministas con semilla, clasificaciones en tiempo real y herramientas de entrenamiento "TAL CUAL" y "SEGÚN DISPONIBILIDAD", reservándonos el derecho de modificar funciones. Además, unirse a juegos nuevos o salas multijugador puede requerir actualizar a la última versión de la aplicación (control de compatibilidad Update Required).',
      s2Header: "2. Juego Limpio, Anti-Trampas y Normas de Comunidad",
      s2Intro: "Para preservar competiciones honestas en Sudoku Sync, Block Sync, Memory Sync y futuros lanzamientos de Mo Logic, aceptas cumplir estrictamente nuestras normas de Juego Limpio:",
      s2BoxTitle: "Política de Juego Limpio y Anti-Trampas:",
      s2Bullets: [
        { label: "Sin Bots ni Solvers Automáticos:", text: "Prohibido usar bots, scripts resolutores, autoclickers o navegadores headless." },
        { label: "Sin Alteración de Cliente o Memoria:", text: "Prohibido modificar código, inyectar depuradores o alterar memoria para manipular tiempos." },
        { label: "Sin Manipulación de Red o API:", text: "Prohibido interceptar, falsificar o inundar paquetes de sincronización." },
        { label: "Apodos Apropiados:", text: "Prohibidos nombres ofensivos o abusivos; se aplican filtros automáticos y validación alfanumérica." },
        { label: "Cero Fraude Publicitario:", text: "Prohibidos los clics automatizados o engañosos en anuncios." },
      ],
      s2Penalty: {
        label: "Sanciones:",
        text: "Cualquier manipulación detectada conlleva descalificación inmediata, retirada de clasificaciones y suspensión del perfil o dispositivo.",
      },
      s3Header: "3. Cuenta en la Nube y Sincronización",
      s3Intro: "Puedes jugar a los títulos de Mo Logic (Sudoku Sync, Block Sync, Memory Sync y juegos conectados) como invitado o vincular tu cuenta Google:",
      s3Bullets: [
        { label: "Sincronización Multidispositivo:", text: "Guarda estadísticas, historial, mejores tiempos, ajustes y tableros entre Web y Android." },
        { label: "Confidencialidad:", text: "Eres responsable de la seguridad de tus credenciales de Google y la actividad de tu sesión." },
        { label: "Uso Personal y No Comercial:", text: "Uso exclusivo para entretenimiento personal y entrenamiento mental." },
        { label: "Disponibilidad y Suspensión:", text: "Se ofrece bajo mejor esfuerzo y puede suspenderse ante abuso o violación de normas." },
        { label: "Eliminación en Autoservicio:", text: 'En cualquier momento en Ajustes -> Soporte e Info -> "Eliminar Cuenta y Datos" o escribiendo a sudokutogethermode@gmail.com.' },
      ],
      s4Header: "4. Propiedad Intelectual",
      s4Text:
        "Todos los motores lógicos, síntesis procedural de sonido, interfaces, tokens de Mo Logic Design System, gráficos, logotipos y código en Sudoku Sync, Block Sync, Memory Sync y futuros títulos de Mo Logic pertenecen a Mo Logic.",
      s5Header: "5. Publicidad de Terceros (AdSense y AdMob)",
      s5Text:
        "El juego se financia con Google AdSense en Web y Google AdMob SDK en Android (incluidos anuncios intersticiales o recompensados sujetos a consentimiento Google UMP). No respaldamos ni controlamos sitios anunciados.",
      s6Header: "6. Exención de Garantías y Limitación de Responsabilidad",
      s6Text:
        "El software de Mo Logic (incluidos Sudoku Sync, Block Sync y Memory Sync) se entrega 'tal cual', sin garantías expresas ni implícitas. En ningún caso Mo Logic ni sus desarrolladores serán responsables por pérdida de datos o beneficios derivada del uso de nuestros juegos.",
      s7Header: "7. Eliminación de Cuenta y Terminación",
      s7Text:
        'Puedes dejar de usar la app en cualquier momento y borrar todo con "Eliminar Cuenta y Datos" en Ajustes. Nos reservamos el derecho de restringir acceso ante incumplimientos.',
      s8Header: "8. Contacto",
      s8Intro: "Para consultas o avisos legales sobre estos Términos de Servicio, contáctanos en:",
      s8TurnaroundLabel: "Tiempo de Respuesta:",
      s8TurnaroundValue: "En un plazo de 24 a 48 horas hábiles.",
    },
    contactComposer: {
      sectionLabel: "Redactor de Mensaje de Soporte",
      helperText:
        "Elige un tema, personaliza la plantilla y copia el mensaje o correo sin abrir ventanas emergentes en blanco.",
      subjectLabel: "Asunto",
      messageLabel: "Plantilla del Mensaje",
      copyMessageBtn: "Copiar Mensaje",
      messageCopiedBtn: "Mensaje Copiado",
      copyEmailBtn: "Copiar Correo",
      emailCopiedBtn: "Correo Copiado",
      openPrivacyBtn: "Abrir Privacidad y Opt-Out UMP",
      openDeleteSettingsBtn: "Ir a Ajustes -> Eliminar Cuenta y Datos",
      topics: {
        bug: {
          label: "Reportar Error",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "Versión: v1.0.3\nJuego (Sudoku Sync / Block Sync / Memory Sync): \nPlataforma (Web / Android): \nPantalla o función: \nPasos para reproducir: \nResultado esperado vs real: ",
        },
        privacy: {
          label: "Privacidad / Consentimiento UMP",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "Versión: v1.0.3\nJuego (Sudoku Sync / Block Sync / Memory Sync): \nPlataforma (Web / Android): \nTema (GDPR / CCPA / AdSense / AdMob AAID / UMP): \nDetalles de la solicitud: ",
        },
        deletion: {
          label: "Eliminar Cuenta y Datos",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "Versión: v1.0.3\nNombre de jugador / Correo: \nSolicitud: Por favor eliminen permanentemente mi perfil de Firestore de Mo Logic (Sudoku Sync, Block Sync y Memory Sync), registros de partidas y tokens de notificaciones.",
        },
      },
    },
    about: {
      publisherBadge: "Publicado por Mo Logic",
      publisherHeader: "Estudio Independiente de Rompecabezas",
      publisherText:
        "Mo Logic desarrolla y publica de forma independiente Sudoku Sync, Block Sync y Memory Sync para Web (https://sudokusync.com, /blocks y /memory) y Android en Google Play (com.mologic.sudokusync) bajo un mismo ecosistema unificado. Junto al Sudoku clásico 9x9, Block Sync ofrece bloques 9x9 (Classic y Time Rush) y Memory Sync incluye Classic Pairs, Smart Pairs y Flash Match en 3 oleadas, con interfaz pastel sin bordes, temas claro/oscuro y guardado sin conexión.",
      engineHeader: "Motor Determinista 9x9 y Pistas Verificadas",
      engineIntro:
        "Cada tablero clásico de 9x9 se genera con Mulberry32 PRNG y pasa por nuestro evaluador de lógica humana y verificación MRV para garantizar matemáticamente una solución única:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Fácil",
          cluesBadge: "51 Pistas",
          summary: "Escaneo directo de filas, columnas y cajas 3x3 ideal para calentar.",
        },
        {
          level: "MEDIUM",
          label: "Medio",
          cluesBadge: "39 Pistas",
          summary: "Deducciones equilibradas de varios pasos entre intersecciones.",
        },
        {
          level: "HARD",
          label: "Difícil",
          cluesBadge: "30 Pistas",
          summary: "Pares, apuntadores y notas de candidatos con Notas Automáticas.",
        },
        {
          level: "EXPERT",
          label: "Experto",
          cluesBadge: "25 Pistas",
          summary: "Cadenas profundas de eliminación, patrones X-Wing y pistas mínimas.",
        },
      ],
      multiplayerHeader: "Multijugador Unificado en Vivo y Asíncrono Entre Juegos",
      multiplayerText:
        "En el ecosistema multijugador compartido de Mo Logic puedes usar códigos de sala de 6 dígitos, PIN opcional y enlaces ?room= para competir en Sudoku Sync (misma semilla 9x9), Block Sync (Classic y Time Rush) y Memory Sync (Classic Pairs, Smart Pairs y Flash Match). Con Google sincronizas estadísticas, Amigos, Jugadores Recientes y Modo Fantasma.",
      assistantsText:
        "Incluye 7 Asistentes Inteligentes reales: Resaltar Números Idénticos, Mostrar Números Restantes, Resaltar Área Relacionada, Cambio Automático al Completar, Eliminar Notas Automáticamente, Notas Automáticas (Difícil/Experto) y Relleno Rápido.",
      exploreHeader: "Explorar Reglas, Herramientas y Soporte",
      exploreRulesLabel: "Guía de Reglas y Estrategias",
      exploreSolverLabel: "Solucionador de Sudoku",
      exploreDailyLabel: "Desafío Diario",
      exploreContactLabel: "Contacto y Privacidad",
    },
  },

  fr: {
    metaLine: "Date d'entrée en vigueur : 12 août 2026 | Version : 1.0.3 | Plateforme : Web et App Android",
    privacy: {
      title: "Politique de Confidentialité",
      intro:
        "Chez Mo Logic (exploitant Sudoku Sync, Block Sync, Memory Sync et tous nos jeux de logique connectés, salons multijoueurs inter-jeux, portails web sur https://sudokusync.com et applications officielles Android), la confidentialité de nos joueurs est primordiale. Cette politique détaille les données collectées, stockées et traitées sur la plateforme Mo Logic, conformément au RGPD (GDPR), CCPA/CPRA, COPPA, Google Play Data Safety, Google AdSense et Google AdMob.",
      s1Header: "1. Collecte des Données et Architecture de Stockage",
      s1Intro:
        "Nous appliquons une minimisation stricte des données, en distinguant stockage local sur l'appareil et enregistrements cloud :",
      s1LocalStorage: {
        label: "Stockage Local Client (Navigateur et Appareil Uniquement) :",
        text: "Le localStorage est utilisé uniquement sur votre appareil pour conserver vos préférences (Mode sombre, sons, haptique), limites d'erreurs, chronomètre, grilles et notes Sudoku actives, parties Block Sync sauvegardées et sessions/séries quotidiennes Memory Sync. Ces données ne sont jamais vendues ni transmises à des tiers publicitaires.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (Multijoueur en Temps Réel et Classements) :",
        intro: "Lors des salons multijoueurs, défis ou classements sur les jeux Mo Logic, seuls ces paramètres non sensibles sont enregistrés :",
        bullets: [
          "Identifiant anonyme de défi ou salon, graine (seed) et niveau de difficulté ou mode.",
          "Pseudonyme alphanumérique choisi par le joueur et identifiant utilisateur.",
          "Statistiques de partie : temps de résolution (secondes), erreurs/coups, précision et victoire/défaite.",
          "Télémétrie des salons multijoueurs inter-jeux Mo Logic (y compris type de jeu tel que sudoku, blocks ou memory, modes Classic, Time Rush, Smart Pairs ou Flash Match, score et classement du salon) visible par les participants du salon et les Joueurs Récents, avec expiration et nettoyage automatiques des salons.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) et Identifiants d'Appareil :",
        text: "Lorsque vous autorisez les notifications, un jeton anonyme FCM et un identifiant anonyme d'appareil sont générés uniquement pour envoyer invitations, alertes de duel et fins de partie. Les jetons ne servent jamais au pistage ni à la publicité.",
        controlLabel: "Contrôle et Révocation :",
        controlText: 'Activez ou désactivez les notifications à tout moment dans Paramètres -> "Notifications Push" ou via les paramètres système/navigateur.',
      },
      s1Auth: {
        label: "Firebase Authentication et Synchronisation Cloud (Optionnel) :",
        text: "En vous connectant avec Google via Firebase Authentication (Google OAuth), nous recevons uniquement vos informations de base (Nom affiché, e-mail, UID) pour authentifier la session et synchroniser vos statistiques et parties sur vos appareils. Les sessions Invité anonymes fonctionnent dans un coffre local isolé sans écrire dans des profils privés. Aucun mot de passe, contact ou donnée financière n'est collecté.",
      },
      s1ServerLogs: {
        label: "Journaux Serveur d'Infrastructure et Diagnostic :",
        text: "Les journaux web standards (adresse IP, user-agent, horodatage, limitation de débit) sont traités automatiquement par Google Firebase Hosting et notre serveur Express uniquement pour la sécurité et la protection anti-DDoS.",
      },
      s2Header: "2. Publicité, Google AdSense, SDK AdMob, AAID et Consentement Google UMP",
      s2P1: "Pour garder gratuits les jeux Mo Logic (dont Sudoku Sync, Block Sync et Memory Sync), nous utilisons Google AdSense sur le web et le SDK Google AdMob sur Android. Selon votre région et vos choix, Google et ses partenaires peuvent diffuser des annonces personnalisées ou des annonces non personnalisées / limitées (lorsque vous refusez le consentement personnalisé ou vous y opposez). Sur le web, des cookies (dont DoubleClick / DART) et balises mesurent et diffusent les annonces ; sur Android, le SDK AdMob peut traiter l'Android Advertising ID (AAID), les interactions et signaux techniques pour la diffusion, le plafonnement et l'anti-fraude.",
      s2P2: "Avant toute demande publicitaire dans les juridictions réglementées (notamment l'EEE, le Royaume-Uni et la Suisse), notre app utilise le SDK Google UMP (User Messaging Platform) pour présenter vos choix de confidentialité. Si vous refusez les annonces personnalisées, seules des annonces non personnalisées / limitées sont diffusées lorsque cela est autorisé. Vous pouvez gérer ou retirer votre consentement à tout moment dans Sudoku Sync via Paramètres -> \"Confidentialité & Consentement Pub\", ou dans Block Sync et Memory Sync via Paramètres -> \"Compte et Légal\" -> \"Confidentialité & Consentement Pub\". Sur le web, les visiteurs de l'EEE, du Royaume-Uni et de la Suisse peuvent également gérer ou retirer leur consentement publicitaire à tout moment via la plateforme de gestion du consentement (CMP) web de Google et/ou les paramètres de cookies de leur navigateur.",
      s2BoxTitle: "Transparence Publicitaire, Contrôles AAID et Portails d'Opt-Out :",
      s2BoxIntro: "Vous pouvez refuser la publicité personnalisée, réinitialiser votre identifiant publicitaire mobile ou gérer vos cookies à tout moment :",
      s2AndroidAaid: {
        label: "Réinitialisation / Désactivation de l'AAID Android :",
        text: "Ouvrez Paramètres Android -> Google -> Annonces (ou Paramètres -> Confidentialité -> Annonces) pour réinitialiser votre ID publicitaire ou désactiver la personnalisation.",
      },
      s2GooglePartnerSitesLabel: "Comment Google utilise les informations provenant des sites ou applications qui utilisent nos services",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "Protection du Trafic Publicitaire :",
        text: "Bots automatisés, fermes à clics, clics répétés ou contournements par proxy sont strictement interdits et filtrés.",
      },
      s3Header: "3. Droit à l'Effacement / Suppression de Compte et Données (Google Play et Normes Mondiales)",
      s3Intro:
        "Conformément au RGPD, CCPA/CPRA, DPDP et aux règles Google Play Data Safety, chaque joueur dispose du droit absolu de supprimer définitivement son compte et ses données.",
      s3BoxTitle: "Méthodes de Suppression de Compte et Données :",
      s3InApp: {
        label: "Directement dans l'App (Libre-Service Instantané) :",
        text: 'Dans Sudoku Sync, ouvrez Paramètres -> SUPPORT & À PROPOS -> "Supprimer le compte & les données". Dans Block Sync et Memory Sync, ouvrez Paramètres -> "Compte et Légal" -> "Supprimer le compte Mo Logic (Tous les jeux)". Ceci supprime immédiatement votre profil Firestore, présence, documents de salon actifs, jetons FCM, cache localStorage/sessionStorage et révoque votre session.',
      },
      s3Email: {
        label: "Demande Web et E-mail (Canal Alternatif) :",
        text: "Si vous n'avez plus accès à l'app, demandez la suppression à sudokutogethermode@gmail.com en précisant votre pseudo ou e-mail. Traitement confirmé sous 24 à 48 heures ouvrables.",
      },
      s3RightsIntro: "Droits statutaires supplémentaires dans l'EEE, au Royaume-Uni et dans le monde :",
      s3RightsBullets: [
        { label: "Droit d'Accès :", text: "Obtenir une copie de vos données de joueur et classements." },
        { label: "Droit de Rectification :", text: "Modifier votre pseudo directement dans le jeu à tout moment." },
        { label: "Limitation et Portabilité :", text: "Demander la limitation du traitement ou l'export de vos données de partie." },
      ],
      s4Header: "4. Droits de Confidentialité en Californie (CCPA / CPRA)",
      s4Text:
        "Les résidents californiens peuvent connaître les catégories collectées et demander leur suppression. Nous ne vendons ni ne partageons vos données personnelles contre rémunération commerciale.",
      s5Header: "5. Protection des Enfants (COPPA)",
      s5Text:
        "Les jeux Mo Logic (dont Sudoku Sync, Block Sync et Memory Sync) ne collectent pas sciemment de données d'enfants de moins de 13 ans (ou 16 ans dans l'EEE/Royaume-Uni). Aucun nom réel, adresse ou téléphone n'est requis. En cas de doute, contactez sudokutogethermode@gmail.com pour une suppression rapide.",
      s6Header: "6. Durée de Conservation et Sécurité",
      s6Text:
        "Les salons multijoueurs expirent automatiquement et les enregistrements de matchs de plus de 30 jours sont purgés automatiquement. Tout trafic est chiffré par TLS/HTTPS et protégé par des règles strictes Firestore.",
      s7Header: "7. Nous Contacter",
      s7Intro: "Pour toute question relative à cette Politique de Confidentialité, contactez notre support :",
      s7TurnaroundLabel: "Délai de Réponse :",
      s7TurnaroundValue: "Sous 24 à 48 heures ouvrables.",
    },
    terms: {
      title: "Conditions d'Utilisation",
      intro:
        "En accédant, installant ou jouant à tout jeu de la plateforme multi-jeux Mo Logic — incluant Sudoku Sync, Block Sync, Memory Sync et les futurs titres Mo Logic (sur https://sudokusync.com ou l'application officielle Android) — vous acceptez ces Conditions d'Utilisation et les lois applicables.",
      s1Header: "1. Description du Service et Accès Gratuit",
      s1Text:
        'Mo Logic propose gratuitement des jeux de logique, de placement de blocs et de mémoire (dont Sudoku Sync, Block Sync, Memory Sync et les titres à venir), salons multijoueurs déterministes, classements en temps réel et outils d\'entraînement fournis "EN L\'ÉTAT" et "SELON DISPONIBILITÉ". Rejoindre de nouveaux jeux ou salons multijoueurs peut nécessiter la mise à jour vers la dernière version de l\'application (garde de compatibilité Update Required).',
      s2Header: "2. Fair-Play, Anti-Triche et Standards Communautaires",
      s2Intro: "Pour garantir une compétition loyale sur Sudoku Sync, Block Sync, Memory Sync et les futurs jeux Mo Logic, vous vous engagez à respecter nos règles de Fair-Play :",
      s2BoxTitle: "Politique Fair-Play et Anti-Triche :",
      s2Bullets: [
        { label: "Aucun Bot ni Solveur Automatique :", text: "Interdiction d'utiliser bots, scripts de résolution, auto-clickers ou navigateurs headless." },
        { label: "Aucune Altération Client ou Mémoire :", text: "Interdiction de modifier le code client, d'injecter des scripts ou de fausser la mémoire d'exécution." },
        { label: "Aucune Manipulation Réseau / API :", text: "Interdiction d'intercepter, falsifier ou saturer les paquets de synchronisation." },
        { label: "Pseudonymes Convenables :", text: "Pseudos offensants interdits ; filtrage automatique et validation alphanumérique appliqués." },
        { label: "Zéro Fraude Publicitaire :", text: "Les clics automatisés ou trompeurs sur les publicités sont strictement interdits." },
      ],
      s2Penalty: {
        label: "Sanctions :",
        text: "Toute fraude entraîne la disqualification immédiate des temps, le retrait des classements et la suspension du profil ou de l'appareil.",
      },
      s3Header: "3. Compte Cloud et Synchronisation",
      s3Intro: "Jouez aux jeux Mo Logic (Sudoku Sync, Block Sync, Memory Sync et titres associés) en mode Invité ou connectez votre compte Google :",
      s3Bullets: [
        { label: "Synchronisation Multi-Appareils :", text: "Synchronise statistiques, historique, meilleurs temps, préférences et grilles entre Web et Android." },
        { label: "Confidentialité :", text: "Vous êtes responsable de la sécurité de vos identifiants Google et de l'activité sous votre session." },
        { label: "Usage Personnel Non Commercial :", text: "Strictement réservé au divertissement personnel ; toute exploitation commerciale est interdite." },
        { label: "Disponibilité et Résiliation :", text: "Fourni au mieux de nos capacités, suspendable en cas d'abus." },
        { label: "Suppression en Libre-Service :", text: 'À tout moment dans Paramètres -> Support & Info -> "Supprimer le Compte et les Données" ou à sudokutogethermode@gmail.com.' },
      ],
      s4Header: "4. Propriété Intellectuelle",
      s4Text:
        "Tous les moteurs logiques, synthèse sonore procédurale, interfaces, jetons du Mo Logic Design System, graphismes, logos et codes de Sudoku Sync, Block Sync, Memory Sync et des futurs jeux Mo Logic appartiennent à Mo Logic.",
      s5Header: "5. Publicités Tierces (AdSense et AdMob)",
      s5Text:
        "Le service reste gratuit grâce à Google AdSense (Web) et au SDK Google AdMob (Android, incluant annonces interstitielles/récompensées soumises au consentement Google UMP). Nous ne sommes pas responsables des sites tiers annoncés.",
      s6Header: "6. Exclusion de Garanties et Limitation de Responsabilité",
      s6Text:
        "Les logiciels de Mo Logic (dont Sudoku Sync, Block Sync et Memory Sync) sont fournis 'tels quels' sans garantie expresse ou implicite. Mo Logic décline toute responsabilité en cas de perte de données ou de profit liée à l'utilisation de nos jeux.",
      s7Header: "7. Suppression de Compte et Fin d'Utilisation",
      s7Text:
        'Vous pouvez cesser d\'utiliser l\'app et tout effacer instantanément via "Supprimer le Compte et les Données" dans Paramètres. Nous nous réservons le droit de sanctionner toute violation.',
      s8Header: "8. Nous Contacter",
      s8Intro: "Pour toute question ou notification légale concernant ces Conditions :",
      s8TurnaroundLabel: "Délai de Réponse :",
      s8TurnaroundValue: "Sous 24 à 48 heures ouvrables.",
    },
    contactComposer: {
      sectionLabel: "Assistant de Message Support",
      helperText:
        "Sélectionnez un sujet, personnalisez le modèle et copiez le message ou l'adresse e-mail sans ouvrir de fenêtre mail vide.",
      subjectLabel: "Objet",
      messageLabel: "Modèle de Message",
      copyMessageBtn: "Copier le Message",
      messageCopiedBtn: "Message Copié",
      copyEmailBtn: "Copier l'E-mail",
      emailCopiedBtn: "E-mail Copié",
      openPrivacyBtn: "Ouvrir Confidentialité & Opt-Out UMP",
      openDeleteSettingsBtn: "Aller à Paramètres -> Supprimer Compte & Données",
      topics: {
        bug: {
          label: "Signaler un Bug",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "Version : v1.0.3\nJeu (Sudoku Sync / Block Sync / Memory Sync) : \nPlateforme (Web / Android) : \nÉcran ou fonctionnalité : \nÉtapes pour reproduire : \nRésultat attendu vs observé : ",
        },
        privacy: {
          label: "Confidentialité / UMP",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "Version : v1.0.3\nJeu (Sudoku Sync / Block Sync / Memory Sync) : \nPlateforme (Web / Android) : \nSujet (RGPD / CCPA / AdSense / AdMob AAID / UMP) : \nDétails : ",
        },
        deletion: {
          label: "Suppression Compte & Données",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "Version : v1.0.3\nPseudo joueur / E-mail : \nDemande : Merci de supprimer définitivement mon profil Firestore Mo Logic (Sudoku Sync, Block Sync & Memory Sync), mes classements/matchs et mes jetons de notification.",
        },
      },
    },
    about: {
      publisherBadge: "Publié par Mo Logic",
      publisherHeader: "Studio Indépendant & Exigence Éditoriale",
      publisherText:
        "Mo Logic conçoit et publie indépendamment Sudoku Sync, Block Sync et Memory Sync sur le Web (https://sudokusync.com, /blocks et /memory) et Google Play Android (com.mologic.sudokusync) au sein d'un seul écosystème unifié. Aux côtés du Sudoku 9x9 classique, Block Sync (Classic et Time Rush) et Memory Sync (Classic Pairs, Smart Pairs et Flash Match en 3 vagues) partagent une interface pastel sans bordures, thèmes Clair/Sombre et jeu hors ligne.",
      engineHeader: "Moteur Déterministe 9x9 & Calibrage des Indices",
      engineIntro:
        "Chaque grille 9x9 est générée par Mulberry32 PRNG et contrôlée par notre moteur de difficulté humaine et notre solveur MRV pour garantir une solution unique mathématiquement vérifiée :",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Facile",
          cluesBadge: "51 Indices",
          summary: "Balayage fluide par lignes, colonnes et blocs 3x3 pour s'échauffer.",
        },
        {
          level: "MEDIUM",
          label: "Moyen",
          cluesBadge: "39 Indices",
          summary: "Déductions logiques équilibrées à travers plusieurs unités.",
        },
        {
          level: "HARD",
          label: "Difficile",
          cluesBadge: "30 Indices",
          summary: "Paires, alignements et prise de notes avec Notes Auto.",
        },
        {
          level: "EXPERT",
          label: "Expert",
          cluesBadge: "25 Indices",
          summary: "Chaînes d'élimination avancées, X-Wing et très peu d'indices initiaux.",
        },
      ],
      multiplayerHeader: "Multijoueur Unifié Inter-Jeux en Direct et Asynchrone",
      multiplayerText:
        "Au sein de l'écosystème multijoueur unifié Mo Logic, utilisez un code de salon à 6 chiffres, un PIN optionnel et un lien ?room= pour affronter vos rivaux sur Sudoku Sync (même graine 9x9), Block Sync (Classic & Time Rush) et Memory Sync (Classic Pairs, Smart Pairs & Flash Match). Avec Google, synchronisez statistiques, Amis, Joueurs Récents et Mode Fantôme.",
      assistantsText:
        "Sept Assistants Intelligents vérifiés sont disponibles : Surbrillance des chiffres identiques, Chiffres restants, Zone associée, Changement auto des chiffres terminés, Suppression auto des notes, Notes Auto (Difficile/Expert) et Remplissage rapide.",
      exploreHeader: "Explorer Règles, Outils & Support",
      exploreRulesLabel: "Hub Règles & Stratégies",
      exploreSolverLabel: "Solveur de Sudoku",
      exploreDailyLabel: "Défi Quotidien",
      exploreContactLabel: "Contact & Confidentialité",
    },
  },

  it: {
    metaLine: "Data di entrata in vigore: 12 agosto 2026 | Versione: 1.0.3 | Piattaforma: Web e App Android",
    privacy: {
      title: "Informativa sulla Privacy",
      intro:
        "In Mo Logic (che gestisce Sudoku Sync, Block Sync, Memory Sync e tutti i relativi giochi di logica, stanze multigiocatore condivise, portali web su https://sudokusync.com e app ufficiali Android), la privacy dei nostri giocatori è fondamentale. Questo documento descrive i dati raccolti, archiviati e trattati nell'ecosistema Mo Logic nel rispetto di GDPR, CCPA/CPRA, COPPA, Google Play Data Safety, Google AdSense e Google AdMob.",
      s1Header: "1. Raccolta Dati e Architettura di Archiviazione",
      s1Intro:
        "Applichiamo una rigorosa minimizzazione dei dati, distinguendo chiaramente tra dati locali sul dispositivo e record nel cloud:",
      s1LocalStorage: {
        label: "Archiviazione Locale (Solo Browser e Dispositivo):",
        text: "Il localStorage viene usato esclusivamente sul dispositivo per salvare preferenze UI (Modalità scura, suoni, vibrazione), limiti errori, timer, schemi e note Sudoku attive, partite salvate di Block Sync e sessioni e serie giornaliere di Memory Sync. Non viene mai venduto o condiviso per scopi di marketing.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (Multigiocatore in Tempo Reale e Classifiche):",
        intro: "Nelle stanze multigiocatore, sfide o classifiche globali dei giochi Mo Logic vengono salvati solo parametri di gioco non sensibili:",
        bullets: [
          "ID sfida o stanza anonimo, numero di seed e livello di difficoltà o modalità.",
          "Nickname alfanumerico scelto dal giocatore e ID utente.",
          "Metriche partita: tempo di completamento (secondi), errori/mosse, precisione ed esito.",
          "Telemetria multigiocatore tra giochi Mo Logic (incluso il tipo di gioco come sudoku, blocks o memory, modalità come Classic, Time Rush, Smart Pairs o Flash Match, punteggio e classifica della stanza) visibile ai partecipanti alla stanza e ai Giocatori Recenti, con scadenza e pulizia automatica delle stanze.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) e Identificatori Dispositivo:",
        text: "Con il consenso alle notifiche vengono generati un token anonimo FCM e un ID dispositivo anonimo solo per inviare inviti e aggiornamenti di partita. I token push non vengono mai usati per tracciamento o pubblicità.",
        controlLabel: "Controllo e Revoca:",
        controlText: 'Puoi attivare o disattivare le notifiche in Impostazioni -> "Notifiche Push" oppure dalle impostazioni di sistema o del browser.',
      },
      s1Auth: {
        label: "Firebase Authentication e Sincronizzazione Cloud (Opzionale):",
        text: "Accedendo con Google tramite Firebase Authentication (Google OAuth), riceviamo solo le credenziali di base (Nome visualizzato, email e UID) per autenticare la sessione e sincronizzare statistiche e partite salvate tra dispositivi. Le sessioni Ospite anonime restano in un vault locale isolato. Non raccogliamo password, contatti, file personali o dati finanziari.",
      },
      s1ServerLogs: {
        label: "Log Server di Infrastruttura e Diagnostica:",
        text: "I log standard web (indirizzo IP, user-agent, timestamp, limiti di frequenza) vengono elaborati da Google Firebase Hosting e dal nostro server Express solo per sicurezza operativa e protezione DDoS.",
      },
      s2Header: "2. Pubblicità, Google AdSense, AdMob SDK, AAID e Consenso Google UMP",
      s2P1: "Per mantenere gratuiti i giochi Mo Logic (inclusi Sudoku Sync, Block Sync e Memory Sync) usiamo Google AdSense sul web e Google AdMob SDK su Android. In base alla regione e alle tue scelte di privacy, Google e i partner pubblicitari possono mostrare annunci personalizzati oppure annunci non personalizzati / limitati (quando rifiuti il consenso personalizzato o disattivi la personalizzazione). Sul web vengono utilizzati cookie (incluso DoubleClick / DART) e web beacon; su Android l'SDK AdMob può elaborare l'Android Advertising ID (AAID), interazioni con l'app e segnali diagnostici per erogazione annunci, limiti di frequenza e prevenzione frodi.",
      s2P2: "Prima di richiedere annunci nelle aree regolamentate (inclusi SEE, Regno Unito e Svizzera), l'app usa Google UMP (User Messaging Platform) Consent SDK per mostrare opzioni chiare di consenso. Se rifiuti gli annunci personalizzati, vengono mostrati solo annunci non personalizzati / limitati ove consentito. Puoi gestire o revocare il consenso in qualsiasi momento in Sudoku Sync da Impostazioni -> \"Privacy Annunci e Consenso\", oppure in Block Sync e Memory Sync da Impostazioni -> \"Account e Note Legali\" -> \"Privacy Annunci e Consenso\". Sul web, i visitatori di SEE, Regno Unito e Svizzera possono inoltre gestire o revocare il consenso pubblicitario in qualsiasi momento tramite la Consent Management Platform (CMP) web di Google e/o le impostazioni dei cookie del browser.",
      s2BoxTitle: "Trasparenza Pubblicitaria, Controlli AAID e Portali Opt-Out:",
      s2BoxIntro: "Puoi disattivare gli annunci personalizzati, reimpostare l'ID pubblicitario mobile o gestire i cookie in qualsiasi momento:",
      s2AndroidAaid: {
        label: "Opt-Out / Reset AAID Android:",
        text: "Apri Impostazioni Android -> Google -> Annunci (o Impostazioni -> Privacy -> Annunci) per reimpostare l'ID pubblicitario o disattivare la personalizzazione.",
      },
      s2GooglePartnerSitesLabel: "Modalità di utilizzo da parte di Google delle informazioni fornite da app o siti che usano i suoi servizi",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "Protezione della Qualità del Traffico:",
        text: "Bot automatici, click-farm, clic ripetuti o manipolazioni via proxy sono severamente vietati.",
      },
      s3Header: "3. Diritto alla Cancellazione / Eliminazione Account e Dati (Google Play e Standard Globali)",
      s3Intro:
        "Ai sensi di GDPR, CCPA/CPRA, DPDP e delle norme Google Play Data Safety, ogni giocatore ha il diritto di richiedere l'eliminazione permanente del proprio account e dei dati associati.",
      s3BoxTitle: "Metodi di Eliminazione Account e Dati:",
      s3InApp: {
        label: "Direttamente nell'App (Self-Service Istantaneo):",
        text: 'In Sudoku Sync apri Impostazioni -> SUPPORTO E INFO -> "Elimina account e tutti i dati". In Block Sync e Memory Sync apri Impostazioni -> "Account e Note Legali" -> "Elimina account Mo Logic (Tutti i giochi)". Elimina subito profilo Firestore, documenti di presenza, stanze attive, token FCM, cache localStorage/sessionStorage e revoca la sessione.',
      },
      s3Email: {
        label: "Richiesta Web ed Email (Canale Alternativo):",
        text: "Se non puoi accedere all'app, scrivi a sudokutogethermode@gmail.com indicando nickname o email. Evasione e conferma entro 24-48 ore lavorative.",
      },
      s3RightsIntro: "Ulteriori diritti per gli utenti nello SEE, nel Regno Unito e nel mondo:",
      s3RightsBullets: [
        { label: "Diritto di Accesso:", text: "Richiedere copia dei dati giocatore e classifiche memorizzati." },
        { label: "Diritto di Rettifica:", text: "Aggiornare in qualsiasi momento il proprio nickname nell'app." },
        { label: "Limitazione e Portabilità:", text: "Richiedere limitazione del trattamento o esportazione della telemetria." },
      ],
      s4Header: "4. Diritti sulla Privacy in California (CCPA / CPRA)",
      s4Text:
        "I residenti in California hanno diritto a conoscere e richiedere la cancellazione dei dati raccolti. NON vendiamo né condividiamo le tue informazioni personali con terzi a fini monetari o commerciali.",
      s5Header: "5. Tutela dei Minori (COPPA)",
      s5Text:
        "I giochi Mo Logic (inclusi Sudoku Sync, Block Sync e Memory Sync) non raccolgono intenzionalmente dati di minori di 13 anni (o 16 anni nello SEE/Regno Unito). Non servono nomi reali, indirizzi o numeri di telefono per giocare. Per segnalazioni scrivi subito a sudokutogethermode@gmail.com.",
      s6Header: "6. Conservazione dei Dati e Sicurezza",
      s6Text:
        "Le stanze multigiocatore scadono automaticamente e i record delle partite più vecchi di 30 giorni vengono eliminati in automatico. Tutto il traffico è cifrato via TLS/HTTPS con rigide regole di sicurezza Firestore.",
      s7Header: "7. Contattaci",
      s7Intro: "Per domande su questa Informativa sulla Privacy contatta il nostro desk dedicato:",
      s7TurnaroundLabel: "Tempi di Risposta:",
      s7TurnaroundValue: "Entro 24-48 ore lavorative.",
    },
    terms: {
      title: "Termini di Servizio",
      intro:
        "Accedendo, installando o giocando a qualsiasi titolo della piattaforma multigioco Mo Logic — inclusi Sudoku Sync, Block Sync, Memory Sync e i futuri giochi Mo Logic (su https://sudokusync.com o sull'app ufficiale Android) — accetti di essere vincolato dai presenti Termini di Servizio e dalle leggi vigenti.",
      s1Header: "1. Descrizione del Servizio e Accesso Gratuito",
      s1Text:
        'Mo Logic offre giochi digitali gratuiti di logica, posizionamento blocchi e memoria (inclusi Sudoku Sync, Block Sync, Memory Sync e prossimi titoli), stanze multigiocatore deterministiche, classifiche in tempo reale e strumenti di allenamento forniti "COSÌ COME SONO" e "SECONDO DISPONIBILITÀ". L\'accesso ai giochi più recenti o alle stanze multigiocatore può richiedere l\'aggiornamento all\'ultima versione dell\'app (controllo di compatibilità Update Required).',
      s2Header: "2. Fair Play, Anti-Cheat e Norme della Community",
      s2Intro: "Per garantire partite leali su Sudoku Sync, Block Sync, Memory Sync e sui futuri titoli Mo Logic, ti impegni a rispettare rigorosamente le regole di Fair Play:",
      s2BoxTitle: "Politica Fair Play e Anti-Cheat:",
      s2Bullets: [
        { label: "Vietati Bot e Risolutori Automatici:", text: "Vietato usare bot, script risolutori, autoclicker o browser headless." },
        { label: "Vietata Manomissione Client o Memoria:", text: "Vietato alterare codice, iniettare script o modificare valori in memoria." },
        { label: "Vietata Manipolazione Rete o API:", text: "Vietato intercettare, falsificare o inondare pacchetti di sincronizzazione." },
        { label: "Nickname Appropriati:", text: "Vietati nomi offensivi o volgari; attivi filtri automatici e controlli alfanumerici." },
        { label: "Zero Frodi Pubblicitarie:", text: "Severamente vietati clic automatici o ingannevoli sugli annunci." },
      ],
      s2Penalty: {
        label: "Sanzioni:",
        text: "Qualsiasi alterazione comporta squalifica immediata dei tempi, rimozione dalle classifiche e sospensione del profilo o dispositivo.",
      },
      s3Header: "3. Account Cloud e Sincronizzazione",
      s3Intro: "Puoi giocare ai titoli Mo Logic (Sudoku Sync, Block Sync, Memory Sync e giochi collegati) come ospite o collegare il tuo account Google:",
      s3Bullets: [
        { label: "Sincronizzazione Multi-Dispositivo:", text: "Sincronizza statistiche, cronologia, tempi migliori, preferenze e partite salvate tra Web e Android." },
        { label: "Riservatezza dell'Account:", text: "Sei responsabile della sicurezza delle credenziali Google e di ogni attività della sessione." },
        { label: "Uso Personale e Non Commerciale:", text: "Consentito solo per intrattenimento personale e allenamento logico." },
        { label: "Disponibilità e Sospensione:", text: "Fornita secondo best-effort e sospendibile in caso di abusi o violazioni." },
        { label: "Eliminazione Self-Service:", text: 'In qualsiasi momento in Impostazioni -> Supporto e Info -> "Elimina Account e Dati" o scrivendo a sudokutogethermode@gmail.com.' },
      ],
      s4Header: "4. Proprietà Intellettuale",
      s4Text:
        "Tutti i motori di gioco, sintesi sonora procedurale, design UI, token di Mo Logic Design System, grafica, loghi e codice di Sudoku Sync, Block Sync, Memory Sync e dei futuri giochi Mo Logic sono proprietà intellettuale di Mo Logic.",
      s5Header: "5. Pubblicità di Terze Parti (AdSense e AdMob)",
      s5Text:
        "Il servizio resta gratuito grazie a Google AdSense (Web) e Google AdMob SDK (Android, inclusi annunci interstitial o con premio soggetti al consenso Google UMP). Non rispondiamo di contenuti di inserzionisti esterni.",
      s6Header: "6. Esclusione di Garanzie e Limitazione di Responsabilità",
      s6Text:
        "Il software di Mo Logic (inclusi Sudoku Sync, Block Sync e Memory Sync) è fornito 'così com'è', senza garanzie esplicite o implicite. Mo Logic non risponde di eventuali danni o perdite di dati o profitti derivanti dall'uso dei giochi.",
      s7Header: "7. Eliminazione Account e Cessazione",
      s7Text:
        'Puoi interrompere l\'uso in qualsiasi momento ed eliminare ogni dato con "Elimina Account e Dati" nelle Impostazioni. Ci riserviamo il diritto di rimuovere accessi in caso di violazioni.',
      s8Header: "8. Contattaci",
      s8Intro: "Per domande o comunicazioni legali sui presenti Termini di Servizio:",
      s8TurnaroundLabel: "Tempi di Risposta:",
      s8TurnaroundValue: "Entro 24-48 ore lavorative.",
    },
    contactComposer: {
      sectionLabel: "Compositore Messaggio Supporto",
      helperText:
        "Seleziona un argomento, personalizza il modello e copia il messaggio completo o l'email senza aprire finestre vuote.",
      subjectLabel: "Oggetto",
      messageLabel: "Modello Messaggio",
      copyMessageBtn: "Copia Messaggio",
      messageCopiedBtn: "Messaggio Copiato",
      copyEmailBtn: "Copia Email",
      emailCopiedBtn: "Email Copiata",
      openPrivacyBtn: "Apri Privacy e Opt-Out UMP",
      openDeleteSettingsBtn: "Vai a Impostazioni -> Elimina Account e Dati",
      topics: {
        bug: {
          label: "Segnala Bug",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "Versione App: v1.0.3\nGioco (Sudoku Sync / Block Sync / Memory Sync): \nPiattaforma (Web / Android): \nSchermata / Funzione: \nPassaggi per riprodurre: \nComportamento atteso vs effettivo: ",
        },
        privacy: {
          label: "Privacy / Consenso UMP",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "Versione App: v1.0.3\nGioco (Sudoku Sync / Block Sync / Memory Sync): \nPiattaforma (Web / Android): \nTema (GDPR / CCPA / AdSense / AdMob AAID / UMP): \nDettagli richiesta: ",
        },
        deletion: {
          label: "Eliminazione Account e Dati",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "Versione App: v1.0.3\nNickname / Email: \nRichiesta: Chiedo l'eliminazione permanente del mio profilo Firestore Mo Logic (Sudoku Sync, Block Sync e Memory Sync), record di gioco e token notifiche.",
        },
      },
    },
    about: {
      publisherBadge: "Pubblicato da Mo Logic",
      publisherHeader: "Studio Indipendente & Standard Qualitativi",
      publisherText:
        "Mo Logic sviluppa e pubblica in modo indipendente Sudoku Sync, Block Sync e Memory Sync su Web (https://sudokusync.com, /blocks e /memory) e Google Play Android (com.mologic.sudokusync) all'interno di un unico ecosistema. Oltre al Sudoku classico 9x9, Block Sync (Classic e Time Rush) e Memory Sync (Classic Pairs, Smart Pairs e Flash Match a 3 ondate) offrono stile pastello senza bordi, tema Chiaro/Scuro e supporto offline.",
      engineHeader: "Motore Deterministico 9x9 e Calibrazione Indizi",
      engineIntro:
        "Ogni griglia 9x9 nasce dal generatore Mulberry32 PRNG ed è verificata dal nostro motore logico umano e risolutore bitmask MRV per garantire matematicamente un'unica soluzione valida:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Facile",
          cluesBadge: "51 Indizi",
          summary: "Scansione rapida di righe, colonne e riquadri 3x3 ideale per iniziare.",
        },
        {
          level: "MEDIUM",
          label: "Medio",
          cluesBadge: "39 Indizi",
          summary: "Deduzioni bilanciate a più passaggi tra settori intersecati.",
        },
        {
          level: "HARD",
          label: "Difficile",
          cluesBadge: "30 Indizi",
          summary: "Coppie, puntatori e gestione candidati con Note Automatiche.",
        },
        {
          level: "EXPERT",
          label: "Esperto",
          cluesBadge: "25 Indizi",
          summary: "Catene logiche profonde, schemi X-Wing e pochi indizi iniziali.",
        },
      ],
      multiplayerHeader: "Multigiocatore Unificato Live e Asincrono tra Giochi",
      multiplayerText:
        "Nell'ecosistema multigiocatore condiviso di Mo Logic puoi usare codici stanza a 6 cifre, PIN opzionale e link ?room= per giocare a Sudoku Sync (stesso seed 9x9), Block Sync (Classic e Time Rush) e Memory Sync (Classic Pairs, Smart Pairs e Flash Match). Con Google sincronizzi statistiche, Amici, Giocatori Recenti e Modalità Fantasma.",
      assistantsText:
        "Sette Assistenti Intelligenti verificati personalizzano la partita: Evidenzia Numeri Identici, Mostra Numeri Rimanenti, Evidenzia Area Correlata, Cambio Automatico Numeri Completati, Rimozione Automatica Note, Note Automatiche (Difficile/Esperto) e Inserimento Rapido.",
      exploreHeader: "Esplora Regole, Strumenti & Supporto",
      exploreRulesLabel: "Hub Regole & Strategie",
      exploreSolverLabel: "Risolutore Sudoku",
      exploreDailyLabel: "Sfida Giornaliera",
      exploreContactLabel: "Contatti & Supporto",
    },
  },

  "pt-BR": {
    metaLine: "Data de Vigência: 12 de agosto de 2026 | Versão: 1.0.3 | Plataforma: Web e App Android",
    privacy: {
      title: "Política de Privacidade",
      intro:
        "Na Mo Logic (que opera o Sudoku Sync, Block Sync, Memory Sync e todos os jogos de lógica conectados, salas multiplayer entre jogos, portais web em https://sudokusync.com e aplicativos oficiais para Android), levamos a privacidade dos jogadores muito a sério. Esta Política de Privacidade detalha os dados coletados, armazenados e processados no ecossistema Mo Logic em conformidade com GDPR, CCPA/CPRA, COPPA, Google Play Data Safety, Google AdSense e Google AdMob.",
      s1Header: "1. Coleta de Informações e Arquitetura de Armazenamento",
      s1Intro:
        "Operamos com minimização rigorosa de dados, diferenciando claramente armazenamento local no dispositivo e registros em nuvem:",
      s1LocalStorage: {
        label: "Armazenamento Local no Dispositivo (Apenas Navegador e Dispositivo):",
        text: "O localStorage é usado estritamente no seu dispositivo para salvar preferências de interface (Modo Escuro, som, vibração), limite de erros, temporizador, tabuleiros e notas ativas de Sudoku, partidas do Block Sync e sessões e sequências diárias de Memory Sync. Esses dados nunca são vendidos ou repassados a terceiros.",
      },
      s1Firestore: {
        label: "Google Cloud Firestore (Multiplayer em Tempo Real e Rankings):",
        intro: "Ao jogar salas multiplayer, desafios ou partidas globais nos jogos da Mo Logic, apenas parâmetros não sensíveis são salvos:",
        bullets: [
          "ID anônimo do desafio ou sala, seed e nível de dificuldade ou modo.",
          "Apelido de exibição alfanumérico escolhido pelo jogador e ID de usuário.",
          "Métricas da partida: tempo de conclusão (segundos), erros/movimentos, precisão e resultado de vitória/derrota.",
          "Telemetria de salas multiplayer entre jogos da Mo Logic (incluindo tipo de jogo como sudoku, blocks ou memory, modos como Classic, Time Rush, Smart Pairs ou Flash Match, pontuação e classificação da sala) visível para participantes da sala e Jogadores Recentes, com expiração e limpeza automática das salas.",
        ],
      },
      s1Fcm: {
        label: "Firebase Cloud Messaging (FCM) e Identificadores:",
        text: "Quando você permite notificações, um token anônimo FCM e um ID anônimo são gerados apenas para enviar convites, alertas de duelo e conclusões de partida. Tokens push nunca são usados para rastreamento ou publicidade.",
        controlLabel: "Controle e Revogação:",
        controlText: 'Ative ou desative notificações a qualquer momento em Configurações -> "Notificações Push" ou nas configurações do navegador/sistema.',
      },
      s1Auth: {
        label: "Firebase Authentication e Sincronização em Nuvem (Opcional):",
        text: "Ao entrar com Google via Firebase Authentication (Google OAuth), recebemos apenas credenciais básicas (Nome, e-mail e UID) exclusivamente para autenticar sua sessão e sincronizar estatísticas e partidas salvas entre dispositivos. Sessões de Convidado rodam em cofre local fisicamente isolado, sem escrever em perfis privados. Não coletamos senhas, contatos ou dados financeiros.",
      },
      s1ServerLogs: {
        label: "Logs de Infraestrutura e Diagnóstico:",
        text: "Logs padrão de servidor (IP, user-agent, data/hora e controle de taxa) são processados pelo Google Firebase Hosting e nosso servidor Express apenas para segurança operacional e proteção contra DDoS.",
      },
      s2Header: "2. Publicidade, Google AdSense, AdMob SDK, AAID e Consentimento Google UMP",
      s2P1: "Para manter os jogos da Mo Logic (incluindo Sudoku Sync, Block Sync e Memory Sync) gratuitos, usamos Google AdSense na Web e o Google AdMob SDK no Android. Conforme sua região e preferências de privacidade, o Google e parceiros podem exibir anúncios personalizados ou anúncios não personalizados / limitados (quando você recusa o consentimento personalizado ou desativa a personalização). Na Web, cookies (incluindo DoubleClick / DART) e web beacons ajudam na exibição de anúncios; no Android, o SDK AdMob pode processar o Android Advertising ID (AAID), interações e sinais técnicos para entrega de anúncios, limite de frequência e prevenção de fraudes.",
      s2P2: "Antes de solicitar anúncios em regiões reguladas (incluindo EEE, Reino Unido e Suíça), o app utiliza o Google UMP (User Messaging Platform) Consent SDK para apresentar opções claras de privacidade. Caso você recuse anúncios personalizados, apenas anúncios não personalizados / limitados serão exibidos quando permitido. Você pode revisar ou revogar seu consentimento a qualquer momento no Sudoku Sync em Configurações -> \"Privacidade de Anúncios e Consentimento\", ou no Block Sync e Memory Sync em Configurações -> \"Conta e Legal\" -> \"Privacidade de Anúncios e Consentimento\". Na web, visitantes do EEE, do Reino Unido e da Suíça também podem gerenciar ou revogar o consentimento de anúncios a qualquer momento pela Consent Management Platform (CMP) web do Google e/ou pelas configurações de cookies do navegador.",
      s2BoxTitle: "Transparência Publicitária, Controles AAID e Portais de Opt-Out:",
      s2BoxIntro: "Você pode desativar anúncios personalizados, redefinir seu ID de publicidade ou gerenciar cookies a qualquer momento:",
      s2AndroidAaid: {
        label: "Opt-Out / Redefinição de AAID no Android:",
        text: "Abra Configurações do Android -> Google -> Anúncios (ou Configurações -> Privacidade -> Anúncios) para redefinir seu ID de publicidade ou desativar a personalização.",
      },
      s2GooglePartnerSitesLabel: "Como o Google usa informações de sites ou apps que utilizam nossos serviços",
      s2Portals: OPT_OUT_PORTALS,
      s2Quality: {
        label: "Proteção contra Tráfego Inválido:",
        text: "Bots automatizados, fazendas de cliques, cliques repetidos ou manipulações via proxy são estritamente proibidos.",
      },
      s3Header: "3. Direito ao Esquecimento / Exclusão de Conta e Dados (Google Play e Padrões Globais)",
      s3Intro:
        "Sob GDPR, CCPA/CPRA, DPDP e as diretrizes Google Play Data Safety, todo jogador tem o direito absoluto de excluir permanentemente sua conta e registros associados.",
      s3BoxTitle: "Métodos de Exclusão de Conta e Dados:",
      s3InApp: {
        label: "Diretamente no App (Autoatendimento Instantâneo):",
        text: 'No Sudoku Sync, abra Configurações -> SUPORTE E SOBRE -> "Excluir Conta e Dados". No Block Sync e Memory Sync, abra Configurações -> "Conta e Legal" -> "Excluir conta Mo Logic (Todos os jogos)". Isso apaga imediatamente seu perfil Firestore, documentos de presença, salas ativas, tokens FCM, cache localStorage/sessionStorage e revoga sua sessão.',
      },
      s3Email: {
        label: "Solicitação Web e E-mail (Canal Alternativo):",
        text: "Se não tiver acesso ao app, envie uma solicitação para sudokutogethermode@gmail.com informando seu apelido ou e-mail. Processamento confirmado em 24 a 48 horas úteis.",
      },
      s3RightsIntro: "Direitos legais adicionais no EEE, Reino Unido e no mundo:",
      s3RightsBullets: [
        { label: "Direito de Acesso:", text: "Solicitar cópia dos seus registros de jogador e rankings." },
        { label: "Direito de Retificação:", text: "Alterar seu apelido de exibição no app a qualquer momento." },
        { label: "Limitação e Portabilidade:", text: "Solicitar restrição de processamento ou exportação de sua telemetria." },
      ],
      s4Header: "4. Direitos de Privacidade da Califórnia (CCPA / CPRA)",
      s4Text:
        "Residentes da Califórnia têm direito de conhecer e solicitar exclusão dos dados coletados. NÃO vendemos nem compartilhamos seus dados pessoais com terceiros por compensação financeira ou comercial.",
      s5Header: "5. Proteção à Privacidade Infantil (COPPA)",
      s5Text:
        "Os jogos da Mo Logic (incluindo Sudoku Sync, Block Sync e Memory Sync) não coletam intencionalmente informações de menores de 13 anos (ou 16 no EEE/Reino Unido). Não exigimos nome real, endereço ou telefone para jogar. Caso acredite que uma criança enviou dados, contate sudokutogethermode@gmail.com para remoção imediata.",
      s6Header: "6. Retenção de Dados e Controles de Segurança",
      s6Text:
        "Salas multiplayer expiram automaticamente e registros de partidas com mais de 30 dias são excluídos automaticamente. Todo tráfego é criptografado com TLS/HTTPS e regras estritas do Firestore garantem propriedade dos documentos.",
      s7Header: "7. Fale Conosco",
      s7Intro: "Para dúvidas sobre esta Política de Privacidade, contate nossa equipe de proteção de dados:",
      s7TurnaroundLabel: "Prazo de Resposta:",
      s7TurnaroundValue: "Em até 24 a 48 horas úteis.",
    },
    terms: {
      title: "Termos de Uso",
      intro:
        "Ao acessar, instalar ou jogar qualquer título da plataforma multijogos da Mo Logic — incluindo Sudoku Sync, Block Sync, Memory Sync e futuros jogos da Mo Logic (em https://sudokusync.com ou app oficial Android) — você concorda em cumprir estes Termos de Uso e todas as leis aplicáveis.",
      s1Header: "1. Descrição do Serviço e Acesso Gratuito",
      s1Text:
        'A Mo Logic oferece jogos digitais gratuitos de lógica, encaixe de blocos e memória (incluindo Sudoku Sync, Block Sync, Memory Sync e próximos lançamentos), salas multiplayer com semente determinística, rankings em tempo real e ferramentas de treino "NO ESTADO EM QUE SE ENCONTRA" e "CONFORME DISPONÍVEL". Entrar em jogos mais recentes ou salas multiplayer pode exigir a atualização para a versão mais recente do app (proteção de compatibilidade Update Required).',
      s2Header: "2. Jogo Limpo, Anti-Trapaça e Padrões da Comunidade",
      s2Intro: "Para manter um ambiente justo baseado em mérito no Sudoku Sync, Block Sync, Memory Sync e futuros jogos da Mo Logic, você concorda estritamente com nossos padrões de Fair Play:",
      s2BoxTitle: "Política de Fair Play e Anti-Cheat:",
      s2Bullets: [
        { label: "Sem Bots ou Solvers Automáticos:", text: "Proibido usar bots, scripts resolvedores, autoclickers ou navegadores headless." },
        { label: "Sem Adulteração de Cliente ou Memória:", text: "Proibido modificar código, injetar scripts de depuração ou manipular valores em memória." },
        { label: "Sem Manipulação de Rede ou API:", text: "Proibido interceptar, falsificar ou sobrecarregar pacotes de sincronização." },
        { label: "Apelidos Apropriados:", text: "Nomes ofensivos ou abusivos são proibidos; filtros automáticos e validação alfanumérica são aplicados." },
        { label: "Zero Fraude em Anúncios:", text: "Cliques automatizados ou enganosos em anúncios são estritamente proibidos." },
      ],
      s2Penalty: {
        label: "Penalidades:",
        text: "Qualquer fraude resulta em desclassificação imediata dos tempos, remoção dos rankings e suspensão de perfil ou dispositivo.",
      },
      s3Header: "3. Conta em Nuvem e Sincronização",
      s3Intro: "Jogue títulos da Mo Logic (Sudoku Sync, Block Sync, Memory Sync e jogos conectados) como convidado ou conecte sua conta Google:",
      s3Bullets: [
        { label: "Sincronização Entre Dispositivos:", text: "Sincroniza estatísticas, histórico, melhores tempos, preferências e jogos salvos entre Web e Android." },
        { label: "Confidencialidade:", text: "Você é responsável pela segurança de sua conta Google e por todas as ações em sua sessão." },
        { label: "Uso Pessoal e Não Comercial:", text: "Apenas para entretenimento pessoal e desenvolvimento lógico." },
        { label: "Disponibilidade e Encerramento:", text: "Oferecido em regime de melhor esforço e sujeito à suspensão em caso de abuso." },
        { label: "Exclusão Autônoma:", text: 'A qualquer momento em Configurações -> Suporte e Info -> "Excluir Conta e Dados" ou solicitando em sudokutogethermode@gmail.com.' },
      ],
      s4Header: "4. Propriedade Intelectual",
      s4Text:
        "Todos os motores de lógica, síntese sonora procedural, interfaces, tokens do Mo Logic Design System, gráficos, logotipos e códigos de Sudoku Sync, Block Sync, Memory Sync e futuros jogos da Mo Logic são propriedade intelectual da Mo Logic.",
      s5Header: "5. Anúncios de Terceiros (AdSense e AdMob)",
      s5Text:
        "O serviço é mantido gratuito via Google AdSense (Web) e Google AdMob SDK (Android, incluindo anúncios intersticiais ou premiados sujeitos ao consentimento Google UMP). Não nos responsabilizamos por sites anunciados.",
      s6Header: "6. Isenção de Garantias e Limitação de Responsabilidade",
      s6Text:
        "O software da Mo Logic (incluindo Sudoku Sync, Block Sync e Memory Sync) é fornecido 'como está', sem garantias expressas ou implícitas. Em nenhuma hipótese a Mo Logic será responsável por perda de dados ou lucros decorrentes do uso dos jogos.",
      s7Header: "7. Exclusão de Conta e Rescisão",
      s7Text:
        'Você pode parar de usar o app a qualquer momento e apagar todos os seus dados com "Excluir Conta e Dados" em Configurações. Reservamo-nos o direito de remover acessos em caso de violações.',
      s8Header: "8. Fale Conosco",
      s8Intro: "Para dúvidas ou avisos legais sobre estes Termos de Uso, entre em contato:",
      s8TurnaroundLabel: "Prazo de Resposta:",
      s8TurnaroundValue: "Em até 24 a 48 horas úteis.",
    },
    contactComposer: {
      sectionLabel: "Compositor de Mensagem de Suporte",
      helperText:
        "Escolha um tema, personalize a mensagem e copie o texto completo ou o e-mail sem abrir janelas em branco.",
      subjectLabel: "Assunto",
      messageLabel: "Modelo da Mensagem",
      copyMessageBtn: "Copiar Mensagem",
      messageCopiedBtn: "Mensagem Copiada",
      copyEmailBtn: "Copiar E-mail",
      emailCopiedBtn: "E-mail Copiado",
      openPrivacyBtn: "Abrir Privacidade e Opt-Out UMP",
      openDeleteSettingsBtn: "Ir para Configurações -> Excluir Conta e Dados",
      topics: {
        bug: {
          label: "Relatar Bug",
          subject: "Mo Logic Bug Report (Sudoku Sync / Block Sync / Memory Sync v1.0.3)",
          body: "Versão do App: v1.0.3\nJogo (Sudoku Sync / Block Sync / Memory Sync): \nPlataforma (Web / Android): \nTela ou Recurso: \nPassos para reproduzir: \nEsperado vs Obtido: ",
        },
        privacy: {
          label: "Privacidade / Consentimento UMP",
          subject: "Mo Logic Privacy & UMP Consent Inquiry (v1.0.3)",
          body: "Versão do App: v1.0.3\nJogo (Sudoku Sync / Block Sync / Memory Sync): \nPlataforma (Web / Android): \nTema (GDPR / CCPA / AdSense / AdMob AAID / UMP): \nDetalhes: ",
        },
        deletion: {
          label: "Excluir Conta e Dados",
          subject: "Mo Logic Account & Data Deletion Request (v1.0.3)",
          body: "Versão do App: v1.0.3\nApelido / E-mail: \nSolicitação: Por favor, excluam permanentemente meu perfil Firestore da Mo Logic (Sudoku Sync, Block Sync e Memory Sync), registros de partidas/ranking e tokens de notificação.",
        },
      },
    },
    about: {
      publisherBadge: "Publicado por Mo Logic",
      publisherHeader: "Estúdio Independente de Quebra-Cabeças",
      publisherText:
        "A Mo Logic desenvolve e publica de forma independente Sudoku Sync, Block Sync e Memory Sync na Web (https://sudokusync.com, /blocks e /memory) e no Google Play Android (com.mologic.sudokusync) sob um mesmo ecossistema unificado. Além do Sudoku clássico 9x9, o Block Sync (Classic e Time Rush) e o Memory Sync (Classic Pairs, Smart Pairs e Flash Match em 3 ondas) trazem visual pastel sem bordas, temas Claro/Escuro e suporte offline.",
      engineHeader: "Motor Determinístico 9x9 e Pistas Verificadas",
      engineIntro:
        "Todo tabuleiro 9x9 é criado com Mulberry32 PRNG e validado por nosso motor de lógica humana e solver MRV para garantir matematicamente uma solução única antes da partida:",
      difficultySpecs: [
        {
          level: "EASY",
          label: "Fácil",
          cluesBadge: "51 Pistas",
          summary: "Varredura direta em linhas, colunas e blocos 3x3 para aquecimento.",
        },
        {
          level: "MEDIUM",
          label: "Médio",
          cluesBadge: "39 Pistas",
          summary: "Deduções lógicas equilibradas em etapas por interseções.",
        },
        {
          level: "HARD",
          label: "Difícil",
          cluesBadge: "30 Pistas",
          summary: "Pares, ponteiros e anotações com Notas Automáticas integradas.",
        },
        {
          level: "EXPERT",
          label: "Especialista",
          cluesBadge: "25 Pistas",
          summary: "Cadeias profundas de eliminação, X-Wing e poucas pistas iniciais.",
        },
      ],
      multiplayerHeader: "Multijogador Unificado Ao Vivo e Assíncrono Entre Jogos",
      multiplayerText:
        "No ecossistema multiplayer compartilhado da Mo Logic você usa códigos de sala de 6 dígitos, PIN opcional e links ?room= para competir no Sudoku Sync (mesma semente 9x9), Block Sync (Classic e Time Rush) e Memory Sync (Classic Pairs, Smart Pairs e Flash Match). Com Login Google, sincronize estatísticas, Amigos, Jogadores Recentes e Modo Fantasma.",
      assistantsText:
        "Sete Assistentes Inteligentes verificados auxiliam a resolução: Destacar Números Idênticos, Mostrar Números Restantes, Destacar Área Relacionada, Troca Automática de Números Concluídos, Remover Notas Automaticamente, Notas Automáticas (Difícil/Especialista) e Preenchimento Rápido.",
      exploreHeader: "Explorar Regras, Ferramentas e Suporte",
      exploreRulesLabel: "Guia de Regras e Estratégias",
      exploreSolverLabel: "Solucionador de Sudoku",
      exploreDailyLabel: "Desafio Diário",
      exploreContactLabel: "Contato e Suporte",
    },
  },
};

