export type AppLanguage = "en" | "hi";

export interface TranslationDictionary {
  nav: {
    home: string;
    explorer: string;
    compare: string;
    candidates: string;
    about: string;
    github: string;
    signInWithGoogle: string;
    dashboard: string;
    profile: string;
    researchWorkspace: string;
    bookmarks: string;
    collections: string;
    settings: string;
    logout: string;
    switchToHindi: string;
    switchToEnglish: string;
  };
  footer: {
    tagline: string;
    nonPartisanBadge: string;
    platformHeading: string;
    governanceHeading: string;
    aboutProject: string;
    methodology: string;
    githubSource: string;
    copyrightSuffix: string;
    groundedNote: string;
  };
  workspaceNav: {
    dashboard: string;
    workspaces: string;
    bookmarks: string;
    collections: string;
    activity: string;
    searchHistory: string;
    downloads: string;
    profile: string;
    settings: string;
  };
  home: {
    heroBadge: string;
    heroTitle1: string;
    heroTitle2: string;
    heroSubtitle: string;
    compareCandidates: string;
    exploreDisclosures: string;
    form26Filings: string;
    nonPartisanVerified: string;
    sourceLinkedMetrics: string;
    browseCandidates: string;
    sideBySideCompare: string;
    searchEyebrow: string;
    searchTitle: string;
    searchSubtitle: string;
    featuresEyebrow: string;
    featuresTitle: string;
    featuresSubtitle: string;
    verifiedCandidates: string;
    verifiedCandidatesSub: string;
    electionsAnalyzed: string;
    electionsAnalyzedSub: string;
    constituencies: string;
    politicalParties: string;
    politicalPartiesSub: string;
    ctaBadge: string;
    ctaTitle: string;
    ctaSubtitle: string;
    startComparing: string;
  };
  login: {
    badge: string;
    title1: string;
    titleAccent: string;
    title2: string;
    subtitle: string;
    cardTitle: string;
    cardSubtitle: string;
    verifying: string;
    privacyNote: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    newWorkspace: string;
    exploreData: string;
    candidatesViewed: string;
    bookmarks: string;
    comparisons: string;
    researchProjects: string;
    collections: string;
    savedReports: string;
    favoriteParty: string;
    favoriteState: string;
    mostViewedCandidate: string;
    explorePartiesHint: string;
    exploreStatesHint: string;
    noViewsYet: string;
    viewAll: string;
    emptyWorkspaces: string;
    createFirstWorkspace: string;
  };
  settings: {
    title: string;
    subtitle: string;
    theme: string;
    brightMode: string;
    darkMode: string;
    systemDefault: string;
    language: string;
    defaultState: string;
    allIndia: string;
    defaultElectionYear: string;
    defaultDashboardView: string;
    overview: string;
    researchWorkspaces: string;
    bookmarks: string;
    activityTimeline: string;
    emailNotifications: string;
    emailNotificationsDesc: string;
    electionAlerts: string;
    electionAlertsDesc: string;
    trackSearchHistory: string;
    trackSearchHistoryDesc: string;
    profilePublic: string;
    profilePublicDesc: string;
    savePreferences: string;
    settingsSaved: string;
    deleteAccount: string;
    deleteAccountDesc: string;
    cancel: string;
    confirmDelete: string;
    deleting: string;
  };
  ai: {
    title: string;
    subtitle: string;
    clearHistory: string;
    closeAssistant: string;
    suggestedPrompts: string;
    retry: string;
    placeholder: string;
    enterHint: string;
    neutralBadge: string;
    askAi: string;
    closeAi: string;
    welcomeMessage: string;
    prompts: {
      id: string;
      label: string;
      prompt: string;
    }[];
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDictionary> = {
  en: {
    nav: {
      home: "Home",
      explorer: "Explorer",
      compare: "Compare",
      candidates: "Candidates",
      about: "About",
      github: "GitHub",
      signInWithGoogle: "Sign in with Google",
      dashboard: "Dashboard",
      profile: "Profile",
      researchWorkspace: "Research Workspace",
      bookmarks: "Bookmarks",
      collections: "Collections",
      settings: "Settings",
      logout: "Logout",
      switchToHindi: "Switch language to Hindi",
      switchToEnglish: "Switch language to English",
    },
    footer: {
      tagline:
        "AI-powered candidate comparison using public election affidavit data. Grounded in Form-26 filings and official parliamentary records.",
      nonPartisanBadge: "Non-Partisan Civic Intelligence Platform",
      platformHeading: "Platform",
      governanceHeading: "Governance",
      aboutProject: "About Project",
      methodology: "Methodology & Ethics",
      githubSource: "GitHub Source",
      copyrightSuffix:
        "VoteWise AI. Verified election intelligence powered by public disclosures.",
      groundedNote:
        "Public Disclosure Intelligence · Election Commission Data Grounded",
    },
    workspaceNav: {
      dashboard: "Dashboard",
      workspaces: "Workspaces",
      bookmarks: "Bookmarks",
      collections: "Collections",
      activity: "Activity",
      searchHistory: "Search History",
      downloads: "Downloads",
      profile: "Profile",
      settings: "Settings",
    },
    home: {
      heroBadge: "Activate VoteWise Intelligence",
      heroTitle1: "Understand Candidates",
      heroTitle2: "Beyond Manifestos.",
      heroSubtitle:
        "Empower your vote with VoteWise's intuitive, full-spectrum candidate intelligence system—synthesizing sworn election affidavits, asset declarations, and judicial records with unprecedented clarity.",
      compareCandidates: "Compare Candidates",
      exploreDisclosures: "Explore Disclosures",
      form26Filings: "Form-26 Public Filings",
      nonPartisanVerified: "Non-Partisan Verified",
      sourceLinkedMetrics: "Source-Linked Metrics",
      browseCandidates: "Browse Candidates",
      sideBySideCompare: "Side-by-Side Compare",
      searchEyebrow: "Instant Civic Lookup",
      searchTitle: "Ask anything across public filings",
      searchSubtitle:
        "Explore candidate backgrounds, financial disclosures, and judicial declarations in seconds with AI search.",
      featuresEyebrow: "Platform Capabilities",
      featuresTitle: "Structured clarity from raw disclosures",
      featuresSubtitle:
        "Every metric is distilled directly from official election affidavits into verifiable visual intelligence.",
      verifiedCandidates: "Verified Candidates",
      verifiedCandidatesSub: "Across Lok Sabha & Vidhan Sabha",
      electionsAnalyzed: "Elections Analyzed",
      electionsAnalyzedSub: "Assembly & General election datasets",
      constituencies: "Constituencies",
      politicalParties: "Political Parties",
      politicalPartiesSub: "Registered parties in TCPD database",
      ctaBadge: "100% Non-Partisan · Grounded in Public Affidavits",
      ctaTitle: "Ready to evaluate candidates side by side?",
      ctaSubtitle:
        "Launch an instant AI comparison or search verified candidate affidavit profiles across constituencies before you cast your ballot.",
      startComparing: "Start Comparing",
    },
    login: {
      badge: "Civic Research Workspace",
      title1: "Your Private",
      titleAccent: "Election Intelligence",
      title2: "Workspace.",
      subtitle:
        "Sign in with Google to unlock persistent research workspaces, Markdown candidate notes, reusable collections, saved comparisons, and full export history.",
      cardTitle: "Sign in to VoteWise AI",
      cardSubtitle:
        "Continue with your Google account to sync your research across devices.",
      verifying: "Verifying Google session & initializing workspace...",
      privacyNote:
        "We only request your Google name, email, and profile picture for authentication. Your private research notes and workspaces are never shared.",
    },
    dashboard: {
      title: "Research Dashboard",
      subtitle:
        "Your election intelligence overview, active projects, and recent research signals.",
      newWorkspace: "New Workspace",
      exploreData: "Explore Data",
      candidatesViewed: "Candidates Viewed",
      bookmarks: "Bookmarks",
      comparisons: "Comparisons",
      researchProjects: "Research Projects",
      collections: "Collections",
      savedReports: "Saved Reports",
      favoriteParty: "Favorite Party",
      favoriteState: "Favorite State",
      mostViewedCandidate: "Most Viewed Candidate",
      explorePartiesHint: "Explore parties to detect",
      exploreStatesHint: "Explore states to detect",
      noViewsYet: "No views recorded yet",
      viewAll: "View all",
      emptyWorkspaces:
        "Create your first research workspace (e.g. Lok Sabha 2029, High Asset Candidates).",
      createFirstWorkspace: "Create Workspace",
    },
    settings: {
      title: "Settings",
      subtitle:
        "Personalize theme, language, notification preferences, research defaults, and privacy.",
      theme: "Theme",
      brightMode: "Bright Mode",
      darkMode: "Dark Mode",
      systemDefault: "System Default",
      language: "Language",
      defaultState: "Default State",
      allIndia: "All India",
      defaultElectionYear: "Default Election Year",
      defaultDashboardView: "Default Dashboard View",
      overview: "Overview",
      researchWorkspaces: "Research Workspaces",
      bookmarks: "Bookmarks",
      activityTimeline: "Activity Timeline",
      emailNotifications: "Email Notifications",
      emailNotificationsDesc:
        "Receive updates about saved workspaces and exported dossiers.",
      electionAlerts: "Election Alerts",
      electionAlertsDesc:
        "Get notified when new election datasets or affidavit updates arrive.",
      trackSearchHistory: "Track Search History",
      trackSearchHistoryDesc:
        "Automatically record searches to quickly revisit previous queries.",
      profilePublic: "Public Researcher Profile",
      profilePublicDesc:
        "Allow future shared workspaces to display your display name.",
      savePreferences: "Save Preferences",
      settingsSaved: "Settings saved",
      deleteAccount: "Delete Account",
      deleteAccountDesc:
        "Permanently deletes your account and cascades removal across all workspaces, bookmarks, notes, comparisons, and activity logs.",
      cancel: "Cancel",
      confirmDelete: "Confirm Delete",
      deleting: "Deleting...",
    },
    ai: {
      title: "VoteWise AI Assistant",
      subtitle: "Non-partisan election intelligence",
      clearHistory: "Clear chat history",
      closeAssistant: "Close assistant",
      suggestedPrompts: "Suggested Prompts",
      retry: "Retry",
      placeholder: "Ask about elections, parties, constituencies...",
      enterHint: "Enter to send · Shift+Enter for newline",
      neutralBadge: "Neutral Civic AI",
      askAi: "Ask AI",
      closeAi: "Close AI",
      welcomeMessage:
        "Hi! I'm VoteWise AI Assistant.\nAsk me anything about elections, candidates, parties, constituencies, or election data.",
      prompts: [
        {
          id: "compare-candidates",
          label: "Compare two candidates",
          prompt:
            "Compare two candidates — what key metrics and affidavit disclosures should voters look at?",
        },
        {
          id: "explain-constituency",
          label: "Explain a constituency",
          prompt:
            "Explain a constituency and how Lok Sabha (PC) and Vidhan Sabha (AC) constituencies differ.",
        },
        {
          id: "political-party",
          label: "Tell me about a political party",
          prompt:
            "Tell me about a political party — how are national and state parties recognized by the Election Commission of India?",
        },
        {
          id: "candidates-state",
          label: "Show candidates from a state",
          prompt: "Show candidates from Madhya Pradesh",
        },
        {
          id: "election-statistics",
          label: "Explain election statistics",
          prompt:
            "Explain election statistics such as vote share percentage, winning margin, and Form-26 asset declarations.",
        },
      ],
    },
  },
  hi: {
    nav: {
      home: "होम",
      explorer: "मानचित्र",
      compare: "तुलना",
      candidates: "उम्मीदवार",
      about: "परिचय",
      github: "GitHub",
      signInWithGoogle: "Google से साइन इन करें",
      dashboard: "डैशबोर्ड",
      profile: "प्रोफ़ाइल",
      researchWorkspace: "रिसर्च वर्कस्पेस",
      bookmarks: "बुकमार्क",
      collections: "संग्रह",
      settings: "सेटिंग्स",
      logout: "लॉगआउट",
      switchToHindi: "भाषा हिन्दी में बदलें",
      switchToEnglish: "भाषा अंग्रेज़ी में बदलें",
    },
    footer: {
      tagline:
        "सार्वजनिक चुनावी हलफनामों (फॉर्म-26) और आधिकारिक संसदीय रिकॉर्ड पर आधारित निष्पक्ष AI उम्मीदवार तुलना मंच।",
      nonPartisanBadge: "निष्पक्ष नागरिक इंटेलिजेंस प्लेटफ़ॉर्म",
      platformHeading: "प्लेटफ़ॉर्म",
      governanceHeading: "पारदर्शिता",
      aboutProject: "परियोजना के बारे में",
      methodology: "कार्यप्रणाली और नैतिकता",
      githubSource: "GitHub कोड",
      copyrightSuffix:
        "VoteWise AI. सार्वजनिक विवरणों पर आधारित प्रमाणित चुनाव विश्लेषण।",
      groundedNote:
        "सार्वजनिक विवरण विश्लेषण · निर्वाचन आयोग डेटा आधारित",
    },
    workspaceNav: {
      dashboard: "डैशबोर्ड",
      workspaces: "वर्कस्पेस",
      bookmarks: "बुकमार्क",
      collections: "संग्रह",
      activity: "गतिविधि",
      searchHistory: "खोज इतिहास",
      downloads: "डाउनलोड",
      profile: "प्रोफ़ाइल",
      settings: "सेटिंग्स",
    },
    home: {
      heroBadge: "VoteWise इंटेलिजेंस सक्रिय करें",
      heroTitle1: "उम्मीदवारों को समझें",
      heroTitle2: "घोषणापत्रों से आगे।",
      heroSubtitle:
        "VoteWise के निष्पक्ष उम्मीदवार विश्लेषण सिस्टम के साथ अपने मत को सशक्त बनाएं—शपथ-पत्र, संपत्ति विवरण और न्यायिक रिकॉर्ड को स्पष्ट रूप से एक जगह देखें।",
      compareCandidates: "उम्मीदवारों की तुलना करें",
      exploreDisclosures: "विवरण देखें",
      form26Filings: "फॉर्म-26 सार्वजनिक दस्तावेज़",
      nonPartisanVerified: "निष्पक्ष और प्रमाणित",
      sourceLinkedMetrics: "स्रोत-आधारित आँकड़े",
      browseCandidates: "उम्मीदवार देखें",
      sideBySideCompare: "आमने-सामने तुलना",
      searchEyebrow: "त्वरित नागरिक खोज",
      searchTitle: "सार्वजनिक हलफनामों में कुछ भी खोजें",
      searchSubtitle:
        "AI खोज की मदद से सेकंडों में उम्मीदवारों की पृष्ठभूमि, वित्तीय विवरण और आपराधिक रिकॉर्ड जानें।",
      featuresEyebrow: "प्लेटफ़ॉर्म क्षमताएँ",
      featuresTitle: "कच्चे आँकड़ों से स्पष्ट समझ",
      featuresSubtitle:
        "हर आँकड़ा आधिकारिक चुनावी हलफनामों से निकालकर प्रमाणित विज़ुअल जानकारी के रूप में प्रस्तुत किया जाता है।",
      verifiedCandidates: "प्रमाणित उम्मीदवार",
      verifiedCandidatesSub: "लोकसभा और विधानसभा स्तर पर",
      electionsAnalyzed: "विश्लेषित चुनाव",
      electionsAnalyzedSub: "विधानसभा और आम चुनाव डेटासेट",
      constituencies: "निर्वाचन क्षेत्र",
      politicalParties: "राजनीतिक दल",
      politicalPartiesSub: "डेटाबेस में पंजीकृत दल",
      ctaBadge: "100% निष्पक्ष · सार्वजनिक हलफनामों पर आधारित",
      ctaTitle: "क्या आप उम्मीदवारों की आमने-सामने तुलना करने के लिए तैयार हैं?",
      ctaSubtitle:
        "मतदान से पहले निर्वाचन क्षेत्रों में उम्मीदवारों की प्रमाणित जानकारी और AI तुलना तुरंत देखें।",
      startComparing: "तुलना शुरू करें",
    },
    login: {
      badge: "नागरिक शोध कार्यक्षेत्र",
      title1: "आपका निजी",
      titleAccent: "चुनाव विश्लेषण",
      title2: "कार्यक्षेत्र।",
      subtitle:
        "अपने रिसर्च वर्कस्पेस, उम्मीदवार नोट्स, संग्रह, सहेजी गई तुलनाएँ और डाउनलोड इतिहास को सभी डिवाइस पर सिंक करने के लिए Google से साइन इन करें।",
      cardTitle: "VoteWise AI में साइन इन करें",
      cardSubtitle:
        "अपने शोध को सभी डिवाइस पर सहेजने के लिए Google खाते से आगे बढ़ें।",
      verifying: "Google सत्र की पुष्टि और कार्यक्षेत्र तैयार किया जा रहा है...",
      privacyNote:
        "प्रमाणीकरण के लिए हम केवल आपका Google नाम, ईमेल और प्रोफ़ाइल चित्र लेते हैं। आपके निजी नोट्स और वर्कस्पेस कभी साझा नहीं किए जाते।",
    },
    dashboard: {
      title: "रिसर्च डैशबोर्ड",
      subtitle:
        "आपके चुनाव विश्लेषण, सक्रिय प्रोजेक्ट्स और हालिया शोध गतिविधियों का सार।",
      newWorkspace: "नया वर्कस्पेस",
      exploreData: "डेटा देखें",
      candidatesViewed: "देखे गए उम्मीदवार",
      bookmarks: "बुकमार्क",
      comparisons: "तुलनाएँ",
      researchProjects: "रिसर्च प्रोजेक्ट्स",
      collections: "संग्रह",
      savedReports: "सहेजी गई रिपोर्ट",
      favoriteParty: "प्रमुख देखा गया दल",
      favoriteState: "प्रमुख देखा गया राज्य",
      mostViewedCandidate: "सबसे अधिक देखे गए उम्मीदवार",
      explorePartiesHint: "पता लगाने के लिए दल देखें",
      exploreStatesHint: "पता लगाने के लिए राज्य देखें",
      noViewsYet: "अभी तक कोई रिकॉर्ड नहीं",
      viewAll: "सभी देखें",
      emptyWorkspaces:
        "अपना पहला रिसर्च वर्कस्पेस बनाएँ (जैसे लोकसभा 2029, उच्च संपत्ति वाले उम्मीदवार)।",
      createFirstWorkspace: "वर्कस्पेस बनाएँ",
    },
    settings: {
      title: "सेटिंग्स",
      subtitle:
        "थीम, भाषा, सूचना प्राथमिकताएँ, शोध डिफ़ॉल्ट और गोपनीयता को अनुकूलित करें।",
      theme: "थीम",
      brightMode: "ब्राइट मोड (लाइट)",
      darkMode: "डार्क मोड",
      systemDefault: "सिस्टम डिफ़ॉल्ट",
      language: "भाषा",
      defaultState: "डिफ़ॉल्ट राज्य",
      allIndia: "संपूर्ण भारत",
      defaultElectionYear: "डिफ़ॉल्ट चुनाव वर्ष",
      defaultDashboardView: "डिफ़ॉल्ट डैशबोर्ड दृश्य",
      overview: "सारांश (Overview)",
      researchWorkspaces: "रिसर्च वर्कस्पेस",
      bookmarks: "बुकमार्क",
      activityTimeline: "गतिविधि टाइमलाइन",
      emailNotifications: "ईमेल सूचनाएँ",
      emailNotificationsDesc:
        "सहेजे गए वर्कस्पेस और एक्सपोर्ट की गई रिपोर्ट के अपडेट प्राप्त करें।",
      electionAlerts: "चुनाव अलर्ट",
      electionAlertsDesc:
        "नए चुनाव डेटासेट या हलफनामा अपडेट आने पर सूचना पाएं।",
      trackSearchHistory: "खोज इतिहास सहेजें",
      trackSearchHistoryDesc:
        "पिछली खोजों को आसानी से दोबारा देखने के लिए खोज इतिहास रिकॉर्ड करें।",
      profilePublic: "सार्वजनिक शोधकर्ता प्रोफ़ाइल",
      profilePublicDesc:
        "भविष्य के साझा वर्कस्पेस में आपका प्रदर्शन नाम दिखाने की अनुमति दें।",
      savePreferences: "प्राथमिकताएँ सहेजें",
      settingsSaved: "सेटिंग्स सहेजी गईं",
      deleteAccount: "खाता हटाएँ",
      deleteAccountDesc:
        "यह आपका खाता और उससे जुड़े सभी वर्कस्पेस, बुकमार्क, नोट्स, तुलनाएँ और गतिविधि लॉग स्थायी रूप से हटा देगा।",
      cancel: "रद्द करें",
      confirmDelete: "हटाने की पुष्टि करें",
      deleting: "हटाया जा रहा है...",
    },
    ai: {
      title: "VoteWise AI सहायक",
      subtitle: "निष्पक्ष चुनाव विश्लेषण सहायक",
      clearHistory: "चैट इतिहास साफ़ करें",
      closeAssistant: "सहायक बंद करें",
      suggestedPrompts: "सुझाए गए प्रश्न",
      retry: "पुनः प्रयास करें",
      placeholder: "चुनाव, दल, निर्वाचन क्षेत्र या उम्मीदवार के बारे में पूछें...",
      enterHint: "भेजने के लिए Enter · नई लाइन के लिए Shift+Enter",
      neutralBadge: "निष्पक्ष नागरिक AI",
      askAi: "AI से पूछें",
      closeAi: "AI बंद करें",
      welcomeMessage:
        "नमस्ते! मैं VoteWise AI सहायक हूँ।\nचुनावों, उम्मीदवारों, राजनीतिक दलों, निर्वाचन क्षेत्रों या चुनावी आँकड़ों के बारे में कुछ भी पूछें।",
      prompts: [
        {
          id: "compare-candidates",
          label: "दो उम्मीदवारों की तुलना करें",
          prompt:
            "दो उम्मीदवारों की तुलना करते समय मतदाताओं को किन मुख्य आँकड़ों और फॉर्म-26 विवरणों पर ध्यान देना चाहिए?",
        },
        {
          id: "explain-constituency",
          label: "निर्वाचन क्षेत्र समझें",
          prompt:
            "निर्वाचन क्षेत्र क्या होता है और लोकसभा (PC) तथा विधानसभा (AC) क्षेत्र में क्या अंतर है?",
        },
        {
          id: "political-party",
          label: "राजनीतिक दल की मान्यता",
          prompt:
            "भारत निर्वाचन आयोग द्वारा राष्ट्रीय और राज्य स्तरीय राजनीतिक दलों को मान्यता कैसे दी जाती है?",
        },
        {
          id: "candidates-state",
          label: "किसी राज्य के उम्मीदवार दिखाएँ",
          prompt: "मध्य प्रदेश के उम्मीदवार दिखाएँ",
        },
        {
          id: "election-statistics",
          label: "चुनावी आँकड़े समझें",
          prompt:
            "वोट शेयर प्रतिशत, जीत का अंतर और फॉर्म-26 संपत्ति विवरण जैसे चुनावी आँकड़ों को सरल भाषा में समझाएँ।",
        },
      ],
    },
  },
};
