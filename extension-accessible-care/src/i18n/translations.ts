import type { AppLanguage } from '@ext/contracts/domain';

export interface ExtTranslations {
  brandTitle: string;
  extensionBadge: string;
  defaultOffBanner: string;
  enableOptInBtn: string;
  returnToFamiliarBtn: string;
  nav: {
    myDay: string;
    familyToday: string;
    commsBoard: string;
    accessibility: string;
    responseDetails: string;
    recordsDevices: string;
  };
  myDay: {
    heading: string;
    currentAction: string;
    nextAction: string;
    familyResponse: string;
    everydayHelpBtn: string;
    emergencySosBtn: string;
    noOpenTasks: string;
  };
  comms: {
    heading: string;
    subtitle: string;
    recipientLabel: string;
    painLocationLabel: string;
    speakPreviewBtn: string;
    correctLastBtn: string;
    emergencyTileDesc: string;
  };
  practice: {
    heading: string;
    receiveTitle: string;
    sendTitle: string;
    practiceBtn: string;
    saveProfileBtn: string;
  };
  common: {
    loading: string;
    offline: string;
    stale: string;
    retry: string;
    readOnly: string;
    simulated: string;
    unknown: string;
  };
}

export const EXT_TRANSLATIONS: Record<AppLanguage, ExtTranslations> = {
  en: {
    brandTitle: 'CareSetu · Accessible Extension',
    extensionBadge: 'Isolated Extension (Default OFF in Core App)',
    defaultOffBanner:
      'Accessible Care Tools are currently OFF by default. Existing dashboards stay completely untouched. Activate locally in this extension or return to familiar controls at any time.',
    enableOptInBtn: 'Activate Accessible Care Tools (Local Extension)',
    returnToFamiliarBtn: 'Turn OFF & Return to Familiar Controls',
    nav: {
      myDay: 'My Day',
      familyToday: 'Family Today',
      commsBoard: 'Communication',
      accessibility: 'Accessibility & Practice',
      responseDetails: 'Response Details',
      recordsDevices: 'Care Records & Devices',
    },
    myDay: {
      heading: 'My Day',
      currentAction: 'Current Action Now',
      nextAction: 'Next Up',
      familyResponse: 'Latest Family Response',
      everydayHelpBtn: 'Ask Family for Everyday Help',
      emergencySosBtn: 'URGENT SOS EMERGENCY',
      noOpenTasks: 'All scheduled actions for right now are done.',
    },
    comms: {
      heading: 'Picture & Text Communication Board',
      subtitle: 'Tap or switch-scan one large tile to send a clear request to your family.',
      recipientLabel: 'Send request to',
      painLocationLabel: 'Where is the pain or discomfort?',
      speakPreviewBtn: 'Read Aloud Preview',
      correctLastBtn: 'Correct Last Ordinary Request',
      emergencyTileDesc: 'Opens the SOS workflow immediately without extra menus.',
    },
    practice: {
      heading: 'Accessibility Profiles & Practice Mode',
      receiveTitle: 'How you prefer to receive information',
      sendTitle: 'How you prefer to send requests',
      practiceBtn: 'Practise Tactile & Spoken Signals Together',
      saveProfileBtn: 'Save Accessibility Profile',
    },
    common: {
      loading: 'Loading...',
      offline: 'Offline — changes stay pending until server confirmation',
      stale: 'Stale data — last confirmed sync may be outdated',
      retry: 'Retry',
      readOnly: 'Read-only access',
      simulated: 'SIMULATED',
      unknown: 'Unknown (unrecorded)',
    },
  },
  hi: {
    brandTitle: 'CareSetu · सुगम देखभाल विस्तार',
    extensionBadge: 'पृथक विस्तार (मूल ऐप में डिफ़ॉल्ट बंद)',
    defaultOffBanner:
      'सुगम देखभाल उपकरण डिफ़ॉल्ट रूप से बंद हैं। पुराने डैशबोर्ड पूरी तरह सुरक्षित हैं। आप इन्हें यहाँ चालू कर सकते हैं या कभी भी वापस सामान्य मोड पर लौट सकते हैं।',
    enableOptInBtn: 'सुगम देखभाल उपकरण चालू करें',
    returnToFamiliarBtn: 'बंद करें और पुराने नियंत्रण पर लौटें',
    nav: {
      myDay: 'मेरा दिन',
      familyToday: 'परिवार आज',
      commsBoard: 'संवाद बोर्ड',
      accessibility: 'सुगम्यता और अभ्यास',
      responseDetails: 'प्रतिक्रिया विवरण',
      recordsDevices: 'रिकॉर्ड और उपकरण',
    },
    myDay: {
      heading: 'मेरा दिन',
      currentAction: 'अभी का कार्य',
      nextAction: 'अगला कार्य',
      familyResponse: 'परिवार की ताज़ा प्रतिक्रिया',
      everydayHelpBtn: 'दैनिक मदद के लिए परिवार को बताएं',
      emergencySosBtn: 'आपातकालीन SOS मदद',
      noOpenTasks: 'अभी के सभी निर्धारित कार्य पूरे हो चुके हैं।',
    },
    comms: {
      heading: 'चित्र और शब्द संवाद बोर्ड',
      subtitle: 'स्पष्ट संदेश भेजने के लिए किसी बड़े बटन को चुनें।',
      recipientLabel: 'संदेश किसे भेजें',
      painLocationLabel: 'दर्द या असुविधा कहाँ है?',
      speakPreviewBtn: 'बोलकर सुनें',
      correctLastBtn: 'पिछला सामान्य अनुरोध सुधारें',
      emergencyTileDesc: 'तुरंत SOS मदद प्रक्रिया शुरू करता है।',
    },
    practice: {
      heading: 'सुगम्यता प्रोफ़ाइल और अभ्यास मोड',
      receiveTitle: 'जानकारी कैसे प्राप्त करना चाहते हैं',
      sendTitle: 'संदेश कैसे भेजना चाहते हैं',
      practiceBtn: 'स्पर्श और आवाज़ संकेतों का अभ्यास करें',
      saveProfileBtn: 'सुगम्यता प्रोफ़ाइल सहेजें',
    },
    common: {
      loading: 'लोड हो रहा है...',
      offline: 'ऑफ़लाइन — सर्वर पुष्टि तक प्रतीक्षारत',
      stale: 'पुरानी जानकारी — अंतिम सिंक पुराना है',
      retry: 'पुनः प्रयास करें',
      readOnly: 'केवल देखने की अनुमति',
      simulated: 'सिमुलेटेड',
      unknown: 'अज्ञात (दर्ज नहीं)',
    },
  },
  mr: {
    brandTitle: 'CareSetu · सुलभ काळजी विस्तार',
    extensionBadge: 'स्वतंत्र विस्तार (मूळ ॲपमध्ये डीफॉल्ट बंद)',
    defaultOffBanner:
      'सुलभ काळजी साधने डीफॉल्ट बंद आहेत. मूळ स्क्रीन पूर्णपणे सुरक्षित आहेत. तुम्ही येथे ती सुरू करू शकता किंवा केव्हाही नेहमीच्या स्क्रीनवर परत जाऊ शकता.',
    enableOptInBtn: 'सुलभ काळजी साधने सुरू करा',
    returnToFamiliarBtn: 'बंद करा आणि नेहमीच्या नियंत्रणावर परत या',
    nav: {
      myDay: 'माझा दिवस',
      familyToday: 'कुटुंब आज',
      commsBoard: 'संवाद फलक',
      accessibility: 'सुलभता व सराव',
      responseDetails: 'प्रतिसाद तपशील',
      recordsDevices: 'नोंदी व उपकरणे',
    },
    myDay: {
      heading: 'माझा दिवस',
      currentAction: 'आत्ताचे काम',
      nextAction: 'पुढील काम',
      familyResponse: 'कुटुंबाचा ताजा प्रतिसाद',
      everydayHelpBtn: 'रोजच्या मदतीसाठी कुटुंबाला कळवा',
      emergencySosBtn: 'तातडीची SOS मदत',
      noOpenTasks: 'आत्ताची सर्व नियोजित कामे पूर्ण झाली आहेत.',
    },
    comms: {
      heading: 'चित्र व मजकूर संवाद फलक',
      subtitle: 'स्पष्ट विनंती पाठवण्यासाठी मोठ्या बटनावर दाबा.',
      recipientLabel: 'विनंती कोणाला पाठवावी',
      painLocationLabel: 'वेदना किंवा त्रास कोठे आहे?',
      speakPreviewBtn: 'बोलून ऐका',
      correctLastBtn: 'शेवटची सामान्य विनंती सुधारा',
      emergencyTileDesc: 'थेट तातडीची SOS प्रक्रिया सुरू करते.',
    },
    practice: {
      heading: 'सुलभता प्रोफाइल आणि सराव मोड',
      receiveTitle: 'माहिती कशी मिळवायची',
      sendTitle: 'विनंती कशी पाठवायची',
      practiceBtn: 'स्पर्श आणि आवाज संकेतांचा सराव करा',
      saveProfileBtn: 'सुलभता प्रोफाइल जतन करा',
    },
    common: {
      loading: 'लोड होत आहे...',
      offline: 'ऑफलाइन — सर्व्हर पुष्टी होईपर्यंत प्रलंबित',
      stale: 'जुनी माहिती — शेवटचा सिंक जुना असू शकतो',
      retry: 'पुन्हा प्रयत्न करा',
      readOnly: 'फक्त पाहण्याची परवानगी',
      simulated: 'सिम्युलेटेड',
      unknown: 'अज्ञात (नोंद नाही)',
    },
  },
};

export const LANGUAGE_LOCALE: Record<AppLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};
