import type { DialogueScene } from '../types';

export const DIALOGUE_SCENES: Record<string, DialogueScene> = {
  hemu_morning: {
    id: 'hemu_morning',
    title: {
      en: 'Chai Before the Cart',
      hi: 'ठेले से पहले की चाय',
      mr: 'गाडीपूर्वीचा चहा',
      hinglish: 'Thele se pehle Chai',
    },
    moodTheme: 'warm',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'hemu',
        mood: 'happy',
        text: {
          en: 'Arre hero, awake already? Sit for two minutes before I roll the cart out. Did you see how crisp yesterday’s puris turned out?',
          hi: 'अरे हीरो, आज जल्दी उठ गया? ठेला निकालने से पहले दो मिनट बैठ जा। कल की पूरियाँ कितनी कुरकुरी बनी थीं, देखा था?',
          mr: 'अरे हिरो, आज लवकर उठलास? गाडी काढायच्या आधी दोन मिनिटं बस. कालच्या पुऱ्या किती कुरकुरीत झाल्या होत्या, पाहिलंस का?',
          hinglish: 'Arre hero, aaj jaldi uth gaya? Thela nikalne se pehle do minute baith ja. Kal ki puriyan kitni crispy thi, dekha tha?',
        },
        choices: [
          {
            id: 'joke',
            tone: 'funny',
            text: {
              en: 'You guard that mint water recipe harder than my college syllabus.',
              hi: 'आप पुदीने के पानी का राज़ मेरे कॉलेज के सिलेबस से भी ज़्यादा छुपाकर रखते हो।',
              mr: 'तू पुदिन्याच्या पाण्याची रेसिपी माझ्या कॉलेजच्या अभ्यासक्रमापेक्षा जास्त लपवतोस.',
              hinglish: 'Aap pudina paani ka secret mere syllabus se zyada chhupa ke rakhte ho.',
            },
            effect: {
              relations: { hemu: { affection: 10, trust: 6, mood: 'teasing', addMemory: 'joked_mint_water' } },
              familyHarmony: 6,
            },
            nextNodeId: 'n_joke',
          },
          {
            id: 'help',
            tone: 'honest',
            text: {
              en: 'Give me the spice box, Baba. I can help you at the lane cart this afternoon.',
              hi: 'मसाले का डिब्बा दो पापा। आज दोपहर को मैं ठेले पर हाथ बँटा दूँगा।',
              mr: 'मसाल्याचा डबा दे बाबा. आज दुपारी मी गाडीवर मदत करतो.',
              hinglish: 'Masala dabba do papa. Dopahar ko main thele pe help karunga.',
            },
            effect: {
              relations: { hemu: { respect: 12, trust: 10, mood: 'proud', addMemory: 'offered_cart_help' } },
              familyHarmony: 8,
            },
            nextNodeId: 'n_help',
          },
          {
            id: 'quiet',
            tone: 'silent',
            text: {
              en: 'Just nod quietly and sip the chai.',
              hi: 'चुपचाप सिर हिलाकर चाय की चुस्की लो।',
              mr: 'शांतपणे मान हलवून चहा प्या.',
              hinglish: 'Chupchaap chai piyo aur sar hila do.',
            },
            effect: {
              relations: { hemu: { frustration: 3, mood: 'thoughtful' } },
            },
            nextNodeId: 'n_quiet',
          },
        ],
      },
      n_joke: {
        id: 'n_joke',
        speaker: 'hemu',
        mood: 'teasing',
        text: {
          en: 'Haha! One pinch of roasted jeera and a lot of stubbornness. Just like you — still figuring out the right mix, but it’ll taste good.',
          hi: 'हाहा! एक चुटकी भुना जीरा और थोड़ी ज़िद। बिल्कुल तेरी तरह — अभी सही अंदाज़ा ढूँढ रहा है, पर बनेगा बढ़िया।',
          mr: 'हाहा! थोडं भाजलेलं जिरं आणि थोडा हट्ट. अगदी तुझ्यासारखं — अजून योग्य गणित जुळतंय, पण चांगलंच होईल.',
          hinglish: 'Haha! Ek chutki jeera aur thoda zidd. Bilkul teri tarah — abhi mix set ho raha hai, mast banega.',
        },
        nextNodeId: null,
      },
      n_help: {
        id: 'n_help',
        speaker: 'hemu',
        mood: 'proud',
        text: {
          en: 'Come whenever you want — don’t treat it like a duty. And hey, keep tinkering with that blinking circuit board of yours too. Good hands shouldn’t sit idle.',
          hi: 'जब मन करे आ जाना — बोझ मत समझना। और सुन, अपने उस चमकते सर्किट बोर्ड पे भी काम करता रह। हुनर खाली नहीं बैठना चाहिए।',
          mr: 'कधीही ये — ओझं म्हणून नको. आणि हो, तुझ्या त्या सर्किट बोर्डवर पण काम करत राहा. चांगले हात रिकामे राहू नयेत.',
          hinglish: 'Jab mann ho aaja — duty mat samajh. Aur apne circuit board pe bhi kaam karta reh.',
        },
        nextNodeId: null,
      },
      n_quiet: {
        id: 'n_quiet',
        speaker: 'hemu',
        mood: 'calm',
        text: {
          en: 'Heavy head today? Okay, no lecture from me. Just eat something warm before Lata catches you.',
          hi: 'आज मन भारी है क्या? चल, मेरी तरफ़ से कोई भाषण नहीं। बस मम्मी के देखने से पहले कुछ गरम खा लेना।',
          mr: 'आज डोकं जड आहे का? ठीक आहे, माझं काही भाषण नाही. फक्त आईने बघण्याआधी काहीतरी गरम खाऊन घे.',
          hinglish: 'Mood off hai kya? Chal koi lecture nahi. Bas Mummy se pehle kuch kha lena.',
        },
        nextNodeId: null,
      },
    },
  },

  lata_morning: {
    id: 'lata_morning',
    title: {
      en: 'Kitchen Counter & Calls',
      hi: 'रसोई और सुबह के फ़ोन',
      mr: 'स्वयंपाकघर आणि सकाळचे फोन',
      hinglish: 'Kitchen aur Mummy ki baat',
    },
    moodTheme: 'warm',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'lata',
        mood: 'stressed',
        text: {
          en: 'Shru, don’t just stand there scrolling your phone. Water goes off after eight — fill the blue drum. Oh, and Ramesh Uncle called asking if you got any interview mail.',
          hi: 'श्रु, बस फ़ोन देखते मत खड़े रहो। आठ के बाद पानी चला जाएगा — नीला ड्रम भर देना। और हाँ, रमेश अंकल का फ़ोन आया था, पूछ रहे थे किसी इंटरव्यू का मेल आया क्या।',
          mr: 'श्रु, फक्त फोन बघत उभा राहू नकोस. आठ नंतर पाणी जाईल — निळा ड्रम भरून ठेव. आणि हो, रमेश काकांचा फोन आला होता, इंटरव्ह्यूचा मेल आला का विचारत होते.',
          hinglish: 'Shru, bas phone mat scroll kar. 8 baje paani chala jayega — blue drum bhar dena. Aur Ramesh Uncle puch rahe the interview mail aaya kya.',
        },
        choices: [
          {
            id: 'polite',
            tone: 'polite',
            text: {
              en: 'I’ll fill the drum right now, Aai. Did you take your tea yet?',
              hi: 'अभी भर देता हूँ मम्मी। आपने चाय पी ली क्या?',
              mr: 'आत्ताच भरतो आई. तू चहा घेतलास का?',
              hinglish: 'Abhi bhar deta hoon Mummy. Aapne chai pi li?',
            },
            effect: {
              relations: { lata: { affection: 12, respect: 8, frustration: -8, mood: 'happy', addMemory: 'helped_water_drum' } },
              familyHarmony: 10,
              energy: -5,
            },
            nextNodeId: 'n_soft',
          },
          {
            id: 'angry',
            tone: 'angry',
            text: {
              en: 'Why does Uncle keep tracking my inbox? I know I don’t have a job!',
              hi: 'अंकल मेरे इनबॉक्स का हिसाब क्यों रखते हैं? मुझे पता है मेरे पास नौकरी नहीं है!',
              mr: 'काका माझ्या इनबॉक्सचा हिशोब का ठेवतात? मला माहितीये माझ्याकडे नोकरी नाहीये!',
              hinglish: 'Uncle ko mere inbox ki itni kya padi hai? Mujhe pata hai job nahi hai!',
            },
            effect: {
              relations: { lata: { frustration: 16, affection: -5, mood: 'emotional', addMemory: 'snapped_at_lata' } },
              familyHarmony: -10,
              shruMood: 'annoyed',
            },
            nextNodeId: 'n_hurt',
          },
          {
            id: 'deflect',
            tone: 'deflect',
            text: {
              en: 'Tell Uncle I’m testing an ESP32 sensor today — sounds way fancier.',
              hi: 'अंकल को बोल देना मैं आज ESP32 सेंसर टेस्ट कर रहा हूँ — सुनने में भारी लगेगा।',
              mr: 'काकांना सांग मी आज ESP32 सेन्सर तपासतोय — ऐकायला भारी वाटेल.',
              hinglish: 'Uncle ko bolna ESP32 sensor pe kaam kar raha hoon — fancy lagta hai.',
            },
            effect: {
              relations: { lata: { affection: 5, mood: 'teasing' } },
              iotProgress: 5,
            },
            nextNodeId: 'n_smile',
          },
        ],
      },
      n_soft: {
        id: 'n_soft',
        speaker: 'lata',
        mood: 'happy',
        text: {
          en: 'Not yet… thank you, beta. Sometimes I snap because I get tired of answering everyone’s questions. I know you’re trying.',
          hi: 'अभी नहीं… शुक्रिया बेटा। कभी-कभी सबके सवालों का जवाब देते थक जाती हूँ तो गुस्सा निकल जाता है। मुझे पता है तू कोशिश कर रहा है।',
          mr: 'अजून नाही… बरं वाटलं रे. कधी कधी सगळ्यांच्या प्रश्नांना उत्तर देऊन थकते म्हणून चिडते. मला माहितीये तू प्रयत्न करतोयस.',
          hinglish: 'Abhi nahi… thank you beta. Kabhi kabhi sabko jawab dete thak jaati hoon. Mujhe pata hai tu try kar raha hai.',
        },
        nextNodeId: null,
      },
      n_hurt: {
        id: 'n_hurt',
        speaker: 'lata',
        mood: 'emotional',
        text: {
          en: 'Don’t shout at me, Shru. I’m not Ramesh. I’m the one standing here defending you every single week.',
          hi: 'मुझपर मत चिल्ला श्रु। मैं रमेश नहीं हूँ। हर हफ़्ते तेरा पक्ष लेकर मैं ही खड़ी होती हूँ।',
          mr: 'माझ्यावर ओरडू नकोस श्रु. मी रमेश नाहीये. दर आठवड्याला तुझी बाजू मीच घेते.',
          hinglish: 'Mujhpe mat chilla Shru. Har hafte sabke saamne teri side main hi leti hoon.',
        },
        nextNodeId: null,
      },
      n_smile: {
        id: 'n_smile',
        speaker: 'lata',
        mood: 'calm',
        text: {
          en: 'He won’t understand half of those letters, so fine — he’ll stop asking for ten days. Now go drink your tea before it gets cold.',
          hi: 'उसे इसमें से आधा भी समझ नहीं आएगा, तो ठीक है — दस दिन शांत रहेगा। अब चाय पी ले, ठंडी हो रही है।',
          mr: 'त्यांना यातलं अर्धंही कळणार नाही, त्यामुळे दहा दिवस तरी गप्प बसतील. आता चहा पी, गार होईल.',
          hinglish: 'Unko half words bhi samajh nahi aayenge, 10 din shaanti! Ab chai pi le.',
        },
        nextNodeId: null,
      },
    },
  },

  ramesh_taunt: {
    id: 'ramesh_taunt',
    title: {
      en: "Ramesh Uncle's Visit",
      hi: 'रमेश अंकल की मुलाक़ात',
      mr: 'रमेश काकांची भेट',
      hinglish: 'Ramesh Uncle ka Visit',
    },
    moodTheme: 'tense',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'ramesh',
        mood: 'teasing',
        text: {
          en: 'Arre Shru, beta — any update on the job? Sharma ji’s son already shifted to Bangalore last month. Good package too!',
          hi: 'अरे श्रु, बेटा, जॉब का कुछ हुआ? शर्मा जी का बेटा तो पिछले महीने ही बैंगलोर शिफ्ट हो गया। पैकेज भी बढ़िया मिला!',
          mr: 'अरे श्रु, बाळा, नोकरीचं काही झालं का? शर्मांचा मुलगा तर मागच्या महिन्यातच बंगळुरूला गेला. पगारही छान आहे म्हणे!',
          hinglish: 'Arre Shru, beta, job ka kuch hua? Sharma ji ka beta toh Bangalore shift ho gaya. Package bhi mast hai!',
        },
        nextNodeId: 'n2',
      },
      n2: {
        id: 'n2',
        speaker: 'ramesh',
        mood: 'annoyed',
        text: {
          en: 'These days everyone carries a degree. You have to do something extra, otherwise six months quietly turns into two years.',
          hi: 'आजकल डिग्री तो सबके पास है। कुछ अलग भी करना पड़ता है, वरना छह महीने दो साल बनते देर नहीं लगती।',
          mr: 'आजकाल डिग्री तर सगळ्यांकडे असते. काहीतरी वेगळं करावं लागतं, नाहीतर सहा महिने कधी दोन वर्षं होतील कळणार नाही.',
          hinglish: 'Aajkal degree toh sabke paas hai. Kuch alag bhi karna padta hai, warna 6 mahine kab 2 saal ban jaate hain pata nahi chalta.',
        },
        choices: [
          {
            id: 'polite',
            tone: 'polite',
            text: {
              en: 'I’m still trying, Uncle. Sending applications and improving my IoT projects.',
              hi: 'अभी कोशिश कर रहा हूँ, अंकल। आवेदन भेज रहा हूँ और अपने IoT प्रोजेक्ट बेहतर बना रहा हूँ।',
              mr: 'प्रयत्न सुरू आहेत काका. अर्ज करतोय आणि माझे IoT प्रोजेक्ट्स सुधारतोय.',
              hinglish: 'Abhi try kar raha hoon, uncle. IoT projects aur apply dono chal raha hai.',
            },
            effect: {
              relations: {
                ramesh: { respect: 10, frustration: -5, mood: 'calm', addMemory: 'shru_stayed_polite' },
                lata: { affection: 10, respect: 8, mood: 'proud', addMemory: 'handled_uncle_calmly' },
              },
              familyHarmony: 8,
            },
            nextNodeId: 'n_lata_defend',
          },
          {
            id: 'funny',
            tone: 'funny',
            text: {
              en: 'Bangalore traffic would ruin my pani puri schedule anyway, Uncle!',
              hi: 'बैंगलोर के ट्रैफ़िक में मेरा पानी पूरी का टाइम बिगड़ जाता, अंकल!',
              mr: 'बंगळुरूच्या ट्रॅफिकमध्ये माझं पाणीपुरीचं वेळापत्रक बिघडलं असतं काका!',
              hinglish: 'Bangalore ke traffic mein mera pani puri schedule bigad jata uncle!',
            },
            effect: {
              relations: {
                ramesh: { affection: 6, mood: 'teasing', addMemory: 'shru_joked_bangalore' },
                hemu: { affection: 10, mood: 'happy' },
              },
              socialScore: 8,
            },
            nextNodeId: 'n_funny_resp',
          },
          {
            id: 'sarcastic',
            tone: 'sarcastic',
            text: {
              en: 'Should I also print Sharma ji’s offer letter and hang it near our TV?',
              hi: 'क्या शर्मा जी का ऑफर लेटर प्रिंट करके हमारे टीवी के पास लगा दूँ?',
              mr: 'शर्मांच्या मुलाचं ऑफर लेटर प्रिंट करून आमच्या टीव्हीजवळ लावू का?',
              hinglish: 'Sharma ji ka offer letter print karke TV ke paas laga doon kya?',
            },
            effect: {
              relations: {
                ramesh: { frustration: 18, respect: -10, mood: 'annoyed', addMemory: 'shru_sarcastic_taunt' },
                riyu: { affection: 12, mood: 'teasing', addMemory: 'laughed_at_uncle_roast' },
                lata: { frustration: 8, mood: 'embarrassed' },
              },
              familyHarmony: -6,
              socialScore: 5,
            },
            nextNodeId: 'n_sarcastic_resp',
          },
          {
            id: 'angry',
            tone: 'angry',
            text: {
              en: 'You come here once a month just to remind me what I don’t have. Please stop.',
              hi: 'आप महीने में एक बार बस यही याद दिलाने आते हैं कि मेरे पास क्या नहीं है। बस कीजिए।',
              mr: 'तुम्ही महिन्यातून एकदा माझ्याकडे काय नाही हे सांगायलाच येता का? पुरे झालं आता.',
              hinglish: 'Aap mahine mein ek baar bas yahi yaad dilane aate ho? Please stop.',
            },
            effect: {
              relations: {
                ramesh: { frustration: 26, respect: -15, mood: 'annoyed', addMemory: 'shru_snapped_at_uncle' },
                lata: { frustration: 12, mood: 'stressed' },
                hemu: { respect: 5, mood: 'thoughtful', addMemory: 'stood_up_harshly' },
              },
              familyHarmony: -12,
              shruMood: 'annoyed',
            },
            nextNodeId: 'n_angry_resp',
          },
          {
            id: 'silent',
            tone: 'silent',
            text: {
              en: 'Look down at your cup and say nothing.',
              hi: 'कप की ओर देखकर चुप रह जाओ।',
              mr: 'कपकडे बघत शांत राहा.',
              hinglish: 'Cup ki taraf dekho aur kuch mat bolo.',
            },
            effect: {
              relations: {
                lata: { affection: 8, mood: 'emotional', addMemory: 'shru_went_quiet' },
              },
              shruMood: 'thoughtful',
            },
            nextNodeId: 'n_lata_defend',
          },
          {
            id: 'deflect',
            tone: 'deflect',
            text: {
              en: 'Uncle, how is Aunty’s knee pain? Did the clinic near Matunga help?',
              hi: 'अंकल, आंटी के घुटने का दर्द कैसा है? माटुंगा वाले क्लिनिक से आराम मिला?',
              mr: 'काका, काकींचं गुडघेदुखी कसं आहे? माटुंग्याच्या दवाखान्यातून फरक पडला का?',
              hinglish: 'Uncle, Aunty ke ghutne ka dard kaisa hai ab?',
            },
            effect: {
              relations: {
                ramesh: { affection: 10, frustration: -12, mood: 'calm', addMemory: 'asked_about_aunty' },
                lata: { respect: 12, mood: 'proud' },
              },
              familyHarmony: 10,
            },
            nextNodeId: 'n_deflect_resp',
          },
        ],
      },
      n_lata_defend: {
        id: 'n_lata_defend',
        speaker: 'lata',
        mood: 'proud',
        text: {
          en: 'Everyone has their own timing, Ramesh. Shru works hard and helps at home too. Eat first — your samosas are getting cold.',
          hi: 'हर किसी का अपना टाइम होता है, रमेश। श्रु मेहनत करता है और घर में भी हाथ बँटाता है। आप खाना खाइए पहले — समोसे ठंडे हो रहे हैं।',
          mr: 'प्रत्येकाची स्वतःची वेळ असते, रमेश. श्रु मेहनत करतो आणि घरातही मदत करतो. तुम्ही आधी खाऊन घ्या — समोसे थंड होत आहेत.',
          hinglish: 'Har kisi ka apna time hota hai, Ramesh. Aap khana khaiye pehle — samosa thanda ho raha hai.',
        },
        effect: { unlockLocation: 'marine', toastKey: 'toast_marine_unlocked' },
        nextNodeId: null,
      },
      n_funny_resp: {
        id: 'n_funny_resp',
        speaker: 'ramesh',
        mood: 'calm',
        text: {
          en: 'Hmm, sharp tongue! Okay, jokes aside — if I hear of a small electronics vendor needing help, I’ll pass your number. No promises.',
          hi: 'हम्म, जवाब हाज़िर है! अच्छा मज़ाक छोड़कर — कोई छोटा इलेक्ट्रॉनिक्स वाला मिला तो तेरा नंबर दे दूँगा। पक्का वादा नहीं।',
          mr: 'हम्म, छान उत्तर! बरं थट्टा बाजूला — कोणी इलेक्ट्रॉनिक्सवाला भेटला तर तुझा नंबर देईन. शब्द देत नाही.',
          hinglish: 'Hmm, sense of humour toh hai. Achha koi electronics lead mila toh number de dunga.',
        },
        effect: { unlockLocation: 'marine', toastKey: 'toast_marine_unlocked', iotProgress: 8 },
        nextNodeId: null,
      },
      n_sarcastic_resp: {
        id: 'n_sarcastic_resp',
        speaker: 'lata',
        mood: 'embarrassed',
        text: {
          en: 'Shru! That’s enough. Ramesh, ignore him — boys get stressed. Come, have some more chai.',
          hi: 'श्रु! बस करो। रमेश, उसकी बात मत सुनो — बच्चों को टेंशन होती है। आइए, थोड़ी चाय लीजिए।',
          mr: 'श्रु! पुरे कर. रमेश, त्याच्याकडे लक्ष देऊ नकोस — मुलांना ताण असतो. या, थोडा चहा घ्या.',
          hinglish: 'Shru! Bas kar. Ramesh, ignore karo — tension mein bol diya. Chai lo.',
        },
        effect: { unlockLocation: 'marine', toastKey: 'toast_marine_unlocked' },
        nextNodeId: null,
      },
      n_angry_resp: {
        id: 'n_angry_resp',
        speaker: 'ramesh',
        mood: 'annoyed',
        text: {
          en: 'Fine, fine. Nobody can even give advice these days. Lata, I’m leaving — I meant well, even if he doesn’t hear it.',
          hi: 'ठीक है, ठीक है। आजकल कोई सलाह भी नहीं दे सकता। लता, मैं चलता हूँ — मेरा इरादा बुरा नहीं था।',
          mr: 'बरं बरं. आजकाल कोणी सल्लापण देऊ शकत नाही. लता, मी निघतो — मी चांगल्यासाठीच बोललो.',
          hinglish: 'Theek hai, aajkal koi advice bhi nahi de sakta. Lata, main chalta hoon.',
        },
        effect: { unlockLocation: 'marine', toastKey: 'toast_marine_unlocked' },
        nextNodeId: null,
      },
      n_deflect_resp: {
        id: 'n_deflect_resp',
        speaker: 'ramesh',
        mood: 'happy',
        text: {
          en: 'Oh, much better now! Good boy for asking. Actually… I also shouldn’t compare so much. Your turn will come, beta.',
          hi: 'अरे, अब काफ़ी आराम है! अच्छा लगा तूने पूछा। वैसे… मुझे भी इतनी तुलना नहीं करनी चाहिए। तेरा भी वक़्त आएगा, बेटा।',
          mr: 'अरे, आता बराच फरक आहे! तू विचारलंस ते छान वाटलं. खरं तर… मीही इतकी तुलना करायला नको होती. तुझीही वेळ येईल रे.',
          hinglish: 'Arre kaafi better hai ab! Achha laga tune pucha. Waise mujhe bhi compare nahi karna chahiye. Tera time bhi aayega.',
        },
        effect: { unlockLocation: 'marine', toastKey: 'toast_marine_unlocked', familyHarmony: 5 },
        nextNodeId: null,
      },
    },
  },

  family_money_argument: {
    id: 'family_money_argument',
    title: {
      en: 'Evening Gas Cylinder Math',
      hi: 'शाम का खर्च और सिलेंडर',
      mr: 'संध्याकाळचा खर्च आणि गॅस',
      hinglish: 'Shaam ka Expense',
    },
    moodTheme: 'tense',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'lata',
        mood: 'stressed',
        text: {
          en: 'Hemu, the cylinder refill and Riyu’s tuition fees both land this week. Rain kept the lane quiet for two days already.',
          hi: 'हेमू, गैस सिलेंडर और रियु की ट्यूशन फ़ीस दोनों इसी हफ़्ते हैं। बारिश से दो दिन गली भी शांत रही।',
          mr: 'हेमू, गॅस सिलेंडर आणि रियुची ट्युशन फी दोन्ही या आठवड्यात आहेत. पावसामुळे दोन दिवस गल्लीपण शांत होती.',
          hinglish: 'Hemu, cylinder aur Riyu ki fees dono is hafte hain. Baarish se do din sales bhi slow thi.',
        },
        nextNodeId: 'n2',
      },
      n2: {
        id: 'n2',
        speaker: 'hemu',
        mood: 'annoyed',
        text: {
          en: 'I know! Do you think I enjoy staring at wet tarpaulin? I’m standing in the drizzle till nine every night!',
          hi: 'पता है मुझे! क्या तुझे लगता है मुझे भीगे तिरपाल को देखकर अच्छा लगता है? रोज़ नौ बजे तक बारिश में खड़ा रहता हूँ!',
          mr: 'माहितीये मला! भिजलेलं ताडपत्री बघत राहायला आवडतं का मला? रोज नऊ वाजेपर्यंत पावसात उभा राहतो!',
          hinglish: 'Pata hai! Roz 9 baje tak baarish mein khada rehta hoon, mujhe bhi dikhta hai!',
        },
        choices: [
          {
            id: 'step_in',
            tone: 'honest',
            text: {
              en: 'Stop fighting, please. I can run the cart on busy evenings and fix local phones or boards for extra cash.',
              hi: 'प्लीज़ झगड़ा मत करो। मैं शाम को ठेले पर बैठ जाऊँगा और आस-पास के बोर्ड-फ़ोन भी ठीक करूँगा।',
              mr: 'कृपया भांडू नका. मी संध्याकाळी गाडीवर बसेन आणि आजूबाजूचे बोर्ड-फोन दुरुस्त करून पैसे आणेन.',
              hinglish: 'Ladai mat karo please. Main thele pe help karunga aur local circuit fixes bhi lunga.',
            },
            effect: {
              relations: {
                hemu: { affection: 10, respect: 14, frustration: -12, mood: 'emotional', addMemory: 'calmed_money_fight' },
                lata: { affection: 14, respect: 12, frustration: -14, mood: 'emotional', addMemory: 'calmed_money_fight' },
              },
              familyHarmony: 14,
              iotProgress: 10,
            },
            nextNodeId: 'n_warm',
          },
          {
            id: 'joke_ease',
            tone: 'funny',
            text: {
              en: 'If we sell pakoras along with pani puri on rainy days, we’ll beat the weather.',
              hi: 'बारिश में पानी पूरी के साथ पकौड़े भी रख लें तो मौसम को भी हरा देंगे।',
              mr: 'पावसात पाणीपुरीसोबत भजी ठेवली तर आपण पावसालाही हरवू.',
              hinglish: 'Barish mein pani puri ke saath pakore bhi rakh lein toh weather beat ho jayega!',
            },
            effect: {
              relations: {
                hemu: { affection: 8, frustration: -8, mood: 'calm' },
                lata: { affection: 6, frustration: -8, mood: 'calm' },
              },
              familyHarmony: 8,
            },
            nextNodeId: 'n_ease',
          },
          {
            id: 'leave_quiet',
            tone: 'silent',
            text: {
              en: 'Stay quiet and slip outside to give them space.',
              hi: 'चुपचाप उन्हें थोड़ा अकेला छोड़कर बाहर निकल जाओ।',
              mr: 'शांत राहून त्यांना थोडा वेळ एकटं सोडा.',
              hinglish: 'Chupchaap bahar nikal jao.',
            },
            effect: {
              shruMood: 'thoughtful',
              familyHarmony: -3,
            },
            nextNodeId: null,
          },
        ],
      },
      n_warm: {
        id: 'n_warm',
        speaker: 'hemu',
        mood: 'emotional',
        text: {
          en: 'Sorry, beta. You shouldn’t have to carry our worries. We’ll manage — we always do. Come sit, eat properly.',
          hi: 'सॉरी बेटा। तुझे हमारी चिंता उठाने की ज़रूरत नहीं है। हम सँभाल लेंगे — हमेशा सँभालते हैं। आ बैठ, ठीक से खाना खा।',
          mr: 'सॉरी बाळा. तू आमची काळजी करू नकोस. आम्ही सांभाळतो — नेहमीप्रमाणे. चल बस, नीट जेव.',
          hinglish: 'Sorry beta. Tu tension mat le, hum sambhal lenge. Aa baith, khana kha.',
        },
        nextNodeId: null,
      },
      n_ease: {
        id: 'n_ease',
        speaker: 'lata',
        mood: 'calm',
        text: {
          en: 'Hah… listen to this chef. Fine, tomorrow we fry onion bhajiyas and see who complains about the rain.',
          hi: 'हूँ… सुन लो इस शेफ़ की। ठीक है, कल प्याज़ के भजिए बनाते हैं, देखते हैं बारिश किसे रोकती है।',
          mr: 'हं… ऐका या शेफचं. ठीक आहे, उद्या कांदाभजी करूया, बघू पाऊस कोणाला थांबवतो.',
          hinglish: 'Hah… sun lo chef ko. Theek hai, kal kanda bhaji banate hain!',
        },
        nextNodeId: null,
      },
    },
  },

  riyu_secret: {
    id: 'riyu_secret',
    title: {
      en: "Riyu's Hidden Sketchbook",
      hi: 'रियु की छुपी हुई स्केचबुक',
      mr: 'रियुची लपवलेली स्केचबुक',
      hinglish: 'Riyu ki Secret Sketchbook',
    },
    moodTheme: 'warm',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'riyu',
        mood: 'embarrassed',
        text: {
          en: 'Dada! Don’t look inside my bag! And please don’t tell Aai I spent twenty rupees on charcoal pencils instead of snacks.',
          hi: 'दादा! मेरे बैग में मत देखो! और मम्मी को मत बताना मैंने समोसे के बीस रुपये से चारकोल पेंसिल खरीद ली।',
          mr: 'दादा! माझ्या बॅगमध्ये बघू नकोस! आणि आईला सांगू नकोस की मी खाऊचे वीस रुपये चारकोल पेन्सिलवर खर्च केले.',
          hinglish: 'Dada! Mere bag mein mat dekho! Aur Mummy ko mat bolna maine ₹20 charcoal pencil pe spend kiye.',
        },
        choices: [
          {
            id: 'support',
            tone: 'honest',
            text: {
              en: 'Your sketches are genuinely good, Riyu. Want me to chip in ₹50 for your fest poster?',
              hi: 'तेरी ड्राइंग सच में कमाल है रियु। फ़ेस्ट पोस्टर के लिए 50 रुपये दूँ क्या?',
              mr: 'तुझी चित्रं खरंच छान आहेत रियु. फेस्टच्या पोस्टरसाठी ५० रुपये देऊ का?',
              hinglish: 'Teri sketches genuinely mast hain. Fest ke liye ₹50 doon?',
            },
            effect: {
              money: -50,
              addItem: 'item_sketchbook',
              relations: { riyu: { affection: 20, trust: 18, mood: 'happy', addMemory: 'supported_riyu_art' } },
              familyHarmony: 10,
            },
            nextNodeId: 'n_happy',
          },
          {
            id: 'tease',
            tone: 'funny',
            text: {
              en: 'My silence costs one cutting chai and you folding my shirts for a week.',
              hi: 'मेरी ख़ामोशी की क़ीमत है एक कटिंग चाय और एक हफ़्ते मेरी शर्ट की तह।',
              mr: 'मी गप्प राहण्याची किंमत एक कटिंग चहा आणि आठवडाभर माझे शर्ट घडी घालणे.',
              hinglish: 'Chup rehne ka fee: ek chai aur ek week mere kapde fold karna.',
            },
            effect: {
              relations: { riyu: { affection: 10, trust: 8, mood: 'teasing', addMemory: 'sibling_blackmail_joke' } },
              familyHarmony: 4,
            },
            nextNodeId: 'n_tease',
          },
          {
            id: 'lecture',
            tone: 'polite',
            text: {
              en: 'Drawing is great, just don’t hide things from Aai before exams.',
              hi: 'ड्राइंग अच्छी बात है, बस इम्तिहान से पहले मम्मी से चीज़ें मत छुपाया कर।',
              mr: 'चित्रं छानच आहेत, पण परीक्षेआधी आईपासून लपवू नकोस.',
              hinglish: 'Art accha hai, bas exams se pehle Mummy se mat chhupa.',
            },
            effect: {
              relations: { riyu: { respect: 8, frustration: 6, mood: 'annoyed' } },
            },
            nextNodeId: 'n_sigh',
          },
        ],
      },
      n_happy: {
        id: 'n_happy',
        speaker: 'riyu',
        mood: 'happy',
        text: {
          en: 'Wait really?! Thank you, Dada! Honestly… you’re less annoying than I tell my friends.',
          hi: 'सच में?! थैंक यू दादा! सच कहूँ… जितना मैं सहेलियों को बताती हूँ, तुम उतने भी बुरे नहीं हो।',
          mr: 'खरंच?! थँक्यू दादा! खरं सांगू… मी मैत्रिणींना सांगते तेवढा तू वाईट नाहीस.',
          hinglish: 'Really?! Thank you Dada! Tu itna bhi annoying nahi hai jitna doston ko batati hoon.',
        },
        nextNodeId: null,
      },
      n_tease: {
        id: 'n_tease',
        speaker: 'riyu',
        mood: 'teasing',
        text: {
          en: 'Chai okay, shirts NEVER. You’re twenty-two, fold your own sleeves! Deal?',
          hi: 'चाय ठीक है, शर्ट बिल्कुल नहीं। बाईस साल के हो, खुद तह करो! डील?',
          mr: 'चहा चालेल, शर्ट अजिबात नाही. बावीस वर्षांचा आहेस, स्वतः घडी घाल! डील?',
          hinglish: 'Chai done, shirts NEVER. 22 ke ho, khud fold karo!',
        },
        nextNodeId: null,
      },
      n_sigh: {
        id: 'n_sigh',
        speaker: 'riyu',
        mood: 'calm',
        text: {
          en: 'Ugh, you sound like Aai now. Fine, I’ll finish my algebra chapter tonight.',
          hi: 'उफ़, अब तुम भी मम्मी जैसे बोलने लगे। ठीक है, आज रात अलजेब्रा पूरा कर लूँगी।',
          mr: 'अरे, तूही आता आईसारखा बोलायला लागलास. ठीक आहे, आज रात्री बीजगणित पूर्ण करते.',
          hinglish: 'Uff, Mummy jaisa sound kar raha hai. Fine, padh lungi.',
        },
        nextNodeId: null,
      },
    },
  },

  kavita_gossip: {
    id: 'kavita_gossip',
    title: {
      en: 'Passage Morning Talk',
      hi: 'गली की सुबह की बातें',
      mr: 'बोळीतल्या सकाळच्या गप्पा',
      hinglish: 'Passage Gossip',
    },
    moodTheme: 'warm',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'kavita',
        mood: 'teasing',
        text: {
          en: 'Shru! Did you hear? The second-floor Sharma boys ordered a huge speaker for Sunday’s Ganesh Mandal meeting. And by the way, any news from your interviews?',
          hi: 'श्रु! सुना क्या? दूसरी मंज़िल वाले लड़कों ने रविवार की गणेश मंडल बैठक के लिए बड़ा स्पीकर मँगाया है। वैसे इंटरव्यू का क्या हुआ?',
          mr: 'श्रु! ऐकलंस का? दुसऱ्या मजल्यावरच्या मुलांनी रविवारच्या गणेश मंडळाच्या बैठकीसाठी मोठा स्पीकर मागवलाय. आणि तुझ्या इंटरव्ह्यूचं काय झालं?',
          hinglish: 'Shru! Suna kya? 2nd floor walon ne Sunday Ganesh Mandal ke liye bada speaker mangaya. Waise interview ka kya hua?',
        },
        choices: [
          {
            id: 'warm',
            tone: 'polite',
            text: {
              en: 'Still waiting on replies, Tai. Need help hanging the fairy lights this evening?',
              hi: 'अभी जवाब का इंतज़ार है ताई। शाम को लड़ी लगाने में मदद कर दूँ?',
              mr: 'अजून उत्तरांची वाट पाहतोय ताई. संध्याकाळी दिव्यांची माळ लावायला मदत करू का?',
              hinglish: 'Abhi reply pending hai Tai. Shaam ko fairy lights lagane mein help karoon?',
            },
            effect: {
              addItem: 'item_diya_lights',
              relations: { kavita: { affection: 14, respect: 10, mood: 'happy', addMemory: 'helped_mandal_lights' } },
              socialScore: 10,
            },
            nextNodeId: 'n_warm',
          },
          {
            id: 'funny',
            tone: 'funny',
            text: {
              en: 'Tell them if the bass breaks our window glass, Hemu will send the pani puri bill!',
              hi: 'उनको बोलना बेस से खिड़की हिली तो पापा पानी पूरी का बिल भेज देंगे!',
              mr: 'त्यांना सांग बेसने खिडकी हलली तर बाबा पाणीपुरीचं बिल पाठवतील!',
              hinglish: 'Bolna bass se khidki tooti toh Papa bill bhej denge!',
            },
            effect: {
              relations: { kavita: { affection: 10, mood: 'teasing' } },
              socialScore: 8,
            },
            nextNodeId: 'n_funny',
          },
        ],
      },
      n_warm: {
        id: 'n_warm',
        speaker: 'kavita',
        mood: 'happy',
        text: {
          en: 'Bless you! Here, keep this string of lights. Your mother always brags about how reliable you are — don’t listen to gossiping uncles.',
          hi: 'ख़ुश रहो! ये लड़ी रख लो। तुम्हारी माँ हमेशा कहती है कि तुम बहुत भरोसेमंद हो — अंकलों की बातों पर ध्यान मत देना।',
          mr: 'छान रे! ही माळ ठेव. तुझी आई नेहमी म्हणते तू खूप समजूतदार आहेस — लोकांच्या बोलण्याकडे लक्ष देऊ नकोस.',
          hinglish: 'Khush raho! Yeh lights rakho. Mummy hamesha kehti hai tu reliable hai — uncles ko ignore kar.',
        },
        nextNodeId: null,
      },
      n_funny: {
        id: 'n_funny',
        speaker: 'kavita',
        mood: 'happy',
        text: {
          en: 'Haha, I’ll tell them! At least take two plates of extra spicy as penalty!',
          hi: 'हाहा, बोल दूँगी! जुर्माने में दो प्लेट एक्स्ट्रा तीखी ज़रूर खिलाना!',
          mr: 'हाहा, सांगेन त्यांना! दंड म्हणून दोन प्लेट जास्ती तिखट घ्या!',
          hinglish: 'Haha bol dungi! Penalty mein extra teekha chalega!',
        },
        nextNodeId: null,
      },
    },
  },

  kabir_hangout: {
    id: 'kabir_hangout',
    title: {
      en: 'Lane Challenge',
      hi: 'गली का चैलेंज',
      mr: 'गल्लीचं आव्हान',
      hinglish: 'Gully Challenge',
    },
    moodTheme: 'festive',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'kabir',
        mood: 'teasing',
        text: {
          en: 'Oye engineer! Put down that phone. Maidan match starts in five — their bowler thinks he can york you with a wet tennis ball!',
          hi: 'ओए इंजीनियर! फ़ोन नीचे रख। पाँच मिनट में मैच शुरू है — उनका बॉलर बोल रहा था गीली टेनिस बॉल से तुझे बोल्ड कर देगा!',
          mr: 'अरे इंजिनिअर! फोन खाली ठेव. पाच मिनिटांत मॅच आहे — त्यांचा बॉलर म्हणतोय ओल्या टेनिस बॉलवर तुला बोल्ड करणार!',
          hinglish: 'Oye engineer! Phone rakh. 5 minute mein match hai — unka bowler challenge kar raha hai!',
        },
        choices: [
          {
            id: 'play',
            tone: 'funny',
            text: {
              en: 'Let’s go! Pass me the wooden bat.',
              hi: 'चल! लकड़ी का बैट दे मुझे।',
              mr: 'चल! बॅट दे मला.',
              hinglish: 'Chal! Bat de mujhe.',
            },
            effect: {
              relations: { kabir: { affection: 12, respect: 8, mood: 'happy', addMemory: 'played_maidan_match' } },
              socialScore: 10,
              startMiniGame: 'cricket',
            },
            nextNodeId: null,
          },
          {
            id: 'chat',
            tone: 'honest',
            text: {
              en: 'Maybe in a bit. How’s work at the bike garage going?',
              hi: 'थोड़ी देर में आता हूँ। बाइक गैराज का काम कैसा चल रहा है?',
              mr: 'थोड्या वेळात येतो. बाइक गॅरेजचं काम कसं चाललंय?',
              hinglish: 'Thodi der mein aata hoon. Garage ka kaam kaisa hai?',
            },
            effect: {
              relations: { kabir: { trust: 12, affection: 8, mood: 'calm' } },
              socialScore: 6,
            },
            nextNodeId: 'n_chat',
          },
        ],
      },
      n_chat: {
        id: 'n_chat',
        speaker: 'kabir',
        mood: 'calm',
        text: {
          en: 'Tight margins, greasy hands, loud boss… still beats sitting at home scrolling LinkedIn, yaar. Whenever you feel stuck, just step out. Vada pav on me.',
          hi: 'खर्च मुश्किल है, हाथ काले, बॉस चिड़चिड़ा… फिर भी घर बैठकर LinkedIn देखने से बेहतर है यार। कभी अटका लगे तो बाहर निकल जाना। वड़ा पाव मेरी तरफ़ से।',
          mr: 'मेहनत खूप आहे यार… पण घरी बसून फोन बघण्यापेक्षा बरं आहे. कधीही कंटाळा आला तर बाहेर ये. वडापाव माझ्याकडून.',
          hinglish: 'Hard work hai yaar… par ghar pe LinkedIn scroll karne se better hai. Kabhi stuck lage toh bahar aaja, vada pav meri taraf se.',
        },
        effect: { addItem: 'item_vadapav' },
        nextNodeId: null,
      },
    },
  },

  rohan_catchup: {
    id: 'rohan_catchup',
    title: {
      en: 'After the Night Shift',
      hi: 'नाइट शिफ्ट के बाद',
      mr: 'नाईट शिफ्टनंतर',
      hinglish: 'Night Shift ke baad',
    },
    moodTheme: 'warm',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'rohan',
        mood: 'stressed',
        text: {
          en: 'Sorry again for cancelling yesterday, yaar. My team lead made me stay back three hours. Everyone thinks getting a job fixes everything… I just feel permanently sleepy.',
          hi: 'कल कैंसल करने के लिए फिर से सॉरी यार। टीम लीड ने तीन घंटे एक्स्ट्रा रोक लिया। सबको लगता है नौकरी मिल जाए तो सब ठीक हो जाता है… मुझे तो बस नींद आती रहती है।',
          mr: 'काल कॅन्सल केल्याबद्दल पुन्हा सॉरी यार. टीम लीडने तीन तास जास्त थांबवलं. सगळ्यांना वाटतं नोकरी लागली की सगळं सुटतं… मला तर फक्त झोपच येते.',
          hinglish: 'Kal cancel karne ke liye sorry yaar. Sabko lagta hai job mil gayi toh life set — par mujhe toh bas neend aati rehti hai.',
        },
        choices: [
          {
            id: 'empathy',
            tone: 'honest',
            text: {
              en: 'No need to apologize. Sounds exhausting — at least we’re both figuring it out.',
              hi: 'माफ़ी मत माँग। सच में थकाने वाला है — कम से कम हम दोनों अपना रास्ता ढूँढ रहे हैं।',
              mr: 'माफी मागू नकोस. खरंच दमछाक होतेय — किमान आपण दोघं आपापला मार्ग शोधतोय.',
              hinglish: 'Sorry mat bol. Exhausting lag raha hai — at least saath mein figure out kar rahe hain.',
            },
            effect: {
              relations: { rohan: { trust: 16, affection: 14, mood: 'calm', addMemory: 'honest_talk_with_rohan' } },
              socialScore: 12,
              addItem: 'item_chai',
            },
            nextNodeId: 'n_end',
          },
          {
            id: 'tease',
            tone: 'funny',
            text: {
              en: 'Big corporate guy! So are you paying for cutting chai or putting me on hold?',
              hi: 'बड़े कॉर्पोरेट आदमी! तो कटिंग चाय पिलाएगा या मुझे भी होल्ड पे डालेगा?',
              mr: 'मोठा कॉर्पोरेट माणूस! कटिंग चहा पाजणार की मलाही होल्डवर ठेवणार?',
              hinglish: 'Bade corporate bhai! Chai pilayega ya hold pe dalega?',
            },
            effect: {
              relations: { rohan: { affection: 12, mood: 'happy' } },
              socialScore: 10,
              money: 20,
            },
            nextNodeId: 'n_end',
          },
        ],
      },
      n_end: {
        id: 'n_end',
        speaker: 'rohan',
        mood: 'happy',
        text: {
          en: 'Haha, needed that. Hey, one guy in my office knows a small IoT repair shop near Dadar. Want me to forward your name when I catch up with him?',
          hi: 'हाहा, इसकी ज़रूरत थी। सुन, मेरे ऑफिस में एक बंदा दादर के पास छोटी IoT रिपेयर शॉप जानता है। उससे मिलूँ तो तेरा नाम दूँ?',
          mr: 'हाहा, याचीच गरज होती. ऐक, माझ्या ऑफिसमधला एक दादरजवळची छोटी IoT शॉप ओळखतो. त्याला भेटलो की तुझं नाव देऊ का?',
          hinglish: 'Haha needed that. Dadar side ek chhoti IoT repair shop hai — tera naam forward karunga!',
        },
        effect: { iotProgress: 12, flag: 'rohan_lead' },
        nextNodeId: null,
      },
    },
  },

  meera_xerox: {
    id: 'meera_xerox',
    title: {
      en: 'Sai Xerox & Blinking LEDs',
      hi: 'साई ज़ेरॉक्स और चमकती LED',
      mr: 'साई झेरॉक्स आणि चमकणारे दिवे',
      hinglish: 'Sai Xerox & Arduino',
    },
    moodTheme: 'warm',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'meera',
        mood: 'calm',
        text: {
          en: 'Oh, you actually came! Don’t laugh — I tried following a YouTube video to fix the paper-counter timer and now it only blinks angrily.',
          hi: 'अरे, तुम सच में आ गए! हँसना मत — मैंने यूट्यूब देखकर पेपर काउंटर टाइमर ठीक करने की कोशिश की और अब यह गुस्से में सिर्फ़ ब्लिंक कर रहा है।',
          mr: 'अरे, तू खरंच आलास! हसू नकोस — यूट्यूब बघून पेपर काउंटर टायमर दुरुस्त करायला गेले आणि आता तो फक्त रागात चमकतोय.',
          hinglish: 'Oh tu sach mein aaya! Hasna mat — YouTube dekh ke timer fix karne gayi, ab bas gusse mein blink kar raha hai.',
        },
        choices: [
          {
            id: 'fix',
            tone: 'honest',
            text: {
              en: 'Let me see the resistor line. That’s a classic loose ground pin — easy fix.',
              hi: 'रजिस्टर वाली लाइन दिखाओ। ग्राउंड पिन ढीली है — अभी ठीक हो जाएगा।',
              mr: 'रजिस्टरची ओळ दाखव. ग्राउंड पिन सैल आहे — आत्ताच दुरुस्त होईल.',
              hinglish: 'Resistor line dikha. Loose ground pin lag rahi hai — easy fix!',
            },
            effect: {
              money: 150,
              iotProgress: 18,
              romanceSpark: 12,
              relations: { meera: { respect: 16, trust: 14, affection: 10, mood: 'proud', addMemory: 'fixed_xerox_timer' } },
              unlockLocation: 'marine',
              flag: 'meera_timer_fixed',
              toastKey: 'toast_marine_unlocked',
            },
            nextNodeId: 'n_fixed',
          },
          {
            id: 'joke',
            tone: 'funny',
            text: {
              en: 'Maybe it’s just stressed like the rest of Mumbai. Give it a cutting chai.',
              hi: 'शायद पूरी मुंबई की तरह यह भी टेंशन में है। इसे एक कटिंग चाय पिला दो।',
              mr: 'कदाचित संपूर्ण मुंबईसारखं यालाही टेन्शन आलंय. याला एक कटिंग चहा द्या.',
              hinglish: 'Poore Mumbai ki tarah yeh bhi stressed hai, cutting chai pila do!',
            },
            effect: {
              iotProgress: 8,
              romanceSpark: 8,
              relations: { meera: { affection: 12, mood: 'teasing', addMemory: 'chai_joke_with_meera' } },
            },
            nextNodeId: 'n_joke',
          },
          {
            id: 'distance',
            tone: 'polite',
            text: {
              en: 'I can drop by tomorrow and check it properly, if you’re busy now.',
              hi: 'अगर अभी व्यस्त हो तो कल आराम से आकर ठीक से देख लूँगा।',
              mr: 'सध्या कामात असशील तर उद्या येऊन नीट बघतो.',
              hinglish: 'Abhi busy ho toh kal aaram se aake check kar dunga.',
            },
            effect: {
              relations: { meera: { respect: 8, mood: 'calm' } },
            },
            nextNodeId: 'n_bye',
          },
        ],
      },
      n_fixed: {
        id: 'n_fixed',
        speaker: 'meera',
        mood: 'happy',
        text: {
          en: 'Wait — it works! Here, take ₹150 from the counter. Don’t say no — it’s real work. And hey, if you ever want to get away from the lane noise, Marine Promenade is lovely after rain.',
          hi: 'अरे वाह — चल पड़ा! लो, काउंटर से ₹150 लो। मना मत करना — यह असली काम है। और हाँ, कभी गली के शोर से दूर जाना हो तो बारिश के बाद मरीन प्रोमेनेड बहुत अच्छा लगता है।',
          mr: 'अरे वा — सुरू झालं! हे ₹१५० घे. नाही म्हणू नकोस — हे खरं काम आहे. आणि हो, गल्लीच्या गोंगाटातून थोडं दूर जायचं असेल तर पावसानंतर मरीन प्रोमेनेड खूप छान वाटतं.',
          hinglish: 'Wait — chal gaya! Yeh ₹150 lo, mana mat karna. Aur kabhi shaanti chahiye ho toh baarish ke baad Marine Drive chalenge!',
        },
        nextNodeId: null,
      },
      n_joke: {
        id: 'n_joke',
        speaker: 'meera',
        mood: 'teasing',
        text: {
          en: 'Careful, I might actually hold you to fixing it over chai next time! Honestly… it’s nice talking to someone who isn’t stressed about college placements for two seconds.',
          hi: 'सँभलकर, अगली बार सच में चाय पर बुलाकर ठीक करवाऊँगी! सच कहूँ… किसी ऐसे से बात करके अच्छा लगा जो दो मिनट के लिए प्लेसमेंट की टेंशन न ले।',
          mr: 'सांभाळून, पुढच्या वेळी खरंच चहावर बोलावून दुरुस्त करून घेईन! खरं तर… थोड्या वेळासाठी तरी प्लेसमेंटचं टेन्शन न घेणाऱ्या कोणाशी तरी बोलून छान वाटलं.',
          hinglish: 'Next time sach mein chai pe bula ke fix karwaungi! Achha laga thodi normal baat karke.',
        },
        nextNodeId: null,
      },
      n_bye: {
        id: 'n_bye',
        speaker: 'meera',
        mood: 'calm',
        text: {
          en: 'Sure, no rush at all. Thanks for checking in.',
          hi: 'ज़रूर, कोई जल्दी नहीं। पूछने के लिए शुक्रिया।',
          mr: 'हो, काही घाई नाही. विचारल्याबद्दल धन्यवाद.',
          hinglish: 'Sure, koi rush nahi. Thanks!',
        },
        nextNodeId: null,
      },
    },
  },

  meera_marine: {
    id: 'meera_marine',
    title: {
      en: 'Salt Air & Honesty',
      hi: 'समुद्र की हवा और सच्ची बातें',
      mr: 'समुद्राचा वारा आणि मनमोकळ्या गप्पा',
      hinglish: 'Samundar aur Sacchi Baatein',
    },
    moodTheme: 'emotional',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'meera',
        mood: 'thoughtful',
        text: {
          en: 'I come here when customers yell about print margins all day. Tell me honestly, Shru — do you think you’ll stay in Dharavi once you get a proper job?',
          hi: 'जब दिन भर लोग प्रिंट मार्जिन पर बहस करते हैं तो मैं यहाँ आ जाती हूँ। सच बताना श्रु — अच्छी नौकरी मिल गई तो क्या तुम धारावी में ही रहोगे?',
          mr: 'दिवसभर लोक प्रिंटसाठी भांडतात तेव्हा मी इथे येते. खरं सांग श्रु — चांगली नोकरी लागल्यावर तू धारावीतच राहशील का?',
          hinglish: 'Jab din bhar tension hoti hai toh main yahan aa jaati hoon. Sacch bol Shru — job ke baad bhi Dharavi mein rahega?',
        },
        choices: [
          {
            id: 'honest_warm',
            tone: 'honest',
            text: {
              en: 'Maybe I’ll move closer to work someday… but I’d miss the lane, the tea, and honestly, talking to you.',
              hi: 'शायद कभी काम के पास शिफ्ट हो जाऊँ… पर गली, वहाँ की चाय, और सच कहूँ तो तुमसे बात करना याद आएगा।',
              mr: 'कदाचित कामाजवळ जाईनही कधीतरी… पण ही गल्ली, चहा आणि खरं सांगायचं तर तुझ्याशी बोलणं खूप आठवेल.',
              hinglish: 'Shayad kabhi shift ho jaun… par gully, chai, aur sacch bolun toh tumse baat karna miss karunga.',
            },
            effect: {
              romanceSpark: 22,
              relations: { meera: { affection: 20, trust: 16, mood: 'emotional', addMemory: 'honest_sea_confession' } },
            },
            nextNodeId: 'n_spark',
          },
          {
            id: 'keep_friendly',
            tone: 'polite',
            text: {
              en: 'First let me find the job! Either way, good friends are worth coming back to.',
              hi: 'पहले नौकरी तो मिलने दो! वैसे भी अच्छे दोस्तों के पास हमेशा लौट कर आया जाता है।',
              mr: 'आधी नोकरी तर मिळू दे! पण चांगल्या मित्रांसाठी नेहमी परत यायलाच होतं.',
              hinglish: 'Pehle job toh milne de! Achhe doston ke paas wapas aaya hi jaata hai.',
            },
            effect: {
              relations: { meera: { trust: 14, respect: 12, mood: 'happy', addMemory: 'stayed_close_friends' } },
              socialScore: 14,
            },
            nextNodeId: 'n_friend',
          },
        ],
      },
      n_spark: {
        id: 'n_spark',
        speaker: 'meera',
        mood: 'embarrassed',
        text: {
          en: 'Stop saying nice things while the sea breeze is doing half the work… Let’s take the next slow local back together. No hurry.',
          hi: 'समुद्र की हवा का फ़ायदा उठाकर इतनी अच्छी बातें मत करो… चलो अगली धीमी लोकल से साथ लौटते हैं। कोई जल्दी नहीं।',
          mr: 'समुद्राच्या वाऱ्याचा फायदा घेऊन इतकं छान बोलू नकोस… चल पुढच्या लोकलने एकत्र परत जाऊया. घाई नाहीये.',
          hinglish: 'Itni sweet baatein mat kar… chal agli slow local se saath chalte hain.',
        },
        nextNodeId: null,
      },
      n_friend: {
        id: 'n_friend',
        speaker: 'meera',
        mood: 'happy',
        text: {
          en: 'That sounds really steady, Shru. Thank you for always being easy to talk to.',
          hi: 'सुनकर अच्छा लगा श्रु। तुमसे हमेशा आराम से बात हो पाती है, शुक्रिया।',
          mr: 'हे ऐकून खूप छान वाटलं श्रु. तुझ्याशी नेहमी मनमोकळेपणाने बोलता येतं.',
          hinglish: 'Achha laga sunke Shru. Tumse baat karke hamesha easy lagta hai.',
        },
        nextNodeId: null,
      },
    },
  },

  train_bhajan_scene: {
    id: 'train_bhajan_scene',
    title: {
      en: 'Evening Slow Local',
      hi: 'शाम की धीमी लोकल',
      mr: 'संध्याकाळची धीमी लोकल',
      hinglish: 'Shaam ki Slow Local',
    },
    moodTheme: 'train',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'bhajan_singer',
        mood: 'happy',
        announcementKey: 'announce_next_dadar',
        text: {
          en: 'Clack-clack, clack-clack… near the middle bench, a few regulars tap a steel tiffin and begin a gentle evening bhajan. A tired office commuter hums along while wind pours through the doorway.',
          hi: 'खट-खट, खट-खट… बीच की सीट पर कुछ रोज़ के यात्री स्टील के टिफ़िन पर ताल देकर शाम का भजन शुरू करते हैं। थके यात्री भी गुनगुनाने लगते हैं और दरवाज़े से हवा अंदर आती है।',
          mr: 'खट-खट, खट-खट… मधल्या बाकावर काही रोजचे प्रवासी डब्यावर ताल धरून संध्याकाळचं भजन सुरू करतात. थकलेले प्रवासीही गुणगुणू लागतात आणि दरवाजातून वारा येतो.',
          hinglish: 'Train ki chug-chug ke beech, middle bench pe regulars tiffin pe taal dekar bhajan start karte hain. Baaki commuters bhi hum karne lagte hain.',
        },
        effect: { triggerBhajan: true },
        choices: [
          {
            id: 'listen',
            tone: 'honest',
            text: {
              en: 'Close your eyes for a minute and just listen to the singing over the tracks.',
              hi: 'एक मिनट आँखें बंद कर लो और पटरियों की आवाज़ के ऊपर इस भजन को सुनो।',
              mr: 'एक मिनिट डोळे मिटा आणि रूळांच्या आवाजावर हे भजन ऐका.',
              hinglish: 'Aankhein band karke tracks aur bhajan ko mehsoos karo.',
            },
            effect: {
              energy: 18,
              shruMood: 'calm',
              familyHarmony: 4,
              flag: 'heard_train_bhajan',
            },
            nextNodeId: 'n_peace',
          },
          {
            id: 'smile_join',
            tone: 'polite',
            text: {
              en: 'Tap your knee softly in rhythm and smile at the uncle across from you.',
              hi: 'धीमे से घुटने पर ताल दो और सामने बैठे अंकल को देखकर मुस्कुराओ।',
              mr: 'हळूच गुडघ्यावर ताल धरा आणि समोरच्या काकांकडे पाहून हसा.',
              hinglish: 'Knee pe halka taal do aur samne wale uncle ko smile karo.',
            },
            effect: {
              energy: 15,
              socialScore: 10,
              shruMood: 'happy',
              flag: 'joined_train_bhajan',
            },
            nextNodeId: 'n_smile',
          },
        ],
      },
      n_peace: {
        id: 'n_peace',
        speaker: 'shru',
        mood: 'calm',
        text: {
          en: 'For a few stops between Sion and Dadar, nobody asks about salaries or degrees. Just Mumbai moving forward together.',
          hi: 'सायन से दादर के कुछ स्टॉप तक कोई सैलरी या डिग्री नहीं पूछता। बस पूरी मुंबई साथ आगे बढ़ती है।',
          mr: 'शीवपासून दादरपर्यंतच्या काही थांब्यांत कोणी पगार किंवा डिग्री विचारत नाही. फक्त संपूर्ण मुंबई एकत्र पुढे जात असते.',
          hinglish: 'Sion se Dadar ke beech koi salary ya degree nahi puchta. Bas Mumbai chalti rehti hai.',
        },
        nextNodeId: null,
      },
      n_smile: {
        id: 'n_smile',
        speaker: 'bhajan_singer',
        mood: 'happy',
        text: {
          en: 'The older commuter nods warmly: “First time on the six-thirty bhajan express, son? Next stop Dadar — ride safely.”',
          hi: 'बुज़ुर्ग यात्री मुस्कुराते हुए सिर हिलाते हैं: “साढ़े छह वाली भजन लोकल में पहली बार हो बेटा? अगला दादर है — सँभलकर उतरना।”',
          mr: 'वयस्कर प्रवासी हसून मान हलवतात: “साडेसहाच्या भजन लोकलमध्ये पहिल्यांदाच आलास का बाळा? पुढचं दादर — जपून उतर.”',
          hinglish: 'Uncle smile karke bole: “First time 6:30 bhajan express mein beta? Agla Dadar hai, sambhal ke.”',
        },
        nextNodeId: null,
      },
    },
  },
};
