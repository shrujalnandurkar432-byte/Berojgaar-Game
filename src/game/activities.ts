import type { CharacterId, Locale, LocalizedText } from './types';

/* ============================================================================
 * 1. INTERACTIVE TEA-MAKING SIMULATION (Pure state machine + taste evaluator)
 * ========================================================================== */

export type FlameLevel = 'off' | 'low' | 'high';

export interface TeaState {
  panOnStove: boolean;
  waterPoured: number; // 0..2 cups
  milkPoured: number; // 0..2 cups
  teaScoops: number; // 0..4 scoops
  sugarJarOpen: boolean;
  sugarScoops: number; // 0..5 teaspoons
  flame: FlameLevel;
  stirs: number; // number of manual spoon stirs
  temperature: number; // 24..105 °C
  boilProgress: number; // 0..100+ (ideal 65..92)
  overboiled: boolean;
  strainerPlaced: boolean;
  cupsFilled: number; // 0..3 cups (Hemu, Lata, Riyu)
  servedTo: CharacterId[];
  completed: boolean;
}

export function createInitialTeaState(): TeaState {
  return {
    panOnStove: false,
    waterPoured: 0,
    milkPoured: 0,
    teaScoops: 0,
    sugarJarOpen: false,
    sugarScoops: 0,
    flame: 'off',
    stirs: 0,
    temperature: 26,
    boilProgress: 0,
    overboiled: false,
    strainerPlaced: false,
    cupsFilled: 0,
    servedTo: [],
    completed: false,
  };
}

export function advanceTeaHeat(state: TeaState, dt: number): TeaState {
  if (!state.panOnStove) return state;
  const hasLiquid = state.waterPoured + state.milkPoured > 0;
  let temp = state.temperature;
  let boil = state.boilProgress;
  let overboiled = state.overboiled;

  if (state.flame === 'off') {
    temp = Math.max(26, temp - dt * 3.8);
  } else if (hasLiquid) {
    const rate = state.flame === 'high' ? 14 : 7.5;
    temp = Math.min(104, temp + dt * rate);
    if (temp >= 84) {
      boil = Math.min(130, boil + dt * (state.flame === 'high' ? 16 : 9));
      if (boil >= 112) overboiled = true;
    }
  } else {
    // Dry pan heats dangerously fast
    temp = Math.min(130, temp + dt * 18);
  }

  return { ...state, temperature: temp, boilProgress: boil, overboiled };
}

export type TeaVerdictId =
  | 'perfect'
  | 'too_sweet'
  | 'no_sugar'
  | 'no_tea'
  | 'no_milk'
  | 'burnt'
  | 'underboiled'
  | 'strong';

export interface TeaEvaluation {
  verdict: TeaVerdictId;
  score: number; // 0..100
  harmonyDelta: number;
  energyDelta: number;
  reactionByChar: Record<'hemu' | 'lata' | 'riyu', LocalizedText>;
}

export function evaluateTea(state: TeaState): TeaEvaluation {
  let verdict: TeaVerdictId = 'perfect';
  let score = 95;
  let harmonyDelta = 8;
  let energyDelta = 14;

  if (state.teaScoops === 0) {
    verdict = 'no_tea';
    score = 22;
    harmonyDelta = -2;
    energyDelta = 4;
  } else if (state.overboiled) {
    verdict = 'burnt';
    score = 35;
    harmonyDelta = -3;
    energyDelta = 5;
  } else if (state.boilProgress < 40) {
    verdict = 'underboiled';
    score = 48;
    harmonyDelta = 1;
    energyDelta = 7;
  } else if (state.sugarScoops >= 4) {
    verdict = 'too_sweet';
    score = 52;
    harmonyDelta = 2;
    energyDelta = 12;
  } else if (state.sugarScoops === 0) {
    verdict = 'no_sugar';
    score = 58;
    harmonyDelta = 2;
    energyDelta = 9;
  } else if (state.milkPoured === 0) {
    verdict = 'no_milk';
    score = 62;
    harmonyDelta = 3;
    energyDelta = 10;
  } else if (state.teaScoops >= 3) {
    verdict = 'strong';
    score = 84;
    harmonyDelta = 6;
    energyDelta = 16;
  } else if (state.stirs >= 2 && state.boilProgress >= 55) {
    verdict = 'perfect';
    score = 98;
    harmonyDelta = 10;
    energyDelta = 16;
  }

  const reactions: Record<TeaVerdictId, Record<'hemu' | 'lata' | 'riyu', LocalizedText>> = {
    perfect: {
      hemu: {
        en: 'Wah hero! Proper kadak Mumbai cutting chai. Beats half the tapris!',
        hi: 'वाह हीरो! एकदम कड़क मुंबई कटिंग चाय। आधी टपरियों से बढ़िया है!',
        mr: 'वा हिरो! एकच नंबर कडक चहा झाला आहे आज!',
        hinglish: 'Wah hero! Ekdum kadak cutting chai. Half the tapris fail in front of this!',
      },
      lata: {
        en: 'Hmm, good colour and exact sugar. You actually paid attention today.',
        hi: 'हम्म, रंग बढ़िया है और शक्कर भी सही। आज सच में ध्यान दिया।',
        mr: 'छान रंग आलाय आणि साखरही बरोबर आहे. आज खरंच लक्ष दिलंस.',
        hinglish: 'Hmm, colour accha hai aur sugar exact. Aaj sach mein dhyan diya.',
      },
      riyu: {
        en: 'Okay fine, I take back the Maggi joke. Make this tomorrow too!',
        hi: 'ठीक है भाई, मैगी वाला मज़ाक वापस। कल भी यही बनाना!',
        mr: 'ठीक आहे भाऊ, मॅगीचा जोक मागे घेतला. उद्या पण अशीच कर!',
        hinglish: 'Okay fine, Maggi joke वापस! Kal bhi yahi banana!',
      },
    },
    too_sweet: {
      hemu: {
        en: 'Arre Shru, did you drop the whole sugar jar inside? My teeth woke up!',
        hi: 'अरे श्रू, पूरा शक्कर का डिब्बा डाल दिया क्या? दाँत झनझना गए!',
        mr: 'अरे श्रू, अख्खी साखरेची बरणीच ओतलीस का?',
        hinglish: 'Arre Shru, poora sugar jar daal diya kya? Teeth woke up!',
      },
      lata: {
        en: 'Too much sugar! Keep it aside for Riyu, I will add hot water.',
        hi: 'इतनी ज़्यादा शक्कर! मेरे लिए थोड़ा गरम पानी मिलाना पड़ेगा।',
        mr: 'खूपच गोड झालीय! माझ्यात थोडं गरम पाणी टाकते.',
        hinglish: 'Bahut zyada shakkar! Mere liye thoda garam paani milana padega.',
      },
      riyu: {
        en: 'Bro this tastes like gulab jamun syrup. Kinda love it though!',
        hi: 'भाई ये तो गुलाब जामुन की चाशनी लग रही है। पर मस्त है!',
        mr: 'हे तर गुलाबजामुनच्या पाकासारखं गोड आहे!',
        hinglish: 'Bro this is gulab jamun syrup! Kinda loving it though!',
      },
    },
    no_sugar: {
      hemu: {
        en: 'Doctor-approved chai, beta! I like it, maybe half spoon next time.',
        hi: 'डॉक्टर वाली फीकी चाय! मुझे चलती है, पर अगली बार आधी चम्मच डालना।',
        mr: 'बिनसाखरेचा चहा! मला चालेल, पण पुढच्या वेळी थोडी साखर टाक.',
        hinglish: 'Doctor-approved chai! Mujhe chalegi, next time half spoon daalna.',
      },
      lata: {
        en: 'You forgot the sugar jar, didn’t you? Good thing the jar is right here.',
        hi: 'शक्कर डालना भूल गए ना? चलो डिब्बा यहीं रखा है।',
        mr: 'साखर टाकायला विसरलास ना? बरं झालं बरणी इथेच आहे.',
        hinglish: 'Sugar bhool gaya na? Good thing jar yahin rakha hai.',
      },
      riyu: {
        en: 'Zero sugar? Are we training for the Olympics or something?',
        hi: 'बिना शक्कर की? हम ओलंपिक्स की तैयारी कर रहे हैं क्या?',
        mr: 'बिनसाखरेचा? आपण ऑलिम्पिकला चाललोय का?',
        hinglish: 'Zero sugar? Olympics ke liye train kar rahe hain kya?',
      },
    },
    no_tea: {
      hemu: {
        en: 'Beta, this is warm milk with ambition. Where is the chai patti?',
        hi: 'बेटा, ये तो बस गरम दूध है। चाय पत्ती कहाँ गई?',
        mr: 'बेटा, हे नुसतं गरम दूध आहे. चहापत्ती कुठे आहे?',
        hinglish: 'Beta, yeh bas garam doodh hai! Chai patti kahan hai?',
      },
      lata: {
        en: 'Did you forget tea leaves completely? Come, try again properly.',
        hi: 'चाय पत्ती डालना ही भूल गए? आओ ठीक से दोबारा सीखो।',
        mr: 'चहापत्ती टाकायचीच विसरलास? ये पुन्हा नीट बनव.',
        hinglish: 'Chai patti bilkul bhool gaye? Chalo dobara theek se banana.',
      },
      riyu: {
        en: 'Haha! Shru invented invisible tea! Classic B.Tech innovation.',
        hi: 'हाहा! श्रू ने इनविजिबल चाय बना दी! असली बी.टेक इनोवेशन।',
        mr: 'हाहा! श्रूने अदृश्य चहा शोधला!',
        hinglish: 'Haha! Invisible chai! Classic B.Tech innovation!',
      },
    },
    no_milk: {
      hemu: {
        en: 'Black tea! Feels like a monsoon evening on Sion station.',
        hi: 'ब्लैक टी! सायन स्टेशन की बारिश वाली शाम याद आ गई।',
        mr: 'काळा चहा! सायन स्टेशनवरच्या पावसाची आठवण आली.',
        hinglish: 'Black tea! Sion station monsoon wali feel aa gayi.',
      },
      lata: {
        en: 'You skipped milk, huh? Still hot and wakeful, thank you.',
        hi: 'दूध नहीं डाला? फिर भी गरम है, थकान उतर जाएगी।',
        mr: 'दूध नाही टाकलंस? तरीही गरम आहे, छान वाटलं.',
        hinglish: 'Doodh skip kar diya? Phir bhi garam hai, thank you.',
      },
      riyu: {
        en: 'Ooh fancy hostel-style black tea. Just add lemon next time!',
        hi: 'ओह फैंसी हॉस्टल वाली ब्लैक टी! अगली बार नींबू भी डालना।',
        mr: 'ओह हॉस्टेल स्टाईल काळा चहा!',
        hinglish: 'Ooh hostel-style black tea! Next time nimbu daalna.',
      },
    },
    burnt: {
      hemu: {
        en: 'Ooh, slightly smoky from the bottom! Keep an eye on the flame next time.',
        hi: 'ओह, थोड़ा नीचे से जल गया! अगली बार आँच पर ध्यान रखना।',
        mr: 'ओह, थोडा करपलाय! पुढच्या वेळी गॅस वेळेवर बंद कर.',
        hinglish: 'Ooh, thoda neeche se jal gaya! Next time flame pe dhyan rakhna.',
      },
      lata: {
        en: 'You let it boil over! Who will scrub the saucepan now?',
        hi: 'चाय उबलकर जल गई! अब पतीला कौन घिसेगा?',
        mr: 'चहा करपून गेला! आता पातेलं कोण घासणार?',
        hinglish: 'Chai jal gayi! Ab patila kaun ghisega?',
      },
      riyu: {
        en: 'Smells like roasted alarm clock. Not even biscuits can save this!',
        hi: 'भुनी हुई अलार्म घड़ी जैसी महक आ रही है! बिस्किट भी नहीं बचा सकते।',
        mr: 'करपलेला वास येतोय! बिस्कीटपण वाचवू शकणार नाही!',
        hinglish: 'Smells roasted! Biscuits bhi save nahi kar sakte.',
      },
    },
    underboiled: {
      hemu: {
        en: 'Still a bit shy, beta. Let it bubble twice before turning off the gas.',
        hi: 'थोड़ी कच्ची रह गई बेटा। दो उबाल आने दिया करो।',
        mr: 'थोडा कच्चा राहिलाय. दोन उकळ्या येऊ देत जा.',
        hinglish: 'Thodi kaccha reh gayi beta. Two boils aane diya karo.',
      },
      lata: {
        en: 'Watery tea—turn off the stove only after it rises properly.',
        hi: 'पतली चाय है—जब तक ठीक से उबल न जाए गैस बंद मत किया करो।',
        mr: 'पाण्यासारखा पातळ झालाय—चांगली उकळी येऊ दे.',
        hinglish: 'Thodi watery hai—proper boil ke baad hi gas off karna.',
      },
      riyu: {
        en: 'Lukewarm leaf water! At least my tongue didn’t burn.',
        hi: 'गुनगुना पत्ती वाला पानी! चलो जीभ तो नहीं जली।',
        mr: 'कोमट पाणीच आहे! जीभ तरी भाजली नाही.',
        hinglish: 'Lukewarm chai! At least jeebh nahi jali.',
      },
    },
    strong: {
      hemu: {
        en: 'Strong enough to restart a dead bike battery! Love it.',
        hi: 'इतनी कड़क कि बंद बाइक भी स्टार्ट हो जाए! ज़बरदस्त।',
        mr: 'एकदम कडक! सकाळची झोपच उडाली!',
        hinglish: 'Itni kadak ki bike battery start ho jaaye! Love it.',
      },
      lata: {
        en: 'A little extra patti today, but very warming.',
        hi: 'आज थोड़ी ज़्यादा पत्ती पड़ गई, पर बड़ी बढ़िया लग रही है।',
        mr: 'आज जरा जास्त पत्ती पडली, पण झक्कास आहे.',
        hinglish: 'Aaj thodi extra patti pad gayi, par mast garam hai.',
      },
      riyu: {
        en: 'Whoa! Now I can definitely finish my algebra homework.',
        hi: 'ओह! अब तो मैं पक्का मैथ्स होमवर्क खत्म कर लूँगी।',
        mr: 'बापरे! आता तर माझा अभ्यास नक्की पूर्ण होईल.',
        hinglish: 'Whoa! Ab toh pakka homework finish hoga.',
      },
    },
  };

  return {
    verdict,
    score,
    harmonyDelta,
    energyDelta,
    reactionByChar: reactions[verdict],
  };
}

/* ============================================================================
 * 2. INTERACTIVE IOT CIRCUIT & CODE VALIDATOR (Multiple valid GPIO solutions!)
 * ========================================================================== */

export type IoTProjectId = 'water_tank' | 'balcony_light';

export interface IoTProjectDef {
  id: IoTProjectId;
  title: LocalizedText;
  goal: LocalizedText;
  sensorName: string;
  sensorLabel: LocalizedText;
  sensorPin: string; // e.g. 'TRIG' or 'AO'
  allowedLedPins: string[]; // multiple valid GPIO outputs!
  allowedSensorPins: string[]; // multiple valid GPIO inputs!
  starterCode: string;
  solutionHint: LocalizedText;
}

export const IOT_PROJECTS: Record<IoTProjectId, IoTProjectDef> = {
  water_tank: {
    id: 'water_tank',
    title: {
      en: 'Chawl Water-Tank Alert',
      hi: 'चॉल पानी-टंकी अलर्ट',
      mr: 'चाळ पाण्याची टाकी अलर्ट',
      hinglish: 'Chawl Water-Tank Alert',
    },
    goal: {
      en: 'Wire ESP32 + HC-SR04 Sensor + 220Ω Resistor + Red LED, plug USB, and turn LED HIGH when tank fills.',
      hi: 'ESP32, सेंसर, 220Ω रेजिस्टर और LED जोड़ें, USB लगाएँ, और टंकी भरने पर LED जलाने का कोड लिखें।',
      mr: 'ESP32, सेन्सर, 220Ω रेझिस्टर व LED जोडा, USB लावा, आणि टाकी भरल्यावर LED लावणारा कोड लिहा.',
      hinglish: 'ESP32 + Sensor + 220Ω Resistor + LED wire karo, USB lagao, aur water full hone pe LED HIGH karo.',
    },
    sensorName: 'HC-SR04',
    sensorLabel: {
      en: 'Water Level',
      hi: 'पानी का स्तर',
      mr: 'पाण्याची पातळी',
      hinglish: 'Water Level',
    },
    sensorPin: 'ECHO',
    allowedLedPins: ['GPIO2', 'GPIO4', 'GPIO5'],
    allowedSensorPins: ['GPIO18', 'GPIO34'],
    starterCode: `// Chawl Morning Water Alert (ESP32)
const int LED_PIN = 2;     // Must match wired LED GPIO (2, 4, or 5)
const int SENSOR_PIN = 18; // Must match wired ECHO GPIO (18 or 34)

void setup() {
  Serial.begin(115200);
  // TODO: set LED_PIN as OUTPUT and SENSOR_PIN as INPUT
  pinMode(LED_PIN, INPUT);
}

void loop() {
  int level = readTankPercent(SENSOR_PIN);
  if (level >= 80) {
    // Turn alert LED on
    digitalWrite(LED_PIN, LOW);
    Serial.println("TANK FULL - STOP MOTOR");
  } else {
    digitalWrite(LED_PIN, LOW);
  }
}`,
    solutionHint: {
      en: 'Change pinMode(LED_PIN, INPUT) -> OUTPUT and digitalWrite(LED_PIN, LOW) inside if(level >= 80) -> HIGH.',
      hi: 'if(level >= 80) में OUTPUT और HIGH सेट करें, और LED को रेजिस्टर के ज़रिए GND से जोड़ें।',
      mr: 'pinMode मध्ये OUTPUT आणि if(level >= 80) मध्ये HIGH करा, तसेच LED रेझिस्टरमधून GND ला जोडा.',
      hinglish: 'pinMode mein OUTPUT karo aur if(level >= 80) ke andar digitalWrite(LED_PIN, HIGH) likho.',
    },
  },
  balcony_light: {
    id: 'balcony_light',
    title: {
      en: 'Smart Balcony Dusk LED',
      hi: 'स्मार्ट बालकनी लाइट',
      mr: 'स्मार्ट बाल्कनी लाईट',
      hinglish: 'Smart Balcony Dusk LED',
    },
    goal: {
      en: 'Wire ESP32 + LDR Sensor + 220Ω Resistor + Green LED so the balcony light auto-switches on at dusk.',
      hi: 'ESP32, LDR सेंसर, 220Ω रेजिस्टर और LED जोड़ें ताकि शाम होते ही लाइट अपने-आप जल जाए।',
      mr: 'ESP32, LDR सेन्सर, 220Ω रेझिस्टर व LED जोडा जेणेकरून संध्याकाळी लाईट आपोआप लागेल.',
      hinglish: 'ESP32 + LDR + 220Ω Resistor + LED wire karo taaki shaam hote hi balcony LED on ho.',
    },
    sensorName: 'LDR Module',
    sensorLabel: {
      en: 'Sunlight %',
      hi: 'धूप %',
      mr: 'सूर्यप्रकाश %',
      hinglish: 'Sunlight %',
    },
    sensorPin: 'AO',
    allowedLedPins: ['GPIO2', 'GPIO4', 'GPIO5'],
    allowedSensorPins: ['GPIO34', 'GPIO18'],
    starterCode: `// Smart Balcony Auto-Light (ESP32)
const int LED_PIN = 4;     // Must match wired LED GPIO (2, 4, or 5)
const int SENSOR_PIN = 34; // Must match wired AO GPIO (34 or 18)

void setup() {
  Serial.begin(115200);
  // TODO: configure LED_PIN as OUTPUT
  pinMode(LED_PIN, INPUT);
}

void loop() {
  int sun = analogRead(SENSOR_PIN);
  if (sun < 35) {
    // Dusk detected: turn balcony LED ON
    digitalWrite(LED_PIN, LOW);
    Serial.println("DUSK - BALCONY LIGHT ON");
  } else {
    digitalWrite(LED_PIN, LOW);
  }
}`,
    solutionHint: {
      en: 'Wire LED via 220Ω resistor to GND, set LED_PIN as OUTPUT, and write HIGH when sun < 35.',
      hi: 'LED को 220Ω रेजिस्टर के साथ GND से जोड़ें, OUTPUT लिखें, और sun < 35 होने पर HIGH करें।',
      mr: 'LED 220Ω रेझिस्टरद्वारे GND ला जोडा, OUTPUT करा, आणि sun < 35 असताना HIGH लिहा.',
      hinglish: 'LED ko 220Ω resistor ke saath GND se jodo, OUTPUT set karo, aur sun < 35 pe HIGH likho.',
    },
  },
};

export interface WireConnection {
  from: string; // e.g. 'esp:GPIO2'
  to: string; // e.g. 'led:A'
  color: string;
}

export interface CircuitValidationInput {
  projectId: IoTProjectId;
  placed: {
    esp32: boolean;
    sensor: boolean;
    led: boolean;
    resistor: boolean;
    usb: boolean;
  };
  wires: WireConnection[];
  code: string;
}

export interface CircuitValidationResult {
  ok: boolean;
  errors: LocalizedText[];
  matchedLedPin: string | null;
  matchedSensorPin: string | null;
  voltageReading: number; // for clickable multimeter!
}

function buildGraph(wires: WireConnection[]): Map<string, Set<string>> {
  const g = new Map<string, Set<string>>();
  const add = (a: string, b: string) => {
    if (!g.has(a)) g.set(a, new Set());
    g.get(a)!.add(b);
  };
  for (const w of wires) {
    add(w.from, w.to);
    add(w.to, w.from);
  }
  return g;
}

function isConnected(g: Map<string, Set<string>>, start: string, goal: string, blocked: string[] = []): boolean {
  if (start === goal) return true;
  const seen = new Set<string>(blocked);
  const queue = [start];
  seen.add(start);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = g.get(cur);
    if (!neighbors) continue;
    for (const nb of neighbors) {
      if (nb === goal) return true;
      if (!seen.has(nb)) {
        seen.add(nb);
        queue.push(nb);
      }
    }
  }
  return false;
}

// Pure electrical topology + code verification supporting multiple valid pin assignments!
export function validateIoTBuild(input: CircuitValidationInput): CircuitValidationResult {
  const proj = IOT_PROJECTS[input.projectId];
  const errors: LocalizedText[] = [];

  if (!input.placed.esp32) {
    errors.push({
      en: 'ESP32 board is not placed on the workbench yet.',
      hi: 'ESP32 बोर्ड अभी वर्कबेंच पर नहीं रखा गया है।',
      mr: 'ESP32 बोर्ड अजून वर्कबेंचवर ठेवलेला नाही.',
      hinglish: 'ESP32 board abhi workbench par place nahi kiya.',
    });
  }
  if (!input.placed.sensor) {
    errors.push({
      en: `${proj.sensorName} sensor is missing from the breadboard.`,
      hi: `${proj.sensorName} सेंसर ब्रेडबोर्ड पर नहीं लगा है।`,
      mr: `${proj.sensorName} सेन्सर ब्रेडबोर्डवर लावलेला नाही.`,
      hinglish: `${proj.sensorName} sensor breadboard pe missing hai.`,
    });
  }
  if (!input.placed.led) {
    errors.push({
      en: 'LED component is missing from the breadboard.',
      hi: 'ब्रेडबोर्ड पर LED नहीं लगी है।',
      mr: 'ब्रेडबोर्डवर LED लावलेली नाही.',
      hinglish: 'LED abhi breadboard pe lagayi nahi hai.',
    });
  }
  if (!input.placed.resistor) {
    errors.push({
      en: 'Place the 220Ω resistor to protect the LED from burning out.',
      hi: 'LED को जलने से बचाने के लिए 220Ω रेजिस्टर लगाएँ।',
      mr: 'LED जळू नये म्हणून 220Ω रेझिस्टर लावा.',
      hinglish: 'LED bachane ke liye 220Ω resistor breadboard par lagao.',
    });
  }

  const g = buildGraph(input.wires);

  // Power rails (allows direct or breadboard-rail routing)
  const sensorPowered =
    isConnected(g, 'esp:3V3', 'sensor:VCC') || isConnected(g, 'esp:5V', 'sensor:VCC');
  const sensorGrounded = isConnected(g, 'esp:GND', 'sensor:GND');

  if (input.placed.esp32 && input.placed.sensor) {
    if (!sensorPowered) {
      errors.push({
        en: `${proj.sensorName} VCC needs 3V3 or 5V power from the ESP32.`,
        hi: `${proj.sensorName} VCC को ESP32 के 3V3 या 5V पिन से जोड़ें।`,
        mr: `${proj.sensorName} VCC ला ESP32 च्या 3V3 किंवा 5V ला जोडा.`,
        hinglish: `${proj.sensorName} VCC ko ESP32 ke 3V3 ya 5V se wire karo.`,
      });
    }
    if (!sensorGrounded) {
      errors.push({
        en: `${proj.sensorName} GND is not connected to ESP32 GND.`,
        hi: `${proj.sensorName} GND को ESP32 के GND से जोड़ें।`,
        mr: `${proj.sensorName} GND ला ESP32 च्या GND ला जोडा.`,
        hinglish: `${proj.sensorName} GND abhi ESP32 GND se connected nahi hai.`,
      });
    }
  }

  let matchedSensorPin: string | null = null;
  for (const pin of proj.allowedSensorPins) {
    if (isConnected(g, `esp:${pin}`, `sensor:${proj.sensorPin}`)) {
      matchedSensorPin = pin;
      break;
    }
  }
  if (input.placed.esp32 && input.placed.sensor && !matchedSensorPin) {
    errors.push({
      en: `Connect ${proj.sensorName} ${proj.sensorPin} to ${proj.allowedSensorPins.join(' or ')}.`,
      hi: `${proj.sensorName} ${proj.sensorPin} को ${proj.allowedSensorPins.join(' या ')} से जोड़ें।`,
      mr: `${proj.sensorName} ${proj.sensorPin} ला ${proj.allowedSensorPins.join(' किंवा ')} ला जोडा.`,
      hinglish: `${proj.sensorName} ${proj.sensorPin} ko ${proj.allowedSensorPins.join(' ya ')} se jodo.`,
    });
  }

  let matchedLedPin: string | null = null;
  let hasResistorInSeries = false;
  for (const pin of proj.allowedLedPins) {
    const anodeToGpio = isConnected(g, `esp:${pin}`, 'led:A');
    const directResAnode =
      (isConnected(g, `esp:${pin}`, 'res:1') && isConnected(g, 'res:2', 'led:A')) ||
      (isConnected(g, `esp:${pin}`, 'res:2') && isConnected(g, 'res:1', 'led:A'));
    if (anodeToGpio || directResAnode) {
      matchedLedPin = pin;
      if (directResAnode) hasResistorInSeries = true;
      break;
    }
  }

  const cathodeToGndThroughRes =
    (isConnected(g, 'led:K', 'res:1') && isConnected(g, 'res:2', 'esp:GND')) ||
    (isConnected(g, 'led:K', 'res:2') && isConnected(g, 'res:1', 'esp:GND'));
  const cathodeDirectGnd = isConnected(g, 'led:K', 'esp:GND');
  if (cathodeToGndThroughRes) hasResistorInSeries = true;

  if (input.placed.esp32 && input.placed.led) {
    if (!matchedLedPin) {
      errors.push({
        en: `Connect LED Anode (+) to ${proj.allowedLedPins.join(', ')} (with 220Ω resistor).`,
        hi: `LED Anode (+) को ${proj.allowedLedPins.join(', ')} में से किसी पिन से जोड़ें।`,
        mr: `LED Anode (+) ला ${proj.allowedLedPins.join(', ')} पैकी एका पिनला जोडा.`,
        hinglish: `LED Anode (+) ko ${proj.allowedLedPins.join(', ')} mein se kisi pin se jodo.`,
      });
    }
    if (!cathodeToGndThroughRes && !cathodeDirectGnd) {
      errors.push({
        en: 'LED Cathode (-) must return to ESP32 GND (ideally via the 220Ω resistor).',
        hi: 'LED Cathode (-) को GND से जोड़ना ज़रूरी है।',
        mr: 'LED Cathode (-) ला GND ला जोडणे आवश्यक आहे.',
        hinglish: 'LED Cathode (-) ko ESP32 GND se return path do.',
      });
    } else if (!hasResistorInSeries) {
      errors.push({
        en: 'Short-circuit warning: LED has no 220Ω resistor in series—add it between GPIO->Anode or Cathode->GND.',
        hi: 'चेतावनी: LED के साथ 220Ω रेजिस्टर सीरीज़ में नहीं जुड़ा है!',
        mr: 'इशारा: LED सोबत 220Ω रेझिस्टर सिरीजमध्ये जोडलेला नाही!',
        hinglish: 'Warning: LED ke series mein 220Ω resistor nahi hai—burnout risk!',
      });
    }
  }

  if (!input.placed.usb) {
    errors.push({
      en: 'USB cable is unplugged—plug ESP32 into the laptop before uploading.',
      hi: 'USB केबल नहीं लगी है—अपलोड से पहले ESP32 को लैपटॉप से जोड़ें।',
      mr: 'USB केबल लावलेली नाही—अपलोड करण्यापूर्वी ESP32 लॅपटॉपला जोडा.',
      hinglish: 'USB cable unplugged hai—upload se pehle ESP32 ko laptop se connect karo.',
    });
  }

  // Static validation of player-edited Arduino code
  const code = input.code;
  const ledPinMatch = code.match(/LED_PIN\s*=\s*(\d+)/);
  const codeLedNum = ledPinMatch ? ledPinMatch[1] : null;
  const sensorPinMatch = code.match(/SENSOR_PIN\s*=\s*(\d+)/);
  const codeSensorNum = sensorPinMatch ? sensorPinMatch[1] : null;

  if (matchedLedPin && codeLedNum && `GPIO${codeLedNum}` !== matchedLedPin) {
    errors.push({
      en: `Code sets LED_PIN = ${codeLedNum}, but your jumper wire connects LED to ${matchedLedPin}.`,
      hi: `कोड में LED_PIN = ${codeLedNum} है, पर तार ${matchedLedPin} पर जुड़ा है।`,
      mr: `कोडमध्ये LED_PIN = ${codeLedNum} आहे, पण वायर ${matchedLedPin} ला आहे.`,
      hinglish: `Code mein LED_PIN = ${codeLedNum} hai, par wire ${matchedLedPin} pe laga hai!`,
    });
  }
  if (matchedSensorPin && codeSensorNum && `GPIO${codeSensorNum}` !== matchedSensorPin) {
    errors.push({
      en: `Code sets SENSOR_PIN = ${codeSensorNum}, but sensor wire is on ${matchedSensorPin}.`,
      hi: `कोड में SENSOR_PIN = ${codeSensorNum} है, पर सेंसर ${matchedSensorPin} पर है।`,
      mr: `कोडमध्ये SENSOR_PIN = ${codeSensorNum} आहे, पण सेन्सर ${matchedSensorPin} ला आहे.`,
      hinglish: `Code mein SENSOR_PIN = ${codeSensorNum} hai, par sensor wire ${matchedSensorPin} pe hai!`,
    });
  }
  if (!/pinMode\s*\(\s*(LED_PIN|\d+)\s*,\s*OUTPUT\s*\)/.test(code)) {
    errors.push({
      en: 'Code error: pinMode(LED_PIN, OUTPUT) is missing in setup().',
      hi: 'कोड त्रुटि: setup() में pinMode(LED_PIN, OUTPUT) लिखें।',
      mr: 'कोड चूक: setup() मध्ये pinMode(LED_PIN, OUTPUT) लिहा.',
      hinglish: 'Code error: setup() mein pinMode(LED_PIN, OUTPUT) likho.',
    });
  }
  if (!/digitalWrite\s*\(\s*(LED_PIN|\d+)\s*,\s*HIGH\s*\)/.test(code)) {
    errors.push({
      en: 'Code error: call digitalWrite(LED_PIN, HIGH) inside your trigger condition so the LED turns on.',
      hi: 'कोड त्रुटि: ट्रिगर शर्त में digitalWrite(LED_PIN, HIGH) लिखें ताकि LED जले।',
      mr: 'कोड चूक: LED लागण्यासाठी if कंडिशनमध्ये digitalWrite(LED_PIN, HIGH) लिहा.',
      hinglish: 'Code error: trigger if block mein digitalWrite(LED_PIN, HIGH) likho.',
    });
  }

  const voltageReading =
    input.placed.esp32 && sensorPowered ? (isConnected(g, 'esp:5V', 'sensor:VCC') ? 5.0 : 3.3) : 0.0;

  return {
    ok: errors.length === 0,
    errors,
    matchedLedPin,
    matchedSensorPin,
    voltageReading,
  };
}

/* ============================================================================
 * 3. EVERYDAY INTERACTIVE ACTIVITIES (Outfits, Shopping, Study, Tickets, etc.)
 * ========================================================================== */

export interface OutfitOption {
  id: 'blue_shirt' | 'maroon_kurta' | 'olive_tee' | 'white_formal';
  label: LocalizedText;
  top: string;
  topShadow: string;
  bottom: string;
  bottomShadow: string;
  garment: 'shirt_pants' | 'kurta_pants' | 'tee_jeans';
}

export const SHRU_OUTFITS: OutfitOption[] = [
  {
    id: 'blue_shirt',
    label: { en: 'Casual Blue Shirt', hi: 'नीली शर्ट', mr: 'निळा शर्ट', hinglish: 'Casual Blue Shirt' },
    top: '#39617A',
    topShadow: '#264254',
    bottom: '#2C3440',
    bottomShadow: '#1D222B',
    garment: 'shirt_pants',
  },
  {
    id: 'maroon_kurta',
    label: { en: 'Festive Kurta', hi: 'मैरून कुर्ता', mr: 'मरून कुर्ता', hinglish: 'Festive Kurta' },
    top: '#8A3032',
    topShadow: '#5E1E20',
    bottom: '#DFD6C6',
    bottomShadow: '#B5AB99',
    garment: 'kurta_pants',
  },
  {
    id: 'olive_tee',
    label: { en: 'Street Olive Tee', hi: 'ऑलिव टी-शर्ट', mr: 'ऑलिव्ह टी-शर्ट', hinglish: 'Olive T-Shirt' },
    top: '#4A6648',
    topShadow: '#314530',
    bottom: '#323842',
    bottomShadow: '#20242B',
    garment: 'tee_jeans',
  },
  {
    id: 'white_formal',
    label: { en: 'Interview Crisp White', hi: 'इंटरव्यू सफेद शर्ट', mr: 'इंटरव्ह्यू पांढरा शर्ट', hinglish: 'Interview White Shirt' },
    top: '#E7E2D8',
    topShadow: '#BDB6A8',
    bottom: '#2A2F38',
    bottomShadow: '#1A1E24',
    garment: 'shirt_pants',
  },
];

export interface ShopItem {
  id: string;
  label: LocalizedText;
  price: number;
  emoji: string;
}

export const KIRANA_ITEMS: ShopItem[] = [
  { id: 'coriander', label: { en: 'Fresh Coriander', hi: 'ताज़ा धनिया', mr: 'ताजी कोथिंबीर', hinglish: 'Fresh Dhaniya' }, price: 15, emoji: '🌿' },
  { id: 'milk_pouch', label: { en: 'Amul Milk Pouch', hi: 'दूध का पैकेट', mr: 'दुधाची पिशवी', hinglish: 'Milk Pouch' }, price: 34, emoji: '🥛' },
  { id: 'tea_pack', label: { en: 'Assam Chai Patti', hi: 'चाय पत्ती पैक', mr: 'चहापत्ती पॅक', hinglish: 'Chai Patti' }, price: 65, emoji: '🍵' },
  { id: 'sugar_kg', label: { en: 'Sugar (500g)', hi: 'शक्कर (500g)', mr: 'साखर (500g)', hinglish: 'Shakkar (500g)' }, price: 28, emoji: '🧂' },
  { id: 'biscuits', label: { en: 'Parle-G Pack', hi: 'पारले-जी पैकेट', mr: 'पार्ले-जी पुडा', hinglish: 'Parle-G Biscuits' }, price: 10, emoji: '🍪' },
];

export interface StudyQuestion {
  id: string;
  prompt: LocalizedText;
  options: { id: string; text: string; correct: boolean }[];
  explanation: LocalizedText;
}

export const STUDY_QUESTIONS: StudyQuestion[] = [
  {
    id: 'q_res',
    prompt: {
      en: 'Why do we put a 220Ω resistor in series with an LED on an ESP32 pin?',
      hi: 'ESP32 पिन पर LED के साथ 220Ω रेजिस्टर क्यों लगाते हैं?',
      mr: 'ESP32 पिनवर LED सोबत 220Ω रेझिस्टर का लावतात?',
      hinglish: 'ESP32 pin pe LED ke saath 220Ω resistor kyun lagate hain?',
    },
    options: [
      { id: 'a', text: 'To limit current and protect LED/GPIO', correct: true },
      { id: 'b', text: 'To double the voltage to 6.6V', correct: false },
      { id: 'c', text: 'To enable Wi-Fi antenna range', correct: false },
    ],
    explanation: {
      en: 'Correct! Without current limiting, the LED draws too much current and can burn out.',
      hi: 'सही! करंट सीमित न करने पर LED और GPIO दोनों खराब हो सकते हैं।',
      mr: 'बरोबर! करंट मर्यादित न ठेवल्यास LED जळू शकते.',
      hinglish: 'Correct! Current limit nahi kiya toh LED burnout ho jaati hai.',
    },
  },
  {
    id: 'q_adc',
    prompt: {
      en: 'Which ESP32 pin is best suited for reading an analog LDR sensor (ADC1)?',
      hi: 'एनालॉग LDR सेंसर पढ़ने के लिए कौन सा ESP32 पिन सबसे बेहतर है?',
      mr: 'अॅनालॉग LDR सेन्सर वाचण्यासाठी कोणता ESP32 पिन योग्य आहे?',
      hinglish: 'Analog LDR sensor read karne ke liye kaun sa ESP32 pin best hai?',
    },
    options: [
      { id: 'a', text: 'GND', correct: false },
      { id: 'b', text: 'GPIO34 (ADC1_CH6)', correct: true },
      { id: 'c', text: '5V VIN', correct: false },
    ],
    explanation: {
      en: 'Spot on! GPIO34 is an input-only ADC1 pin that works even when Wi-Fi is active.',
      hi: 'बिल्कुल सही! GPIO34 इनपुट-ओनली ADC1 पिन है जो Wi-Fi के साथ भी चलता है।',
      mr: 'अचूक! GPIO34 ही ADC1 पिन वाय-फाय सुरू असतानाही काम करते.',
      hinglish: 'Spot on! GPIO34 input-only ADC1 pin hai, Wi-Fi ke saath bhi accurate.',
    },
  },
];

export interface TrainTicketOption {
  id: 'dadar_ii' | 'churchgate_ii' | 'churchgate_i';
  dest: LocalizedText;
  label: LocalizedText;
  fare: number;
}

export const TICKET_OPTIONS: TrainTicketOption[] = [
  {
    id: 'dadar_ii',
    dest: { en: 'Dadar (II Class)', hi: 'दादर (द्वितीय श्रेणी)', mr: 'दादर (द्वितीय श्रेणी)', hinglish: 'Dadar (II Class)' },
    label: { en: 'Single Return · II Class', hi: 'लोकल टिकट · II क्लास', mr: 'लोकल तिकीट · II क्लास', hinglish: 'Single · II Class' },
    fare: 5,
  },
  {
    id: 'churchgate_ii',
    dest: { en: 'Marine Lines (II Class)', hi: 'मरीन लाइन्स (II क्लास)', mr: 'मरीन लाईन्स (II क्लास)', hinglish: 'Marine Lines (II Class)' },
    label: { en: 'Single · II Class', hi: 'सिंगल · II क्लास', mr: 'सिंगल · II क्लास', hinglish: 'Single · II Class' },
    fare: 10,
  },
  {
    id: 'churchgate_i',
    dest: { en: 'Marine Lines (I Class)', hi: 'मरीन लाइन्स (I क्लास)', mr: 'मरीन लाईन्स (I क्लास)', hinglish: 'Marine Lines (I Class)' },
    label: { en: 'First Class Comfort', hi: 'फर्स्ट क्लास टिकट', mr: 'फर्स्ट क्लास तिकीट', hinglish: 'First Class' },
    fare: 55,
  },
];

export function formatVoiceProviderLabel(
  provider: 'gemini' | 'browser' | 'idle' | 'error',
  locale: Locale,
): string {
  const labels: Record<'gemini' | 'browser' | 'idle' | 'error', LocalizedText> = {
    gemini: {
      en: 'Gemini Voice',
      hi: 'जेमिनी वॉइस',
      mr: 'जेमिनी व्हॉइस',
      hinglish: 'Gemini Voice',
    },
    browser: {
      en: 'Browser Voice (Fallback)',
      hi: 'ब्राउज़र वॉइस (फ़ॉलबैक)',
      mr: 'ब्राउझर व्हॉइस (फॉलबॅक)',
      hinglish: 'Browser Voice (Fallback)',
    },
    idle: {
      en: 'Voice Ready',
      hi: 'वॉइस तैयार',
      mr: 'व्हॉइस तयार',
      hinglish: 'Voice Ready',
    },
    error: {
      en: 'Voice Unavailable',
      hi: 'वॉइस अनुपलब्ध',
      mr: 'व्हॉइस उपलब्ध नाही',
      hinglish: 'Voice Unavailable',
    },
  };
  return labels[provider][locale];
}
