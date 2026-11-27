import {
  BellRing,
  Calculator,
  CalendarDays,
  CloudSun,
  Droplets,
  FileText,
  FlaskConical,
  FlaskRound,
  HandCoins,
  IndianRupee,
  Landmark,
  LayoutDashboard,
  Map as MapIcon,
  MessagesSquare,
  Mic,
  ReceiptText,
  ShieldAlert,
  Sprout,
  Store,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";

import type { Lang } from "@/lib/use-language";

/** A piece of text in both app languages. */
export type Bi = Record<Lang, string>;

export interface FaqItem {
  q: Bi;
  a: Bi;
}

export interface FaqGroup {
  id: string;
  href: string;
  icon: LucideIcon;
  title: Bi;
  /** One-line description used in quick links. */
  blurb: Bi;
  /** True for modules added in the latest release. */
  isNew?: boolean;
  items: FaqItem[];
}

export const GETTING_STARTED: { title: Bi; body: Bi }[] = [
  {
    title: { en: "Create your account", hi: "अपना खाता बनाएँ" },
    body: {
      en: "Sign up with your mobile number and email, then sign in. Your data stays private to your account.",
      hi: "मोबाइल नंबर और ईमेल से साइन अप करें, फिर साइन इन करें। आपका डेटा सिर्फ़ आपके खाते में रहता है।",
    },
  },
  {
    title: { en: "Fill your farm profile", hi: "खेत की प्रोफ़ाइल भरें" },
    body: {
      en: "Add your village, district, state, land size, soil type, main crop and water source. Weather, mandi prices and advice are personalised from this.",
      hi: "गाँव, ज़िला, राज्य, ज़मीन का आकार, मिट्टी का प्रकार, मुख्य फसल और पानी का स्रोत भरें। मौसम, मंडी भाव और सलाह इसी के आधार पर आपके लिए बनती है।",
    },
  },
  {
    title: { en: "Pick your language and text size", hi: "भाषा और अक्षरों का आकार चुनें" },
    body: {
      en: "Switch between English and Hindi any time from the top bar or Settings. Settings also has large text and voice options.",
      hi: "ऊपर की पट्टी या सेटिंग्स से कभी भी हिंदी और अंग्रेज़ी बदलें। सेटिंग्स में बड़े अक्षर और आवाज़ के विकल्प भी हैं।",
    },
  },
  {
    title: { en: "Check your dashboard daily", hi: "रोज़ डैशबोर्ड देखें" },
    body: {
      en: "The dashboard shows today's weather, rain alerts, mandi prices and the tasks you should do this week.",
      hi: "डैशबोर्ड पर आज का मौसम, बारिश की चेतावनी, मंडी भाव और इस हफ़्ते के ज़रूरी काम दिखते हैं।",
    },
  },
  {
    title: { en: "Ask the voice assistant", hi: "वॉइस असिस्टेंट से पूछें" },
    body: {
      en: "Tap the mic and ask in Hindi or English — about irrigation, disease, fertilizer, prices or schemes. It can read the answer aloud.",
      hi: "माइक दबाएँ और हिंदी या अंग्रेज़ी में पूछें — सिंचाई, रोग, खाद, भाव या योजनाओं के बारे में। यह जवाब पढ़कर भी सुना सकता है।",
    },
  },
  {
    title: { en: "Record costs and harvest", hi: "खर्च और उपज दर्ज करें" },
    body: {
      en: "Log expenses as you spend and your yield at harvest. Kisan Sathi then shows your profit per season and lets you download a PDF report.",
      hi: "जैसे-जैसे खर्च करें, उसे दर्ज करें और कटाई पर उपज लिखें। फिर किसान साथी हर सीज़न का मुनाफ़ा दिखाता है और PDF रिपोर्ट डाउनलोड करने देता है।",
    },
  },
];

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: "dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    title: { en: "Dashboard", hi: "डैशबोर्ड" },
    blurb: { en: "Today's overview and tasks", hi: "आज की झलक और काम" },
    items: [
      {
        q: { en: "What does the dashboard show?", hi: "डैशबोर्ड पर क्या दिखता है?" },
        a: {
          en: "Current weather for your location, a 7-day forecast, soil-moisture and rain signals, mandi price snapshot for your crops, alerts and this week's tasks.",
          hi: "आपके स्थान का मौजूदा मौसम, 7 दिन का पूर्वानुमान, मिट्टी की नमी और बारिश के संकेत, आपकी फसलों के मंडी भाव, चेतावनियाँ और इस हफ़्ते के काम।",
        },
      },
      {
        q: { en: "Why does it show the wrong place?", hi: "डैशबोर्ड गलत जगह क्यों दिखा रहा है?" },
        a: {
          en: "Location comes from the district and state in your profile. Open Profile → Edit profile and correct them; the weather updates on the next refresh.",
          hi: "स्थान आपकी प्रोफ़ाइल के ज़िले और राज्य से लिया जाता है। प्रोफ़ाइल → प्रोफ़ाइल बदलें में इन्हें ठीक करें; अगली बार मौसम सही दिखेगा।",
        },
      },
    ],
  },
  {
    id: "crop-advisory",
    href: "/crop-recommendation",
    icon: Sprout,
    title: { en: "Crop advisory", hi: "फसल सलाह" },
    blurb: { en: "Which crop to sow this season", hi: "इस सीज़न कौन-सी फसल बोएँ" },
    items: [
      {
        q: { en: "How are crops recommended?", hi: "फसल की सलाह कैसे दी जाती है?" },
        a: {
          en: "Your soil type, season (Kharif/Rabi/Zaid), water source and local weather are matched against crop requirements. Each suggestion shows why it fits and what to watch out for.",
          hi: "आपकी मिट्टी, सीज़न (खरीफ़/रबी/ज़ायद), पानी का स्रोत और स्थानीय मौसम को फसलों की ज़रूरतों से मिलाया जाता है। हर सुझाव में बताया जाता है कि वह क्यों सही है और किस बात का ध्यान रखें।",
        },
      },
      {
        q: { en: "Can I trust the suggestion fully?", hi: "क्या सुझाव पर पूरा भरोसा करूँ?" },
        a: {
          en: "Use it as a starting point. Confirm seed variety and timing with your local Krishi Vigyan Kendra (KVK) or agriculture officer.",
          hi: "इसे शुरुआत मानें। बीज की किस्म और समय अपने नज़दीकी कृषि विज्ञान केंद्र (KVK) या कृषि अधिकारी से पक्का करें।",
        },
      },
    ],
  },
  {
    id: "weather",
    href: "/weather-intelligence",
    icon: CloudSun,
    title: { en: "Weather intelligence", hi: "मौसम जानकारी" },
    blurb: { en: "Forecast, rain and spray windows", hi: "पूर्वानुमान, बारिश और छिड़काव का समय" },
    items: [
      {
        q: { en: "Where does the weather data come from?", hi: "मौसम का डेटा कहाँ से आता है?" },
        a: {
          en: "From Open-Meteo, a free public weather service. We look up your district's coordinates and fetch rainfall, temperature and soil moisture, refreshed about every hour.",
          hi: "Open-Meteo से, जो एक मुफ़्त सार्वजनिक मौसम सेवा है। हम आपके ज़िले के निर्देशांक ढूँढकर बारिश, तापमान और मिट्टी की नमी लाते हैं, जो लगभग हर घंटे ताज़ा होती है।",
        },
      },
      {
        q: { en: "Does it work without internet?", hi: "क्या बिना इंटरनेट के चलता है?" },
        a: {
          en: "The last forecast is saved on your phone, so you can still see it offline. It refreshes when you are back online.",
          hi: "पिछला पूर्वानुमान आपके फ़ोन में सेव रहता है, इसलिए ऑफ़लाइन भी दिखता है। इंटरनेट आने पर यह ताज़ा हो जाता है।",
        },
      },
    ],
  },
  {
    id: "irrigation",
    href: "/irrigation-planning",
    icon: Droplets,
    title: { en: "Irrigation planning", hi: "सिंचाई योजना" },
    blurb: { en: "When and how much to water", hi: "कब और कितना पानी दें" },
    items: [
      {
        q: { en: "How is the watering schedule decided?", hi: "सिंचाई का समय कैसे तय होता है?" },
        a: {
          en: "It combines your crop's growth stage, soil type, recent and forecast rain, and soil moisture. If rain is expected, it suggests waiting to save water and electricity.",
          hi: "यह फसल की अवस्था, मिट्टी का प्रकार, हाल की और आने वाली बारिश तथा मिट्टी की नमी को मिलाकर तय होता है। बारिश की संभावना हो तो पानी और बिजली बचाने के लिए रुकने की सलाह देता है।",
        },
      },
    ],
  },
  {
    id: "disease",
    href: "/disease-detection",
    icon: FlaskConical,
    title: { en: "Crop disease detection", hi: "फसल रोग पहचान" },
    blurb: { en: "Scan a leaf photo, see scan history", hi: "पत्ती की फ़ोटो से जाँच, स्कैन इतिहास" },
    items: [
      {
        q: { en: "How do I take a good photo?", hi: "अच्छी फ़ोटो कैसे लूँ?" },
        a: {
          en: "Photograph one affected leaf in daylight, filling most of the frame, against a plain background. Avoid blur, shadows and whole-plant photos.",
          hi: "दिन की रोशनी में एक प्रभावित पत्ती की फ़ोटो लें, जो फ़्रेम का ज़्यादातर हिस्सा भरे और पीछे सादा बैकग्राउंड हो। धुंधली, छाया वाली या पूरे पौधे की फ़ोटो से बचें।",
        },
      },
      {
        q: { en: "Where can I see my old scans?", hi: "पुराने स्कैन कहाँ देखूँ?" },
        a: {
          en: "Every scan is saved to your scan history on the disease page with the result, confidence and treatment, so you can track whether a problem is spreading.",
          hi: "हर स्कैन रोग वाले पेज पर स्कैन इतिहास में नतीजे, भरोसे और इलाज के साथ सेव होता है, ताकि आप देख सकें कि समस्या फैल रही है या नहीं।",
        },
      },
      {
        q: { en: "What if the result says 'not sure'?", hi: "अगर नतीजा 'पक्का नहीं' बताए तो?" },
        a: {
          en: "Retake the photo closer and in better light. If it is still unclear, show the plant to your KVK or call the Kisan Call Centre before spraying anything.",
          hi: "पास से और अच्छी रोशनी में दोबारा फ़ोटो लें। फिर भी साफ़ न हो तो कुछ भी छिड़कने से पहले पौधा KVK को दिखाएँ या किसान कॉल सेंटर पर फ़ोन करें।",
        },
      },
    ],
  },
  {
    id: "market",
    href: "/market-prices",
    icon: IndianRupee,
    title: { en: "Market prices & forecast", hi: "मंडी भाव और पूर्वानुमान" },
    blurb: { en: "Mandi rates, price forecast, sell or hold", hi: "मंडी भाव, भाव अनुमान, बेचें या रुकें" },
    items: [
      {
        q: { en: "Where do mandi prices come from?", hi: "मंडी भाव कहाँ से आते हैं?" },
        a: {
          en: "From the Government of India's Agmarknet data on data.gov.in. Mandis publish prices once a day, so rates change daily, not hourly.",
          hi: "भारत सरकार के data.gov.in पर Agmarknet डेटा से। मंडियाँ दिन में एक बार भाव जारी करती हैं, इसलिए भाव रोज़ बदलते हैं, हर घंटे नहीं।",
        },
      },
      {
        q: { en: "What is the price forecast and sell-or-hold advice?", hi: "भाव अनुमान और बेचें-या-रुकें सलाह क्या है?" },
        a: {
          en: "Using the daily prices saved over past weeks, Kisan Sathi estimates the likely price range for the coming days and tells you whether selling now or waiting looks better, after storage cost.",
          hi: "पिछले हफ़्तों के सेव किए गए रोज़ाना भावों से किसान साथी आने वाले दिनों के संभावित भाव का अनुमान लगाता है और भंडारण खर्च जोड़कर बताता है कि अभी बेचना ठीक है या रुकना।",
        },
      },
      {
        q: { en: "Is the forecast guaranteed?", hi: "क्या अनुमान पक्का है?" },
        a: {
          en: "No. It is a statistical estimate from past trends. Sudden rain, government procurement or transport problems can change prices. Use it together with your own judgement.",
          hi: "नहीं। यह पिछले रुझानों पर आधारित सांख्यिकीय अनुमान है। अचानक बारिश, सरकारी ख़रीद या परिवहन की दिक्कत से भाव बदल सकते हैं। इसे अपनी समझ के साथ इस्तेमाल करें।",
        },
      },
    ],
  },
  {
    id: "voice",
    href: "/voice-assistant",
    icon: Mic,
    title: { en: "Voice assistant", hi: "वॉइस असिस्टेंट" },
    blurb: { en: "Ask by speaking, hear the answer", hi: "बोलकर पूछें, जवाब सुनें" },
    items: [
      {
        q: { en: "Which languages can I speak in?", hi: "किन भाषाओं में बोल सकता हूँ?" },
        a: {
          en: "Hindi and English (Hinglish works too). Choose the microphone language in Settings → Voice; 'Automatic' follows the app language.",
          hi: "हिंदी और अंग्रेज़ी (हिंग्लिश भी चलती है)। सेटिंग्स → आवाज़ में माइक की भाषा चुनें; 'अपने-आप' ऐप की भाषा के अनुसार चलता है।",
        },
      },
      {
        q: { en: "The answer is not read aloud in Hindi. Why?", hi: "जवाब हिंदी में पढ़कर क्यों नहीं सुनाया जाता?" },
        a: {
          en: "Your phone or computer needs a Hindi text-to-speech voice. Settings → Voice shows which voices are installed and how to add a Hindi one. You can also turn auto-read off and tap Listen only when needed.",
          hi: "आपके फ़ोन या कंप्यूटर में हिंदी टेक्स्ट-टू-स्पीच आवाज़ होनी चाहिए। सेटिंग्स → आवाज़ में दिखता है कि कौन-सी आवाज़ें हैं और हिंदी आवाज़ कैसे जोड़ें। आप अपने-आप सुनाना बंद करके ज़रूरत पर 'सुनें' भी दबा सकते हैं।",
        },
      },
      {
        q: { en: "The mic button is greyed out.", hi: "माइक का बटन धुंधला क्यों है?" },
        a: {
          en: "Voice input needs Chrome or Edge (Android or desktop) and microphone permission. On other browsers you can still type your question.",
          hi: "आवाज़ से पूछने के लिए Chrome या Edge (Android या कंप्यूटर) और माइक की अनुमति चाहिए। दूसरे ब्राउज़र में आप सवाल लिखकर पूछ सकते हैं।",
        },
      },
    ],
  },
  {
    id: "expense",
    href: "/expense-tracker",
    icon: ReceiptText,
    title: { en: "Expense tracker", hi: "खर्च हिसाब" },
    blurb: { en: "Record every farm expense", hi: "खेती का हर खर्च लिखें" },
    items: [
      {
        q: { en: "How do I add an expense?", hi: "खर्च कैसे जोड़ूँ?" },
        a: {
          en: "Pick a category (seed, fertilizer, labour…), enter the amount, optionally the crop and a note, and save. Charts show monthly spending and where your money goes.",
          hi: "श्रेणी चुनें (बीज, खाद, मज़दूरी…), रकम डालें, चाहें तो फसल और नोट लिखें और सेव करें। चार्ट में हर महीने का खर्च और पैसा कहाँ जा रहा है, दिखता है।",
        },
      },
    ],
  },
  {
    id: "profit",
    href: "/profit-calculator",
    icon: Calculator,
    title: { en: "Season & yield tracker", hi: "सीज़न और उपज ट्रैकर" },
    blurb: { en: "Profit per season and crop", hi: "हर सीज़न और फसल का मुनाफ़ा" },
    isNew: true,
    items: [
      {
        q: { en: "How is profit calculated?", hi: "मुनाफ़ा कैसे निकाला जाता है?" },
        a: {
          en: "Create a season for a crop and field, record the yield and selling price at harvest. Income minus the expenses linked to that season gives your profit, also shown per acre.",
          hi: "किसी फसल और खेत के लिए सीज़न बनाएँ, कटाई पर उपज और बिक्री भाव दर्ज करें। आमदनी में से उस सीज़न के खर्च घटाकर मुनाफ़ा निकलता है, जो प्रति एकड़ भी दिखता है।",
        },
      },
      {
        q: { en: "Can I compare seasons?", hi: "क्या सीज़न की तुलना कर सकता हूँ?" },
        a: {
          en: "Yes — past seasons are listed together so you can see which crop and year paid best.",
          hi: "हाँ — पिछले सीज़न एक साथ दिखते हैं ताकि आप देख सकें कि किस फसल और साल में सबसे ज़्यादा फ़ायदा हुआ।",
        },
      },
    ],
  },
  {
    id: "calendar",
    href: "/crop-calendar",
    icon: CalendarDays,
    title: { en: "Crop calendar", hi: "फसल कैलेंडर" },
    blurb: { en: "Sowing to harvest reminders", hi: "बुवाई से कटाई तक याद-दहानी" },
    items: [
      {
        q: { en: "What does the crop calendar do?", hi: "फसल कैलेंडर क्या करता है?" },
        a: {
          en: "Enter your sowing date and it lays out the key stages — irrigation, fertilizer doses, weeding, spraying and harvest — with reminders on the right days.",
          hi: "बुवाई की तारीख़ डालें, यह मुख्य काम — सिंचाई, खाद, निराई, छिड़काव और कटाई — सही दिनों पर याद-दहानी के साथ दिखाता है।",
        },
      },
    ],
  },
  {
    id: "pest",
    href: "/pest-alerts",
    icon: ShieldAlert,
    title: { en: "Pest alerts", hi: "कीट चेतावनी" },
    blurb: { en: "Outbreak warnings near you", hi: "आस-पास के कीट प्रकोप की चेतावनी" },
    items: [
      {
        q: { en: "How do pest alerts work?", hi: "कीट चेतावनी कैसे काम करती है?" },
        a: {
          en: "Alerts are based on weather conditions that favour pests and on reports from farmers in your district. You can report a pest you see to warn others.",
          hi: "चेतावनी उन मौसम हालात पर आधारित है जिनमें कीट बढ़ते हैं, और आपके ज़िले के किसानों की रिपोर्ट पर। आप दिखे कीट की रिपोर्ट करके दूसरों को सावधान कर सकते हैं।",
        },
      },
    ],
  },
  {
    id: "schemes",
    href: "/government-schemes",
    icon: Landmark,
    title: { en: "Government schemes", hi: "सरकारी योजनाएँ" },
    blurb: { en: "Eligibility check and application tracker", hi: "पात्रता जाँच और आवेदन ट्रैकर" },
    isNew: true,
    items: [
      {
        q: { en: "How do I know which schemes I can get?", hi: "कैसे पता करूँ कि कौन-सी योजना मिल सकती है?" },
        a: {
          en: "The schemes finder uses your profile (state, land size, crop) and a few questions to show schemes like PM-KISAN, PMFBY crop insurance and KCC that you are likely eligible for, with documents needed and how to apply.",
          hi: "योजना खोजक आपकी प्रोफ़ाइल (राज्य, ज़मीन, फसल) और कुछ सवालों से PM-KISAN, PMFBY फसल बीमा और KCC जैसी योजनाएँ दिखाता है जिनके आप पात्र हो सकते हैं, साथ में ज़रूरी दस्तावेज़ और आवेदन का तरीका।",
        },
      },
      {
        q: { en: "What is the application tracker?", hi: "आवेदन ट्रैकर क्या है?" },
        a: {
          en: "Mark a scheme as applied, add your application number and update its status as it moves forward so you remember where each application stands.",
          hi: "योजना को 'आवेदन किया' चिह्नित करें, आवेदन नंबर जोड़ें और आगे बढ़ने पर उसकी स्थिति अपडेट करें ताकि याद रहे कि हर आवेदन कहाँ तक पहुँचा।",
        },
      },
      {
        q: { en: "Does Kisan Sathi submit the application for me?", hi: "क्या किसान साथी मेरी ओर से आवेदन करता है?" },
        a: {
          en: "No. Apply on the official portal or at your CSC / agriculture office. Kisan Sathi links you to the official page and helps you keep track.",
          hi: "नहीं। आवेदन सरकारी पोर्टल या अपने CSC / कृषि कार्यालय पर करें। किसान साथी आपको सरकारी पेज तक पहुँचाता है और हिसाब रखने में मदद करता है।",
        },
      },
    ],
  },
  {
    id: "soil",
    href: "/soil-health",
    icon: FlaskRound,
    title: { en: "Soil health analyzer", hi: "मिट्टी स्वास्थ्य जाँच" },
    blurb: { en: "Soil card to fertilizer bags and cost", hi: "मृदा कार्ड से खाद की बोरियाँ और खर्च" },
    isNew: true,
    items: [
      {
        q: { en: "What do I enter?", hi: "मुझे क्या भरना है?" },
        a: {
          en: "Values from your Soil Health Card or lab report — pH, nitrogen (N), phosphorus (P), potassium (K) and organic carbon — plus the crop and land area.",
          hi: "अपने मृदा स्वास्थ्य कार्ड या लैब रिपोर्ट के मान — pH, नाइट्रोजन (N), फ़ॉस्फ़ोरस (P), पोटाश (K) और जैविक कार्बन — साथ में फसल और ज़मीन का क्षेत्रफल।",
        },
      },
      {
        q: { en: "How are fertilizer bags and cost worked out?", hi: "खाद की बोरियाँ और खर्च कैसे निकलते हैं?" },
        a: {
          en: "The crop's recommended N-P-K dose is adjusted for your soil levels and converted into bags of urea, DAP and MOP for your area, with an estimated cost at standard bag prices.",
          hi: "फसल की सुझाई गई N-P-K मात्रा को आपकी मिट्टी के स्तर के हिसाब से घटाया-बढ़ाया जाता है और आपके क्षेत्रफल के लिए यूरिया, DAP और MOP की बोरियों में बदला जाता है, साथ में सामान्य बोरी भाव पर अनुमानित खर्च।",
        },
      },
    ],
  },
  {
    id: "farm-map",
    href: "/farm-map",
    icon: MapIcon,
    title: { en: "Farm map", hi: "खेत का नक्शा" },
    blurb: { en: "Draw fields, pest heatmap, nearby mandis", hi: "खेत बनाएँ, कीट हीटमैप, पास की मंडियाँ" },
    isNew: true,
    items: [
      {
        q: { en: "How do I draw my field?", hi: "अपना खेत कैसे बनाऊँ?" },
        a: {
          en: "Open the map, zoom to your land and draw the outline of your field. The app works out the area and saves the field so you can see all your plots together.",
          hi: "नक्शा खोलें, अपनी ज़मीन तक ज़ूम करें और खेत की सीमा बनाएँ। ऐप क्षेत्रफल निकालकर खेत सेव कर देता है ताकि आपके सभी खेत एक साथ दिखें।",
        },
      },
      {
        q: { en: "What are the heatmap and mandi markers?", hi: "हीटमैप और मंडी के निशान क्या हैं?" },
        a: {
          en: "The heatmap colours areas where pest reports are frequent. Mandi markers show nearby markets so you can plan where to sell.",
          hi: "हीटमैप उन इलाकों को रंग से दिखाता है जहाँ कीट की रिपोर्ट ज़्यादा हैं। मंडी के निशान पास की मंडियाँ दिखाते हैं ताकि आप तय कर सकें कि कहाँ बेचें।",
        },
      },
    ],
  },
  {
    id: "marketplace",
    href: "/marketplace",
    icon: Store,
    title: { en: "Kisan marketplace", hi: "किसान बाज़ार" },
    blurb: { en: "Sell produce, rent equipment", hi: "उपज बेचें, उपकरण किराए पर" },
    isNew: true,
    items: [
      {
        q: { en: "How do I sell my produce?", hi: "अपनी उपज कैसे बेचूँ?" },
        a: {
          en: "Post a listing with crop, quantity, expected price and location. Interested buyers contact you directly — Kisan Sathi does not take any commission.",
          hi: "फसल, मात्रा, अपेक्षित भाव और स्थान के साथ विज्ञापन डालें। इच्छुक ख़रीदार सीधे आपसे संपर्क करते हैं — किसान साथी कोई कमीशन नहीं लेता।",
        },
      },
      {
        q: { en: "Can I rent a tractor or sprayer?", hi: "क्या ट्रैक्टर या स्प्रेयर किराए पर ले सकता हूँ?" },
        a: {
          en: "Yes. Browse equipment listed by farmers near you, or list your own machine with a daily or hourly rate. Agree on terms and payment directly with the owner.",
          hi: "हाँ। आस-पास के किसानों के उपकरण देखें, या अपनी मशीन रोज़ाना या घंटे के किराए पर डालें। शर्तें और भुगतान सीधे मालिक से तय करें।",
        },
      },
    ],
  },
  {
    id: "community",
    href: "/community",
    icon: MessagesSquare,
    title: { en: "Community Q&A", hi: "किसान समुदाय सवाल-जवाब" },
    blurb: { en: "Ask farmers, get AI suggested answers", hi: "किसानों से पूछें, AI सुझाया जवाब पाएँ" },
    isNew: true,
    items: [
      {
        q: { en: "How does Community Q&A work?", hi: "समुदाय सवाल-जवाब कैसे काम करता है?" },
        a: {
          en: "Post a question about your crop. Other farmers can reply with their experience. An AI suggested answer appears straight away so you are not left waiting.",
          hi: "अपनी फसल के बारे में सवाल डालें। दूसरे किसान अपने अनुभव से जवाब दे सकते हैं। एक AI सुझाया जवाब तुरंत दिखता है ताकि आपको इंतज़ार न करना पड़े।",
        },
      },
      {
        q: { en: "Is the AI answer always right?", hi: "क्या AI का जवाब हमेशा सही होता है?" },
        a: {
          en: "It is clearly marked as AI-generated. Check it against answers from experienced farmers and experts, especially before spending money on chemicals.",
          hi: "उस पर साफ़ लिखा होता है कि यह AI का जवाब है। ख़ासकर दवाइयों पर पैसा ख़र्च करने से पहले अनुभवी किसानों और विशेषज्ञों के जवाबों से मिलान करें।",
        },
      },
    ],
  },
  {
    id: "loan",
    href: "/loan-calculator",
    icon: HandCoins,
    title: { en: "Loan & EMI calculator", hi: "लोन और EMI कैलकुलेटर" },
    blurb: { en: "KCC loans and harvest-linked repayment", hi: "KCC लोन और फसल के साथ भुगतान" },
    isNew: true,
    items: [
      {
        q: { en: "What can I calculate?", hi: "मैं क्या हिसाब लगा सकता हूँ?" },
        a: {
          en: "Monthly EMI and total interest for any loan, and Kisan Credit Card (KCC) crop loans where you repay after harvest — including the interest subvention for timely repayment.",
          hi: "किसी भी लोन की मासिक EMI और कुल ब्याज, और किसान क्रेडिट कार्ड (KCC) फसल लोन जिनमें कटाई के बाद भुगतान होता है — समय पर भुगतान पर मिलने वाली ब्याज छूट समेत।",
        },
      },
      {
        q: { en: "Are these the bank's final figures?", hi: "क्या ये बैंक के पक्के आँकड़े हैं?" },
        a: {
          en: "They are estimates to help you plan. Your bank's sanction letter has the final rate, fees and schedule.",
          hi: "ये योजना बनाने के लिए अनुमान हैं। पक्की दर, शुल्क और किस्तें आपके बैंक के मंज़ूरी पत्र में होती हैं।",
        },
      },
    ],
  },
  {
    id: "reports",
    href: "/reports",
    icon: FileText,
    title: { en: "PDF reports", hi: "PDF रिपोर्ट" },
    blurb: { en: "Download season reports", hi: "सीज़न रिपोर्ट डाउनलोड करें" },
    isNew: true,
    items: [
      {
        q: { en: "What is in a report?", hi: "रिपोर्ट में क्या होता है?" },
        a: {
          en: "A neat summary of your farm and season — expenses, income and profit — that you can download as a PDF to keep, print or show at the bank.",
          hi: "आपके खेत और सीज़न का साफ़ सार — खर्च, आमदनी और मुनाफ़ा — जिसे PDF में डाउनलोड करके रख सकते हैं, प्रिंट कर सकते हैं या बैंक में दिखा सकते हैं।",
        },
      },
    ],
  },
  {
    id: "notifications",
    href: "/notifications",
    icon: BellRing,
    title: { en: "Smart notifications", hi: "स्मार्ट सूचनाएँ" },
    blurb: { en: "Reminders that matter", hi: "काम की याद-दहानी" },
    items: [
      {
        q: { en: "What will I be notified about?", hi: "मुझे किन बातों की सूचना मिलेगी?" },
        a: {
          en: "Rain and heat alerts, irrigation and fertilizer reminders from your crop calendar, pest outbreaks nearby, big mandi price moves and replies to your community questions.",
          hi: "बारिश और गर्मी की चेतावनी, फसल कैलेंडर से सिंचाई और खाद की याद-दहानी, आस-पास कीट प्रकोप, मंडी भाव में बड़ा बदलाव और आपके समुदाय वाले सवालों के जवाब।",
        },
      },
      {
        q: { en: "How do I mark them as read?", hi: "इन्हें पढ़ा हुआ कैसे करूँ?" },
        a: {
          en: "Open the bell icon or the Notifications page and tap a notification, or use 'Mark all as read'.",
          hi: "घंटी का निशान या सूचनाएँ पेज खोलें और सूचना पर दबाएँ, या 'सभी को पढ़ा हुआ करें' इस्तेमाल करें।",
        },
      },
    ],
  },
  {
    id: "profile",
    href: "/profile",
    icon: UserRoundCog,
    title: { en: "Profile & settings", hi: "प्रोफ़ाइल और सेटिंग्स" },
    blurb: { en: "Your farm details and preferences", hi: "खेत की जानकारी और पसंद" },
    items: [
      {
        q: { en: "How do I change my farm details?", hi: "खेत की जानकारी कैसे बदलूँ?" },
        a: {
          en: "Go to Profile → Edit profile. You can update name, contact, location, land size, soil, crop and water source at any time.",
          hi: "प्रोफ़ाइल → प्रोफ़ाइल बदलें में जाएँ। नाम, संपर्क, स्थान, ज़मीन, मिट्टी, फसल और पानी का स्रोत कभी भी बदल सकते हैं।",
        },
      },
      {
        q: { en: "Can I see land in bigha instead of acres?", hi: "क्या ज़मीन एकड़ की जगह बीघा में देख सकता हूँ?" },
        a: {
          en: "Yes. Settings → Units lets you choose acre, hectare or bigha, and pick your state's bigha size (or enter your own).",
          hi: "हाँ। सेटिंग्स → इकाइयाँ में एकड़, हेक्टेयर या बीघा चुनें, और अपने राज्य का बीघा माप चुनें (या अपना माप डालें)।",
        },
      },
      {
        q: { en: "I use a shared phone. How do I remove my data?", hi: "मैं साझा फ़ोन इस्तेमाल करता हूँ। अपना डेटा कैसे हटाऊँ?" },
        a: {
          en: "Settings → Data & privacy → 'Sign out & clear everything' removes all Kisan Sathi data from that browser.",
          hi: "सेटिंग्स → डेटा और गोपनीयता → 'साइन आउट करें और सब हटाएँ' से उस ब्राउज़र से किसान साथी का सारा डेटा हट जाता है।",
        },
      },
    ],
  },
];

export interface AiTopic {
  title: Bi;
  body: Bi;
  points: Bi[];
}

export const HOW_AI_WORKS: AiTopic[] = [
  {
    title: { en: "Crop disease from a photo", hi: "फ़ोटो से फसल रोग पहचान" },
    body: {
      en: "When you upload a leaf photo, it is first checked by Google's Gemini Vision AI, which can recognise diseases on almost any crop. If Gemini is unavailable, two image models running on our own server take over — they were trained on the public PlantVillage leaf dataset (38 disease classes across 14 crops) plus a wheat/rice/maize model that also rejects unclear photos.",
      hi: "पत्ती की फ़ोटो डालने पर पहले Google का Gemini Vision AI उसे जाँचता है, जो लगभग हर फसल के रोग पहचान सकता है। Gemini उपलब्ध न हो तो हमारे सर्वर पर चलने वाले दो इमेज मॉडल काम संभालते हैं — इन्हें सार्वजनिक PlantVillage पत्ती डेटासेट (14 फसलों के 38 रोग वर्ग) पर सिखाया गया है, साथ में गेहूं/धान/मक्का का एक मॉडल जो धुंधली फ़ोटो को भी पहचानकर लौटा देता है।",
    },
    points: [
      { en: "You see a confidence score — low confidence means retake the photo.", hi: "आपको भरोसे का प्रतिशत दिखता है — कम हो तो फ़ोटो दोबारा लें।" },
      { en: "Treatment advice comes from a checked knowledge base, not made up on the spot.", hi: "इलाज की सलाह जाँची हुई जानकारी से आती है, मनगढ़ंत नहीं।" },
    ],
  },
  {
    title: { en: "Voice assistant answers", hi: "वॉइस असिस्टेंट के जवाब" },
    body: {
      en: "Your browser turns your speech into text. The question, along with your farm profile and local weather, is sent to Groq's fast AI model. If Groq is busy, Google Gemini answers instead, and if both are unreachable a built-in offline engine gives rule-based advice for common questions.",
      hi: "आपका ब्राउज़र आपकी आवाज़ को टेक्स्ट में बदलता है। सवाल आपकी खेत प्रोफ़ाइल और स्थानीय मौसम के साथ Groq के तेज़ AI मॉडल को भेजा जाता है। Groq व्यस्त हो तो Google Gemini जवाब देता है, और दोनों न मिलें तो ऐप का अपना ऑफ़लाइन इंजन आम सवालों के नियम-आधारित जवाब देता है।",
    },
    points: [
      { en: "Each answer shows its source: Groq, Gemini or Offline.", hi: "हर जवाब पर उसका स्रोत दिखता है: Groq, Gemini या ऑफ़लाइन।" },
      { en: "Answers are read aloud by your device's own voice — no audio is uploaded.", hi: "जवाब आपके डिवाइस की अपनी आवाज़ में सुनाए जाते हैं — कोई ऑडियो अपलोड नहीं होता।" },
    ],
  },
  {
    title: { en: "Price forecasting", hi: "भाव का पूर्वानुमान" },
    body: {
      en: "Every day Kisan Sathi saves the official mandi prices for each crop and state. The forecast looks at this history — recent trend, average movement and usual seasonal pattern — to estimate a likely price range. It is statistics, not a crystal ball.",
      hi: "किसान साथी हर दिन हर फसल और राज्य के सरकारी मंडी भाव सेव करता है। पूर्वानुमान इसी इतिहास — हाल का रुझान, औसत उतार-चढ़ाव और सामान्य मौसमी पैटर्न — को देखकर संभावित भाव का दायरा बताता है। यह आँकड़ों पर आधारित है, कोई जादू नहीं।",
    },
    points: [
      { en: "More saved days = better forecasts; new crops start with wider ranges.", hi: "जितने ज़्यादा दिन का डेटा, उतना बेहतर अनुमान; नई फसलों में दायरा चौड़ा रहता है।" },
    ],
  },
  {
    title: { en: "Where the data comes from", hi: "डेटा कहाँ से आता है" },
    body: {
      en: "Weather: Open-Meteo (free, no-key public weather API) for rainfall, temperature and soil moisture at your district. Mandi prices: Agmarknet via the Government of India's data.gov.in open data portal. Schemes and helplines: official government sources. Your own records: stored on the Kisan Sathi server under your account.",
      hi: "मौसम: Open-Meteo (मुफ़्त सार्वजनिक मौसम API) से आपके ज़िले की बारिश, तापमान और मिट्टी की नमी। मंडी भाव: भारत सरकार के data.gov.in ओपन डेटा पोर्टल से Agmarknet। योजनाएँ और हेल्पलाइन: सरकारी स्रोत। आपके अपने रिकॉर्ड: आपके खाते में किसान साथी सर्वर पर।",
    },
    points: [
      { en: "If a live source is down, the app shows saved or reference data and tells you so.", hi: "कोई लाइव स्रोत बंद हो तो ऐप सेव किया या संदर्भ डेटा दिखाता है और यह बताता भी है।" },
    ],
  },
];

export interface Helpline {
  name: Bi;
  number: string;
  tel: string;
  note: Bi;
}

export const HELPLINES: Helpline[] = [
  {
    name: { en: "Kisan Call Centre", hi: "किसान कॉल सेंटर" },
    number: "1800-180-1551",
    tel: "18001801551",
    note: {
      en: "Free farming advice from experts in your language, 6 AM – 10 PM, all days.",
      hi: "विशेषज्ञों से आपकी भाषा में मुफ़्त खेती सलाह, सुबह 6 से रात 10 बजे, हर दिन।",
    },
  },
  {
    name: { en: "PM-KISAN helpline", hi: "पीएम-किसान हेल्पलाइन" },
    number: "155261",
    tel: "155261",
    note: {
      en: "Questions about PM-KISAN instalments, registration and eKYC.",
      hi: "PM-KISAN किस्त, पंजीकरण और eKYC से जुड़े सवाल।",
    },
  },
  {
    name: { en: "PM-KISAN (landline)", hi: "पीएम-किसान (लैंडलाइन)" },
    number: "011-24300606",
    tel: "01124300606",
    note: {
      en: "Alternate PM-KISAN number if 155261 is busy.",
      hi: "155261 व्यस्त हो तो PM-KISAN का दूसरा नंबर।",
    },
  },
];
