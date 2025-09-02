# RuroWorld - Social Media App

This is a Next.js social media application built with Firebase.

---
## **ऐप को होस्ट और प्रकाशित कैसे करें (How to Host & Publish Your App)**

अपने ऐप को दुनिया के लिए लाइव करने के कुछ तरीके हैं। सबसे पहले, आपको इसे एक वेबसाइट के रूप में होस्ट करना होगा। उसके बाद, आप इसे Google Play Store में डाल सकते हैं।

### **चरण 1: वेबसाइट को होस्ट करना (Firebase Hosting) - यह अनिवार्य है!**

Play Store में ऐप डालने से पहले, आपका ऐप वेब पर लाइव होना चाहिए। इन चरणों का पालन करें:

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
## **महत्वपूर्ण: अपलोड समस्या को ठीक करने के लिए सुरक्षा नियम और बिलिंग प्लान (Security Rules & Billing Plan)**

यदि आपके पोस्ट अपलोड नहीं हो रहे हैं और लोडिंग में अटके हुए हैं, तो इसके दो मुख्य कारण हो सकते हैं:

### **1. बिलिंग प्लान अपग्रेड करें (सबसे महत्वपूर्ण)**
Firebase का मुफ्त "Spark" प्लान **Cloud Storage का समर्थन नहीं करता है**। फ़ोटो और वीडियो अपलोड करने के लिए, आपको अपने प्रोजेक्ट को **"Blaze" (Pay-as-you-go) प्लान** में अपग्रेड करना होगा।
- **कहाँ करें:** अपने Firebase कंसोल में **Storage** सेक्शन में जाएँ और **Upgrade project** पर क्लिक करें।
- **चिंता न करें:** Blaze प्लान में भी एक बहुत बड़ा फ्री टियर है। जब तक आपका ऐप बहुत लोकप्रिय नहीं हो जाता, तब तक आपका कोई शुल्क नहीं लगेगा। **यह कदम अपलोड को काम करने के लिए अनिवार्य है।**

### **2. सुरक्षा नियम (Security Rules) अपडेट करें**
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
         allow read, write: if request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.participants;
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
---
## **महत्वपूर्ण: डोमेन प्राधिकरण त्रुटि को ठीक करें (Fix for Domain Authorization Error)**

यदि आपको लॉग-इन करते समय `auth/unauthorized-domain` जैसी कोई त्रुटि मिलती है, तो इसका मतलब है कि आपके ऐप का होस्टिंग डोमेन Firebase में अधिकृत नहीं है। इसे ठीक करने के लिए:

### **1. अपने ऐप का URL कॉपी करें**
अपने ब्राउज़र के **एड्रेस बार (Address Bar)** से अपने ऐप का पूरा URL कॉपी करें। **यह वह टैब या विंडो है जिसमें आपका RuroWorld ऐप चल रहा है (लाइव प्रीव्यू), न कि यह स्टूडियो जहाँ आप मुझसे बात कर रहे हैं।**

यह कुछ ऐसा दिख सकता है:
- `your-app-name.web.app`
- `your-app-name.firebaseapp.com`
- `12345-abcde-....web.app`
- `6000-firebase-studio-....cloudworkstations.dev`

### **2. Firebase कंसोल में डोमेन जोड़ें**
1.  अपने [Firebase Console](https://console.firebase.google.com/) पर जाएँ।
2.  **Build > Authentication** पर क्लिक करें।
3.  ऊपर **Settings** टैब पर जाएँ।
4.  **Authorized domains** पर क्लिक करें।
5.  **Add domain** पर क्लिक करें और अपने ऐप का URL (जो आपने चरण 1 में कॉपी किया था) का केवल **डोमेन वाला हिस्सा** पेस्ट करें। (उदाहरण: `6000-firebase-studio-....cloudworkstations.dev`)
6.  **Add** पर क्लिक करें।

यह करने के बाद लॉग-इन की समस्या ठीक हो जाएगी और अपलोड भी सही से काम करेगा।


इन चरणों को पूरा करने के बाद, आपकी अपलोड की समस्या **100% हल हो जाएगी**।

      