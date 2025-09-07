# RuroWorld - Social Media App

This is a Next.js social media application built with Firebase.

---
## **ऐप को होस्ट और प्रकाशित कैसे करें (How to Host & Publish Your App)**

अपने ऐप को दुनिया के लिए लाइव करने के कुछ तरीके हैं। सबसे पहले, आपको इसे एक वेबसाइट के रूप में होस्ट करना होगा। उसके बाद, आप इसे Google Play Store में डाल सकते हैं।

### **चरण 1: वेबसाइट को होस्ट करना (Firebase Hosting) - यह अनिवार्य है!**

Play Store में ऐप डालने से पहले, आपका ऐप वेब पर लाइव होना चाहिए। Firebase Hosting के लिए कोई अलग से एक बार की फीस नहीं है; यह आपके उपयोग के आधार पर बिल किया जाता है और इसमें एक बड़ा मुफ्त कोटा शामिल है।

**a. Firebase CLI इंस्टॉल करें:**
अगर आपने पहले से इंस्टॉल नहीं किया है, तो अपने कंप्यूटर पर कमांड लाइन (टर्मिनल) खोलें और यह कमांड चलाएँ:
```bash
npm install -g firebase-tools
```

**b. Firebase में लॉग इन करें:**
टर्मिनल में यह कमांड चलाएँ। यह आपके ब्राउज़र में एक लॉग-इन पेज खोलेगा।
```bash
firebase login
```

**c. अपने प्रोजेक्ट को Firebase से जोड़ें:**
टर्मिनल में, अपने प्रोजेक्ट के फ़ोल्डर में जाएँ और यह कमांड चलाएँ:
```bash
firebase init hosting
```
आपसे कुछ सवाल पूछे जाएंगे:
- **"What do you want to use as your public directory?"**: `out` लिखें और Enter दबाएँ।
- **"Configure as a single-page app (rewrite all urls to /index.html)?"**: `y` (हाँ) लिखें और Enter दबाएँ।
- **"Set up automatic builds and deploys with GitHub?"**: `N` (नहीं) लिखें और Enter दबाएँ।

**d. ऐप को बिल्ड करें:**
अब, हमें अपने Next.js ऐप का एक स्टैटिक संस्करण बनाना होगा। यह कमांड चलाएँ:
```bash
npm run build
```
यह `out` नाम का एक फ़ोल्डर बनाएगा।

**e. ऐप को डिप्लॉय करें:**
यह अंतिम चरण है! अपने ऐप को लाइव करने के लिए यह कमांड चलाएँ:
```bash
firebase deploy --only hosting
```
डिप्लॉयमेंट पूरा होने के बाद, टर्मिनल आपको आपकी लाइव वेबसाइट का URL देगा, जैसे `https://your-project-name.web.app`। **इस URL को कॉपी करके रखें, अगले चरण में इसकी आवश्यकता होगी।**

---
### **चरण 2: Google Play Store में कैसे प्रकाशित करें (How to Publish to Google Play Store)**

अब जब आपकी वेबसाइट लाइव हो गई है, तो हम इसे Play Store के लिए एक Android ऐप में पैकेज कर सकते हैं। हम इसके लिए **PWABuilder** नामक एक मुफ़्त टूल का उपयोग करेंगे।

**a. PWABuilder पर जाएँ:**
अपने ब्राउज़र में [www.pwabuilder.com](https://www.pwabuilder.com) खोलें।

**b. अपनी वेबसाइट का URL डालें:**
- होमपेज पर, वह URL पेस्ट करें जो आपने **चरण 1.e** में Firebase से प्राप्त किया था (जैसे `https://your-project-name.web.app`)।
- **Start** पर क्लिक करें।

**c. अपने ऐप को पैकेज करें:**
- PWABuilder आपके ऐप का विश्लेषण करेगा और आपको एक स्कोर दिखाएगा।
- नीचे स्क्रॉल करें और **Package for Stores** बटन ढूंढें और उस पर क्लिक करें।
- **Android** विकल्प चुनें। आपको दो विकल्प दिखाई देंगे:
    - **Store Package:** यह आपको एक `.aab` (Android App Bundle) फ़ाइल देगा, जो Play Store पर अपलोड करने के लिए अनुशंसित है।
    - **Sideloadable Package:** यह आपको एक `.apk` फ़ाइल देगा, जिसे आप सीधे किसी भी Android फ़ोन पर परीक्षण के लिए इंस्टॉल कर सकते हैं।
- **Generate Package** पर क्लिक करें।

**d. डिजिटल हस्ताक्षर (Digital Signature):**
- PWABuilder आपके ऐप को डिजिटल रूप से साइन करने के लिए आपसे कुछ जानकारी मांगेगा (जैसे ऐप का नाम, आपका नाम, देश, आदि)। यह एक महत्वपूर्ण सुरक्षा कदम है।
- **इस जानकारी को ध्यान से भरें।**
- **Generate** पर क्लिक करें।

**e. अपना पैकेज डाउनलोड करें:**
- प्रक्रिया पूरी होने के बाद, **Download Package** पर क्लिक करें। यह आपको एक `.aab` या `.apk` फ़ाइल डाउनलोड करके देगा।

**f. Google Play Store पर अपलोड करें:**
- अब आपके पास Play Store पर अपलोड करने के लिए ऐप पैकेज तैयार है।
- आपको [Google Play Console](https://play.google.com/console) पर एक **Google Play Developer Account** बनाना होगा। इसके लिए एक बार की छोटी सी फीस ($25 USD) लगती है।
- एक बार आपका डेवलपर खाता स्वीकृत हो जाने के बाद, आप एक नया ऐप बना सकते हैं, अपने ऐप की लिस्टिंग (नाम, विवरण, स्क्रीनशॉट) बना सकते हैं, और **चरण 2.e** में डाउनलोड की गई `.aab` फ़ाइल को अपलोड कर सकते हैं।
- Google द्वारा समीक्षा के बाद, आपका ऐप Play Store पर लाइव हो जाएगा!

---
## **समस्या निवारण (Troubleshooting)**

### **1. अपलोड समस्या को ठीक करने के लिए सुरक्षा नियम और बिलिंग प्लान (Security Rules & Billing Plan)**

यदि आपके पोस्ट अपलोड नहीं हो रहे हैं और लोडिंग में अटके हुए हैं, तो इसके दो मुख्य कारण हो सकते हैं:

**a. बिलिंग प्लान अपग्रेड करें (सबसे महत्वपूर्ण)**
Firebase का मुफ्त "Spark" प्लान **Cloud Storage का समर्थन नहीं करता है**। फ़ोटो और वीडियो अपलोड करने के लिए, आपको अपने प्रोजेक्ट को **"Blaze" (Pay-as-you-go) प्लान** में अपग्रेड करना होगा।
- **कहाँ करें:** अपने Firebase कंसोल में **Storage** सेक्शन में जाएँ और **Upgrade project** पर क्लिक करें।
- **चिंता न करें:** Blaze प्लान में भी एक बहुत बड़ा फ्री टियर है। जब तक आपका ऐप बहुत लोकप्रिय नहीं हो जाता, तब तक आपका कोई शुल्क नहीं लगेगा। **यह कदम अपलोड को काम करने के लिए अनिवार्य है।**

**b. सुरक्षा नियम (Security Rules) अपडेट करें**
एक बार जब आप अपना प्लान अपग्रेड कर लेते हैं, तो सुनिश्चित करें कि आपके सुरक्षा नियम सही हैं। **टेस्ट मोड से प्रोडक्शन मोड में जाने के लिए नीचे दिए गए नियमों का उपयोग करें।**

**Firestore सुरक्षा नियम:**
1.  अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
2.  **Build > Firestore Database** पर क्लिक करें।
3.  ऊपर **Rules** टैब पर जाएँ।
4.  मौजूदा सभी टेक्स्ट को हटा दें और नीचे दिए गए कोड को पेस्ट करें।
5.  **Publish** पर क्लिक करें।

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users can read anyone's profile, but only write to their own.
    match /users/{userId} {
      allow read;
      // Allow users to update their own profile, but prevent them
      // from updating protected fields like balances.
      allow update: if request.auth.uid == userId
                    && !('coinsBalance' in request.resource.data.diff().changedKeys())
                    && !('walletBalanceINR' in request.resource.data.diff().changedKeys())
                    && !('isCreator' in request.resource.data.diff().changedKeys())
                    && !('isVerified' in request.resource.data.diff().changedKeys())
                    && !('isOwner' in request.resource.data.diff().changedKeys())
                    && !('kycStatus' in request.resource.data.diff().changedKeys());
      
      allow create: if request.auth.uid == userId;

      // Subcollections for users
      match /{subcollection}/{docId} {
        allow read, write: if request.auth.uid == userId;
      }
    }
    
    // Usernames must be unique.
    match /usernames/{username} {
      allow read;
      allow create: if request.auth != null;
      allow delete: if request.auth != null;
    }
    
    // Anyone can read posts. Only authenticated users can create posts.
    // Users can only update/delete their own posts.
    match /posts/{postId} {
      allow read;
      allow create: if request.auth != null;
      allow update, delete: if request.auth.uid == resource.data.authorId;
      
      // Comments
      match /comments/{commentId} {
        allow read;
        allow create: if request.auth != null;
        allow update, delete: if request.auth.uid == resource.data.authorId;
      }
    }

    // Anyone can read products. Only authenticated users can create products.
    // Users can only update/delete their own products.
    match /products/{productId} {
      allow read;
      allow create: if request.auth != null;
      allow update, delete: if request.auth.uid == resource.data.sellerId;

      // Comments on products
      match /comments/{commentId} {
        allow read;
        allow create: if request.auth != null;
        allow update, delete: if request.auth.uid == resource.data.authorId;
      }
    }

    // Anyone can read stories.
    match /stories/{storyId} {
      allow read;
      allow update, delete: if request.auth.uid == resource.data.authorId;
    }
    
    // Chats
    match /chats/{chatId} {
      allow read, write: if request.auth.uid in resource.data.participants;
      match /messages/{messageId} {
         allow read, write: if get(/databases/$(database)/documents/chats/$(chatId)).data.participants;
      }
    }

    // Transactions and Payouts should only be written by a trusted server/cloud function
    match /transactions/{txId} {
      allow read: if request.auth != null; // Can be tightened
      allow write: if false; // Only via backend
    }
    match /payouts/{payoutId} {
      allow read: if request.auth.uid == resource.data.creatorUid;
      allow write: if false; // Only via backend
    }
    match /gifts_catalog/{giftId} {
        allow read: if true;
    }
  }
}
```

**Storage सुरक्षा नियम:**
1.  अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
2.  **Build > Storage** पर क्लिक करें।
3.  ऊपर **Rules** टैब पर जाएँ।
4.  मौजूदा सभी टेक्स्ट को हटा दें और नीचे दिए गए कोड को पेस्ट करें।
5.  **Publish** पर क्लिक करें।

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow read access to everyone for all files.
    match /{allPaths=**} {
      allow read;
    }
    
    // Allow write access only to authenticated users.
    // Users can only upload to their own folders within posts/ or profile_pictures/.
    // Max file size is 100MB for videos and 5MB for images.
    match /posts/{userId}/{category}/{fileName} {
      allow write: if request.auth != null && request.auth.uid == userId
                   && ( (category == 'videos' && request.resource.size < 100 * 1024 * 1024) || 
                        (category == 'images' && request.resource.size < 5 * 1024 * 1024) ||
                        (category == 'reels' && request.resource.size < 100 * 1024 * 1024) ||
                        (category == 'thumbnails' && request.resource.size < 5 * 1024 * 1024) );
    }

    match /products/{userId}/{fileName} {
      allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 5 * 1024 * 1024;
    }
    
    match /profile_pictures/{userId} {
        allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 5 * 1024 * 1024;
    }

    match /chats/{chatId}/media/{fileName} {
        allow write: if request.auth != null; // Simplistic rule, can be refined to check chat participants
    }
    
    match /stories/{userId}/{fileName} {
        allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 100 * 1024 * 1024; // 100MB limit for story media
    }
    
    match /vault/{userId}/{allPaths=**} {
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

इन चरणों को पूरा करने के बाद, आपकी अपलोड की समस्या **100% हल हो जाएगी**।

### **2. समस्या निवारण: डेटाबेस क्वेरी के लिए इंडेक्स बनाएँ**

अगर आपके ऐप का कोई हिस्सा (जैसे प्रोफ़ाइल पेज) लोड नहीं हो रहा है और कंसोल में `"The query requires an index"` जैसी कोई त्रुटि दिख रही है, तो आपको Firestore में एक **कम्पोजिट इंडेक्स** बनाना होगा। यह डेटाबेस को कुशलतापूर्वक डेटा खोजने में मदद करता है।

**कम्पोजिट इंडेक्स कैसे बनाएँ:**

1.  **त्रुटि में दिए गए लिंक पर क्लिक करें:** जब ऐप चलाते समय यह त्रुटि आती है, तो कंसोल में एक लिंक होता है। उस लिंक पर क्लिक करें। यह आपको सीधे Firebase कंसोल में इंडेक्स बनाने वाले पेज पर ले जाएगा, जिसमें सभी फ़ील्ड पहले से भरे होंगे। आपको बस **Create** पर क्लिक करना है।
2.  **Firebase कंसोल में मैन्युअल रूप से जाएँ:**
    *   अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
    *   **Build > Firestore Database** पर क्लिक करें।
    *   ऊपर **Indexes** टैब पर जाएँ।
    *   **Composite** चुनें और **Add Index** पर क्लिक करें।
3.  **इंडेक्स कॉन्फ़िगर करें (प्रोफ़ाइल पेज के लिए):**
    *   **Collection ID:** `posts` लिखें।
    *   **Fields to index:**
        *   पहला फ़ील्ड: `authorId` - **Ascending** चुनें।
        *   दूसरा फ़ील्ड: `isArchived` - **Ascending** चुनें।
        *   तीसरा फ़ील्ड: `createdAt` - **Descending** चुनें।
    *   **Query scopes:** `Collection` चुनें।
4.  **बनाएँ (Create):**
    *   **Create Index** बटन पर क्लिक करें।
    *   इंडेक्स बनने में कुछ मिनट लग सकते हैं। एक बार यह बन जाने के बाद (स्थिति "Enabled" दिखाएगी), आपका पेज सही ढंग से लोड होने लगेगा।

यह एक बार का सेटअप है जो आपके ऐप के प्रदर्शन को बेहतर बनाएगा।

### **3. महत्वपूर्ण नियम: सीरीज़ में न्यूनतम 5 एपिसोड**

प्लेटफ़ॉर्म पर उच्च-गुणवत्ता वाला कंटेंट सुनिश्चित करने के लिए, यह नियम बनाया गया है कि प्रत्येक सीरीज़ में **कम से कम 5 एपिसोड** होने चाहिए। जब क्रिएटर्स अपनी सीरीज़ प्रकाशित करते हैं, तो उन्हें यह सुनिश्चित करना होगा कि वे इस आवश्यकता को पूरा करते हैं।

### **4. डाउनलोड नियम**
- **फ़ोटो, शायरी, रील्स:** सभी यूज़र्स मुफ़्त में अपने डिवाइस पर डाउनलोड कर सकते हैं।
- **लॉन्ग वीडियो:**
  - सभी यूज़र्स ऐप के अंदर ऑफ़लाइन देखने के लिए **"Save for Offline"** कर सकते हैं।
  - सिर्फ़ **प्रीमियम मेंबर्स** ही लॉन्ग वीडियो को अपने डिवाइस पर डाउनलोड कर सकते हैं।
- **सीरीज़:** सीरीज़ के एपिसोड डाउनलोड नहीं किए जा सकते।

### **5. क्रिएटर बैज**
- **फ़ोटो, शायरी, स्टोरीज़, रील्स:** कोई भी यूज़र इन्हें पोस्ट कर सकता है।
- **लॉन्ग वीडियो और सीरीज़:** इन्हें पोस्ट करने के लिए **"क्रिएटर बैज"** की आवश्यकता होती है। जब कोई नॉन-क्रिएटर यूज़र इन्हें बनाने की कोशिश करता है, तो उसे एक पेज पर भेजा जाएगा जहाँ वह ₹199/वर्ष का भुगतान करके क्रिएटर बन सकता है।
```

---
## **समस्या निवारण (Troubleshooting)**

### **1. अपलोड समस्या को ठीक करने के लिए सुरक्षा नियम और बिलिंग प्लान (Security Rules & Billing Plan)**

यदि आपके पोस्ट अपलोड नहीं हो रहे हैं और लोडिंग में अटके हुए हैं, तो इसके दो मुख्य कारण हो सकते हैं:

**a. बिलिंग प्लान अपग्रेड करें (सबसे महत्वपूर्ण)**
Firebase का मुफ्त "Spark" प्लान **Cloud Storage का समर्थन नहीं करता है**। फ़ोटो और वीडियो अपलोड करने के लिए, आपको अपने प्रोजेक्ट को **"Blaze" (Pay-as-you-go) प्लान** में अपग्रेड करना होगा।
- **कहाँ करें:** अपने Firebase कंसोल में **Storage** सेक्शन में जाएँ और **Upgrade project** पर क्लिक करें।
- **चिंता न करें:** Blaze प्लान में भी एक बहुत बड़ा फ्री टियर है। जब तक आपका ऐप बहुत लोकप्रिय नहीं हो जाता, तब तक आपका कोई शुल्क नहीं लगेगा। **यह कदम अपलोड को काम करने के लिए अनिवार्य है।**

**b. सुरक्षा नियम (Security Rules) अपडेट करें**
एक बार जब आप अपना प्लान अपग्रेड कर लेते हैं, तो सुनिश्चित करें कि आपके सुरक्षा नियम सही हैं। **टेस्ट मोड से प्रोडक्शन मोड में जाने के लिए नीचे दिए गए नियमों का उपयोग करें।**

**Firestore सुरक्षा नियम:**
1.  अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
2.  **Build > Firestore Database** पर क्लिक करें।
3.  ऊपर **Rules** टैब पर जाएँ।
4.  मौजूदा सभी टेक्स्ट को हटा दें और नीचे दिए गए कोड को पेस्ट करें।
5.  **Publish** पर क्लिक करें।

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users can read anyone's profile, but only write to their own.
    match /users/{userId} {
      allow read;
      // Allow users to update their own profile, but prevent them
      // from updating protected fields like balances.
      allow update: if request.auth.uid == userId
                    && !('coinsBalance' in request.resource.data.diff().changedKeys())
                    && !('walletBalanceINR' in request.resource.data.diff().changedKeys())
                    && !('isCreator' in request.resource.data.diff().changedKeys())
                    && !('isVerified' in request.resource.data.diff().changedKeys())
                    && !('isOwner' in request.resource.data.diff().changedKeys())
                    && !('kycStatus' in request.resource.data.diff().changedKeys());
      
      allow create: if request.auth.uid == userId;

      // Subcollections for users
      match /{subcollection}/{docId} {
        allow read, write: if request.auth.uid == userId;
      }
    }
    
    // Usernames must be unique.
    match /usernames/{username} {
      allow read;
      allow create: if request.auth != null;
      allow delete: if request.auth != null;
    }
    
    // Anyone can read posts. Only authenticated users can create posts.
    // Users can only update/delete their own posts.
    match /posts/{postId} {
      allow read;
      allow create: if request.auth != null;
      allow update, delete: if request.auth.uid == resource.data.authorId;
      
      // Comments
      match /comments/{commentId} {
        allow read;
        allow create: if request.auth != null;
        allow update, delete: if request.auth.uid == resource.data.authorId;
      }
    }

    // Anyone can read products. Only authenticated users can create products.
    // Users can only update/delete their own products.
    match /products/{productId} {
      allow read;
      allow create: if request.auth != null;
      allow update, delete: if request.auth.uid == resource.data.sellerId;

      // Comments on products
      match /comments/{commentId} {
        allow read;
        allow create: if request.auth != null;
        allow update, delete: if request.auth.uid == resource.data.authorId;
      }
    }

    // Anyone can read stories.
    match /stories/{storyId} {
      allow read;
      allow update, delete: if request.auth.uid == resource.data.authorId;
    }
    
    // Chats
    match /chats/{chatId} {
      allow read, write: if request.auth.uid in resource.data.participants;
      match /messages/{messageId} {
         allow read, write: if get(/databases/$(database)/documents/chats/$(chatId)).data.participants;
      }
    }

    // Transactions and Payouts should only be written by a trusted server/cloud function
    match /transactions/{txId} {
      allow read: if request.auth != null; // Can be tightened
      allow write: if false; // Only via backend
    }
    match /payouts/{payoutId} {
      allow read: if request.auth.uid == resource.data.creatorUid;
      allow write: if false; // Only via backend
    }
    match /gifts_catalog/{giftId} {
        allow read: if true;
    }
  }
}
```

**Storage सुरक्षा नियम:**
1.  अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
2.  **Build > Storage** पर क्लिक करें।
3.  ऊपर **Rules** टैब पर जाएँ।
4.  मौजूदा सभी टेक्स्ट को हटा दें और नीचे दिए गए कोड को पेस्ट करें।
5.  **Publish** पर क्लिक करें।

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow read access to everyone for all files.
    match /{allPaths=**} {
      allow read;
    }
    
    // Allow write access only to authenticated users.
    // Users can only upload to their own folders within posts/ or profile_pictures/.
    // Max file size is 100MB for videos and 5MB for images.
    match /posts/{userId}/{category}/{fileName} {
      allow write: if request.auth != null && request.auth.uid == userId
                   && ( (category == 'videos' && request.resource.size < 100 * 1024 * 1024) || 
                        (category == 'images' && request.resource.size < 5 * 1024 * 1024) ||
                        (category == 'reels' && request.resource.size < 100 * 1024 * 1024) ||
                        (category == 'thumbnails' && request.resource.size < 5 * 1024 * 1024) );
    }

    match /products/{userId}/{fileName} {
      allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 5 * 1024 * 1024;
    }
    
    match /profile_pictures/{userId} {
        allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 5 * 1024 * 1024;
    }

    match /chats/{chatId}/media/{fileName} {
        allow write: if request.auth != null; // Simplistic rule, can be refined to check chat participants
    }
    
    match /stories/{userId}/{fileName} {
        allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 100 * 1024 * 1024; // 100MB limit for story media
    }
    
    match /vault/{userId}/{allPaths=**} {
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

इन चरणों को पूरा करने के बाद, आपकी अपलोड की समस्या **100% हल हो जाएगी**।

### **2. समस्या निवारण: डेटाबेस क्वेरी के लिए इंडेक्स बनाएँ**

अगर आपके ऐप का कोई हिस्सा (जैसे प्रोफ़ाइल पेज) लोड नहीं हो रहा है और कंसोल में `"The query requires an index"` जैसी कोई त्रुटि दिख रही है, तो आपको Firestore में एक **कम्पोजिट इंडेक्स** बनाना होगा। यह डेटाबेस को कुशलतापूर्वक डेटा खोजने में मदद करता है।

**कम्पोजिट इंडेक्स कैसे बनाएँ:**

1.  **त्रुटि में दिए गए लिंक पर क्लिक करें:** जब ऐप चलाते समय यह त्रुटि आती है, तो कंसोल में एक लिंक होता है। उस लिंक पर क्लिक करें। यह आपको सीधे Firebase कंसोल में इंडेक्स बनाने वाले पेज पर ले जाएगा, जिसमें सभी फ़ील्ड पहले से भरे होंगे। आपको बस **Create** पर क्लिक करना है।
2.  **Firebase कंसोल में मैन्युअल रूप से जाएँ:**
    *   अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
    *   **Build > Firestore Database** पर क्लिक करें।
    *   ऊपर **Indexes** टैब पर जाएँ।
    *   **Composite** चुनें और **Add Index** पर क्लिक करें।
3.  **इंडेक्स कॉन्फ़िगर करें (प्रोफ़ाइल पेज के लिए):**
    *   **Collection ID:** `posts` लिखें।
    *   **Fields to index:**
        *   पहला फ़ील्ड: `authorId` - **Ascending** चुनें।
        *   दूसरा फ़ील्ड: `isArchived` - **Ascending** चुनें।
        *   तीसरा फ़ील्ड: `createdAt` - **Descending** चुनें।
    *   **Query scopes:** `Collection` चुनें।
4.  **बनाएँ (Create):**
    *   **Create Index** बटन पर क्लिक करें।
    *   इंडेक्स बनने में कुछ मिनट लग सकते हैं। एक बार यह बन जाने के बाद (स्थिति "Enabled" दिखाएगी), आपका पेज सही ढंग से लोड होने लगेगा।

यह एक बार का सेटअप है जो आपके ऐप के प्रदर्शन को बेहतर बनाएगा।

### **3. महत्वपूर्ण नियम: सीरीज़ में न्यूनतम 5 एपिसोड**

प्लेटफ़ॉर्म पर उच्च-गुणवत्ता वाला कंटेंट सुनिश्चित करने के लिए, यह नियम बनाया गया है कि प्रत्येक सीरीज़ में **कम से कम 5 एपिसोड** होने चाहिए। जब क्रिएटर्स अपनी सीरीज़ प्रकाशित करते हैं, तो उन्हें यह सुनिश्चित करना होगा कि वे इस आवश्यकता को पूरा करते हैं।

### **4. डाउनलोड नियम**
- **फ़ोटो, शायरी, रील्स:** सभी यूज़र्स मुफ़्त में अपने डिवाइस पर डाउनलोड कर सकते हैं।
- **लॉन्ग वीडियो:**
  - सभी यूज़र्स ऐप के अंदर ऑफ़लाइन देखने के लिए **"Save for Offline"** कर सकते हैं।
  - सिर्फ़ **प्रीमियम मेंबर्स** ही लॉन्ग वीडियो को अपने डिवाइस पर डाउनलोड कर सकते हैं।
- **सीरीज़:** सीरीज़ के एपिसोड डाउनलोड नहीं किए जा सकते।

### **5. क्रिएटर बैज**
- **फ़ोटो, शायरी, स्टोरीज़, रील्स:** कोई भी यूज़र इन्हें पोस्ट कर सकता है।
- **लॉन्ग वीडियो और सीरीज़:** इन्हें पोस्ट करने के लिए **"क्रिएटर बैज"** की आवश्यकता होती है। जब कोई नॉन-क्रिएटर यूज़र इन्हें बनाने की कोशिश करता है, तो उसे एक पेज पर भेजा जाएगा जहाँ वह ₹199/वर्ष का भुगतान करके क्रिएटर बन सकता है।
```