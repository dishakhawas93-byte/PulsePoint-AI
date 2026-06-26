import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { Report, Comment, Severity, Urgency, IssueStatus } from "./src/types";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload size to handle base64 image uploads
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Define data path for persistence
const DATA_DIR = path.resolve(process.cwd(), "data");
const REPORTS_FILE = path.join(DATA_DIR, "reports.json");
const DELETED_REPORTS_FILE = path.join(DATA_DIR, "deleted_reports.json");

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  } else {
    console.warn("⚠️ Warning: GEMINI_API_KEY environment variable is not defined.");
  }
} catch (err) {
  console.error("❌ Failed to initialize GoogleGenAI:", err);
}

// Initial seed reports to populate the community dashboard on first load
const SEED_REPORTS: Report[] = [
  {
    id: "rep_1",
    title: "Hazardous Pothole on Sector 4 Main Road",
    description: "A deep, waterlogged pothole right in the middle of Sector 4 crossroads. Already caused two two-wheeler riders to lose balance last night. Highly dangerous during rainfall.",
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 28.6139,
      lng: 77.2090,
      address: "Crossroads, Sector 4, New Delhi, Delhi 110001"
    },
    category: "Pothole & Road Damage",
    severity: "High",
    urgency: "Immediate Action",
    communityImpact: "Disrupts standard transit for daily commuters, causing severe safety risks for motorcyclists and potential suspension damage to school buses passing through this route.",
    communityImpactScore: 88,
    priorityScore: 9,
    responsibleAuthority: "Municipal Corporation Public Works Department (PWD)",
    actionPlan: [
      "Secure the site with orange safety cones/barricades to alert vehicles.",
      "Drain accumulated water from the pothole cavity.",
      "Fill cavity with asphalt-concrete cold mix as a quick temporary fix.",
      "Execute permanent road milling and hot-mix patching during dry hours."
    ],
    complaintEnglish: "Subject: Urgent Road Hazard Report - Sector 4 Main Road Pothole\n\nDear Municipal Commissioner,\n\nI am writing to formally report a dangerous pothole located at the Sector 4 crossroads, New Delhi. This pothole is extremely deep, waterlogged, and highly prone to causing major accidents. Already, multiple motorcyclists have met with minor slips here. \n\nWe request your department to dispatch a road repair unit to fill this cavity immediately before a fatal accident occurs.\n\nSincerely,\nConcerned Citizen (PulsePoint AI)",
    complaintHindi: "विषय: सेक्टर ४ मुख्य मार्ग पर खतरनाक गड्ढे की तत्काल मरम्मत हेतु शिकायत\n\nप्रिय नगर आयुक्त,\n\nमैं सेक्टर ४ मुख्य चौराहे पर स्थित एक बेहद गहरे और खतरनाक गड्ढे की रिपोर्ट करने के लिए लिख रहा हूँ। बारिश के पानी से भरे होने के कारण यह गड्ढा दूर से दिखाई नहीं देता है, जिससे दुर्घटना की भारी संभावना बनी हुई है। कल रात ही दो मोटर-साइकिल चालक यहाँ फिसलने से बाल-बाल बचे हैं।\n\nहम आपसे अनुरोध करते हैं कि इस मार्ग पर किसी बड़ी दुर्घटना से बचने के लिए संबंधित विभाग को तुरंत पैच-वर्क और डामरीकरण के आदेश जारी करें।\n\nभवदीय,\nजागरूक नागरिक (पल्सपॉइंट एआई)",
    status: "In Progress",
    upvotes: 42,
    upvotedBy: ["127.0.0.1", "10.0.0.1"],
    comments: [
      {
        id: "com_1",
        author: "Aman Sharma",
        text: "I live nearby. Yesterday, an auto-rickshaw almost flipped over. PWD needs to act fast!",
        createdAt: "2026-06-24T10:30:00Z"
      },
      {
        id: "com_2",
        author: "Meera Nair",
        text: "Good to see status is 'In Progress'. I saw PWD team inspecting the site this morning.",
        createdAt: "2026-06-24T16:15:00Z"
      }
    ],
    createdAt: "2026-06-23T08:00:00Z",
    reportedBy: "Aman Sharma"
  },
  {
    id: "rep_2",
    title: "Malfunctioning Streetlights near Community Park",
    description: "An entire stretch of four streetlights has been dark for a week. The park perimeter is completely pitch black after 7 PM, raising serious safety concerns for women and elderly evening walkers.",
    imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 19.0760,
      lng: 72.8777,
      address: "Park Avenue Road, Bandra West, Mumbai, Maharashtra 400050"
    },
    category: "Broken Streetlight",
    severity: "Medium",
    urgency: "Urgent",
    communityImpact: "Increases risk of pedestrian accidents and petty crimes (like purse snatching or harassment) in a high-density family neighborhood.",
    communityImpactScore: 74,
    priorityScore: 7,
    responsibleAuthority: "City Electricity Distribution Authority (CEDA) - Public Lighting Cell",
    actionPlan: [
      "Perform line-fault testing on the Sector 2 feed pillar.",
      "Inspect individual photoelectric controller units on lamp posts.",
      "Replace dead 120W LED bulbs on pole numbers SL-102 to SL-105.",
      "Check timer control synchronization to ensure automatic turn-on."
    ],
    complaintEnglish: "Subject: Maintenance Request for Non-functional Streetlights on Park Avenue Road\n\nDear Sir/Madam,\n\nI would like to bring to your attention that four consecutive streetlights on Park Avenue Road, adjoining the Community Park, have been dead for the past seven days. This lack of light has made the entire area unsafe for residents walking back home after dusk.\n\nKindly send an electrical repair technician to check the wiring and replace the burnt-out LED lamps as soon as possible.\n\nRegards,\nBandra Residents Association",
    complaintHindi: "विषय: पार्क एवेन्यू रोड पर बंद स्ट्रीटलाइट्स को चालू कराने हेतु अनुरोध\n\nप्रिय महोदय/महोदया,\n\nमैं आपका ध्यान पार्क एवेन्यू रोड (कम्युनिटी पार्क के पास) की ओर आकर्षित करना चाहता हूँ, जहाँ लगातार चार स्ट्रीटलाइट्स पिछले एक हफ्ते से बंद पड़ी हैं। अंधेरा होने की वजह से पार्क के आसपास असामाजिक तत्वों का जमावड़ा होने लगा है और महिलाओं की सुरक्षा को लेकर चिंता बढ़ गई है।\n\nकृपया विद्युत विभाग से तकनीशियन भेजकर इन खराब लाइट्स के बल्ब बदलवाने तथा लाइन फॉल्ट को ठीक कराने की कृपा करें।\n\nसादर,\nबांद्रा रेसिडेंट्स एसोसिएशन",
    status: "Reported",
    upvotes: 28,
    upvotedBy: ["127.0.0.1"],
    comments: [
      {
        id: "com_3",
        author: "Karan Johar",
        text: "Extremely risky place at night. Dark streets invite trouble. Let's keep upvoting this report.",
        createdAt: "2026-06-24T19:40:00Z"
      }
    ],
    createdAt: "2026-06-24T09:12:00Z",
    reportedBy: "Meera Nair"
  },
  {
    id: "rep_3",
    title: "Overflowing Garbage Dumpster on Gandhi Marg",
    description: "The municipal garbage container has not been cleared for over four days. Street animals are scattering the waste everywhere, causing a terrible stench and creating a breeding ground for mosquitoes.",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 12.9716,
      lng: 77.5946,
      address: "Metro Station Exit, Gandhi Marg, Bengaluru, Karnataka 560001"
    },
    category: "Garbage & Sanitation",
    severity: "Medium",
    urgency: "Urgent",
    communityImpact: "Presents severe sanitary hazards, threat of vector-borne disease outbreaks, and bad visual aesthetics near a busy public transit entrance.",
    communityImpactScore: 82,
    priorityScore: 8,
    responsibleAuthority: "City Municipal Solid Waste Management Wing",
    actionPlan: [
      "Deploy a compact garbage compactor truck to fully empty the dumpster.",
      "Conduct pressure-washing and chemical sanitization of the surrounding concrete pad.",
      "Install local warning signs strictly prohibiting littering outside the bin.",
      "Adjust the collection frequency of this high-traffic bin to daily clearance."
    ],
    complaintEnglish: "Subject: Urgently Report Overflowing Public Bin - Gandhi Marg Metro Station\n\nDear Sanitation Officer,\n\nThis is to notify you of an overflowing municipal dumpster directly outside the Gandhi Marg Metro Station exit. Due to non-clearance for four days, garbage is spilled all over the footpath, creating unhygienic conditions and an unbearable smell.\n\nWe request an immediate pick-up and sanitization of this spot.\n\nBest regards,\nDaily Commuters Group",
    complaintHindi: "विषय: गांधी मार्ग मेट्रो स्टेशन के पास कचरा संचय और दुर्गंध की समस्या\n\nप्रिय मुख्य स्वच्छता अधिकारी,\n\nहम आपका ध्यान गांधी मार्ग मेट्रो स्टेशन निकास के बाहर रखे कचरा पात्र की ओर दिलाना चाहते हैं, जो पिछले ४ दिनों से खाली नहीं किया गया है। आवारा पशुओं द्वारा कचरे को फुटपाथ पर फैला दिया गया है जिससे डेंगू और मलेरिया का खतरा बढ़ रहा है।\n\nकृपया स्वच्छता वाहन भेजकर इस कचरे को उठवाने और क्षेत्र में कीटनाशक छिड़काव करवाने की तत्काल व्यवस्था करें।\n\nधन्यवाद,\nदैनिक यात्री संघ",
    status: "Resolved",
    upvotes: 56,
    upvotedBy: ["127.0.0.1", "192.168.1.1"],
    comments: [
      {
        id: "com_4",
        author: "Ritu Verma",
        text: "Thank you to PulsePoint AI and the sanitation staff. This has been fully cleared now!",
        createdAt: "2026-06-24T12:00:00Z"
      }
    ],
    createdAt: "2026-06-22T11:45:00Z",
    reportedBy: "Ritu Verma"
  },
  {
    id: "rep_4",
    title: "Disastrous Pothole Crater on Sector 9 Expressway",
    description: "A huge, deep trench/pothole has opened up in the middle lane of the expressway. It is filled with gravel and rain water, causing extreme traffic bottlenecks and immediate safety danger.",
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 28.6239,
      lng: 77.2090,
      address: "Sector 9 Expressway, Dwarka, New Delhi, Delhi 110075"
    },
    category: "Pothole & Road Damage",
    severity: "Critical",
    urgency: "Immediate Action",
    communityImpact: "Creates catastrophic risk for high-speed vehicles. Two motorcycles crashed trying to dodge this trench. Massive peak-hour gridlocks.",
    communityImpactScore: 96,
    priorityScore: 10,
    responsibleAuthority: "National Highways Authority & Municipal PWD",
    actionPlan: [
      "Deploy alert beacon signages 50 meters ahead of the hazard point.",
      "Clear the stagnant water and asphalt debris using vacuum equipment.",
      "Apply quick-setting concrete polymer emulsion compound for instant base reinforcement.",
      "Complete thermal hot-mix asphalt sealing with modern roller machinery."
    ],
    complaintEnglish: "Subject: Emergency Repair Needed - Deep Crater on Sector 9 Expressway\n\nDear Chief Engineer,\n\nThis is to formally escalate a critical safety hazard on Sector 9 Expressway. A massive pothole of approximately 1.5 meters wide has formed, posing an active threat to passenger vehicles and commuter motorbikes. There have already been reports of structural vehicle damage and near-miss collisions.\n\nPlease authorize an immediate road maintenance crew to execute hot-mix repairs.\n\nSincerely,\nPulsePoint AI Citizen Safety Agent",
    complaintHindi: "विषय: सेक्टर ९ एक्सप्रेसवे पर गहरे जानलेवा गड्ढे की तत्काल मरम्मत हेतु आपातकालीन शिकायत\n\nप्रिय मुख्य अभियंता,\n\nमैं इस पत्र के माध्यम से सेक्टर ९ एक्सप्रेसवे पर उत्पन्न एक अत्यंत गंभीर सड़क खतरे की ओर आपका ध्यान आकर्षित करना चाहता हूँ। मार्ग के बीचों-बीच लगभग १.५ मीटर चौड़ा एक बहुत ही गहरा गड्ढा बन गया है, जो वाहनों और विशेष रूप से दोपहिया चालकों के लिए दुर्घटना का सीधा कारण बन रहा है। यहाँ पहले ही वाहनों के क्षतिग्रस्त होने की सूचना मिल चुकी है।\n\nअनुरोध है कि किसी बड़ी अनहोनी से बचने के लिए तुरंत मरम्मत दल भेजकर हॉट-मिक्स डामरीकरण कार्य पूर्ण कराएं।\n\nभवदीय,\nपल्सपॉइंट एआई नागरिक सुरक्षा प्रहरी",
    status: "Reported",
    upvotes: 75,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T14:20:00Z",
    reportedBy: "Aman Sharma"
  },
  {
    id: "rep_5",
    title: "Illegal Industrial Waste Dumping at Green View Ward",
    description: "Uncontrolled heap of commercial plastic, electronic parts, and organic garbage dumped at the entrance of Green View Residential Area. Foul smell and toxic runoff.",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 12.9716,
      lng: 77.5946,
      address: "Gate 2, Green View Residency, Indiranagar, Bengaluru 560038"
    },
    category: "Garbage & Sanitation",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Extreme sanitary risks for children and elderly. Severe airborne stench and toxic drainage into nearby stormwater drains. Animal scattering is worsening conditions.",
    communityImpactScore: 89,
    priorityScore: 9,
    responsibleAuthority: "Municipal Solid Waste Management Department",
    actionPlan: [
      "Dispatch heavy skip-loader trucks to completely clear the pile.",
      "Execute mechanical power-scrubbing with disinfectant chemicals.",
      "Install night-vision CCTV cameras to deter further unauthorized commercial dumping.",
      "Reposition the local dumpster with high-frequency collections."
    ],
    complaintEnglish: "Subject: Unlawful Garbage Dumping & Unhygienic Conditions at Green View Ward\n\nDear Health Officer,\n\nI am writing to report the illegal dumping of toxic commercial waste and plastic refuse directly outside the entrance of Green View Ward. This has triggered an active health hazard, drawing disease-carrying rodents and a continuous foul odor. Residents, particularly seniors and young children, are at elevated risk.\n\nWe request immediate waste clearing and disinfection of this area.\n\nSincerely,\nPulsePoint AI Health Sentinel",
    complaintHindi: "विषय: ग्रीन व्यू वार्ड के प्रवेश द्वार पर अवैध औद्योगिक कचरा डंपिंग एवं अस्वच्छता की शिकायत\n\nप्रिय मुख्य स्वास्थ्य अधिकारी,\n\nमैं ग्रीन व्यू वार्ड के मुख्य द्वार पर व्यावसायिक कचरे और प्लास्टिक के मलबे के अवैध रूप से जमा होने की अत्यंत गंभीर समस्या दर्ज करा रहा हूँ। इस स्थान पर कचरे के सड़ने से अत्यंत तीव्र दुर्गंध आ रही है और आवारा पशुओं के कारण संक्रामक बीमारियों के फैलने का खतरा पैदा हो गया है। स्थानीय निवासी इस स्थिति से बेहद चिंतित हैं।\n\nकृपया जल्द से जल्द स्वच्छता वाहन भेजकर इस कचरे को उठवाने और क्षेत्र को विसंक्रमित (sanitize) कराने का कष्ट करें।\n\nभवदीय,\nपल्सपॉइंट एआई स्वास्थ्य प्रहरी",
    status: "In Progress",
    upvotes: 34,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T11:05:00Z",
    reportedBy: "Meera Nair"
  },
  {
    id: "rep_6",
    title: "Severe Torrential Waterlogging at Lajpat Nagar Subway",
    description: "Heavy rain has flooded the pedestrian subway and surrounding streets under the Lajpat Nagar flyover. Water levels have reached 2 feet, completely halting pedestrian access.",
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 28.5682,
      lng: 77.2410,
      address: "Lajpat Nagar Metro Subway Exit, New Delhi 110024"
    },
    category: "Waterlogging & Flooding",
    severity: "Critical",
    urgency: "Immediate Action",
    communityImpact: "Completely cuts off commuter entry to metro station. Poses severe electrocution hazard due to submerged junction boxes. Pedestrians are forced to cross busy high-speed highways above.",
    communityImpactScore: 95,
    priorityScore: 10,
    responsibleAuthority: "Urban Drainage & Sewerage Board",
    actionPlan: [
      "Deploy high-capacity mobile diesel dewatering pump units to clear the subway.",
      "Inspect and clear choked filter screens at the primary drainage outfall.",
      "Isolate electrical distribution boards within 10 meters of the flood level to prevent short-circuits.",
      "Conduct high-pressure silt cleaning to restore proper permanent sewer flow."
    ],
    complaintEnglish: "Subject: Dangerous Waterlogging and Subway Inundation - Lajpat Nagar Metro Exit\n\nDear Drainage Commissioner,\n\nThis is an urgent safety escalation regarding severe waterlogging at the Lajpat Nagar Pedestrian Subway exit. Torrential rainwater has collected up to 2 feet deep, creating an impassable barrier for thousands of metro commuters. Furthermore, submerged power lines pose an active threat of electrocution.\n\nWe request dewatering pump deployment and drainage desilting immediately.\n\nSincerely,\nPulsePoint AI Emergency Liaison",
    complaintHindi: "विषय: लाजपत नगर मेट्रो सबवे के पास गंभीर जलभराव एवं सुरक्षा संकट की शिकायत\n\nप्रिय जल निकासी आयुक्त,\n\nमैं लाजपत नगर सबवे के पास हुए अत्यधिक जलभराव की गंभीर समस्या के संबंध में आपका ध्यान आकर्षित करना चाहता हूँ। बारिश के पानी की निकासी न होने के कारण यहाँ २ फीट से अधिक गहरा पानी भर गया है, जिससे सबवे पूरी तरह बंद हो गया है। हजारों यात्रियों को मजबूरन व्यस्त हाइवे पार करना पड़ रहा है, और बिजली के खंभों से करंट फैलने का खतरा भी बना हुआ है।\n\nहम सबवे से पानी निकालने के लिए तत्काल हेवी-डूटी पंप तैनात करने तथा सीवर लाइनों की सफाई कराने का अनुरोध करते हैं।\n\nभवदीय,\nपल्सपॉइंट एआई आपातकालीन संपर्क सूत्र",
    status: "In Progress",
    upvotes: 61,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T09:15:00Z",
    reportedBy: "Aman Sharma"
  },
  {
    id: "rep_7",
    title: "Complete Dark Zone - Non-Functional Lights on Outer Ring Lane",
    description: "Six consecutive streetlights on Outer Ring Lane (behind Community Girls College) are completely dead. The entire corridor is pitch black, making it highly unsafe.",
    imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 19.0810,
      lng: 72.8880,
      address: "Outer Ring Lane, Bandra Kurla Complex, Mumbai 400051"
    },
    category: "Broken Streetlight",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Severe threat to female students and late-night commuters. Heightened incidence of snatching and general public vulnerability.",
    communityImpactScore: 84,
    priorityScore: 8,
    responsibleAuthority: "Municipal Energy & Lighting Cell",
    actionPlan: [
      "Mobilize a cherry-picker hydraulic ladder lift truck to check overhead cables.",
      "Conduct circuit loop checks at the main electrical distribution pillar.",
      "Replace all legacy halogen light sources with high-efficiency 150W energy-saving LED fixtures.",
      "Install computerized twilight lux sensors to automate light activation times."
    ],
    complaintEnglish: "Subject: Repair Request - Six Non-Functional Streetlights on Outer Ring Lane\n\nDear Lighting Superintendent,\n\nI wish to report a critical maintenance breakdown on Outer Ring Lane behind the Community Girls College. Six consecutive streetlight units have failed to operate for the last 10 days. This has resulted in a total black zone, increasing safety concerns for female students returning late and commuters.\n\nPlease dispatch an electrical utility crew to replace the bulbs and restore lighting immediately.\n\nBest regards,\nPulsePoint AI Public Safety Representative",
    complaintHindi: "विषय: आउटर रिंग लेन पर बंद पड़ी स्ट्रीटलाइट्स को दुरुस्त करने हेतु शिकायत\n\nप्रिय विद्युत अधीक्षक,\n\nमैं कम्युनिटी गर्ल्स कॉलेज के पीछे आउटर रिंग लेन मार्ग पर बिजली की विफलता के संबंध में शिकायत दर्ज कराना चाहता हूँ। यहाँ सड़क पर लगातार ६ स्ट्रीटलाइट्स पिछले १० दिनों से पूरी तरह बंद हैं। रात के समय पूरा मार्ग घने अंधेरे में डूब जाता है जिससे छात्राओं और कामकाजी महिलाओं की सुरक्षा दांव पर लगी हुई है।\n\nआपसे विनम्र अनुरोध है कि तुरंत विद्युत तकनीशियनों को भेजकर इन बंद पड़ी लाइट्स के बल्ब बदलवाएं और लाइट चालू कराएं।\n\nसादर,\nपल्सपॉइंट एआई जनसुरक्षा प्रकोष्ठ",
    status: "Reported",
    upvotes: 49,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-24T21:30:00Z",
    reportedBy: "Meera Nair"
  },
  {
    id: "rep_8",
    title: "Open Main Drainage Canal near Primary School Entrance",
    description: "A broken concrete cover slab has left a wide section of the primary stormwater drain completely open directly next to the school gate. Highly dangerous for children.",
    imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 22.5726,
      lng: 88.3639,
      address: "Gate 1 Entrance, Park Street Primary Academy, Kolkata 700016"
    },
    category: "Drainage & Sewerage",
    severity: "Critical",
    urgency: "Immediate Action",
    communityImpact: "Immediate structural threat to school-going children and pedestrians. During waterlogging, this open pit is invisible and could lead to fatal accidents.",
    communityImpactScore: 98,
    priorityScore: 10,
    responsibleAuthority: "Municipal Sanitation and Sewage Engineering Directorate",
    actionPlan: [
      "Install standard highly-visible warning barricades and protective mesh around the open canal immediately.",
      "Measure and design custom high-durability reinforced concrete slab coverings.",
      "Bring crane machinery to safely transport and position the new heavy slabs.",
      "Seal the joints to guarantee structural longevity and load-bearing safety."
    ],
    complaintEnglish: "Subject: Dangerous Open Stormwater Drain Directly Outside Primary School Gate\n\nDear Municipal Engineer,\n\nThis is an extreme emergency report. A heavy concrete cover slab of the main stormwater drainage canal outside Park Street Primary Academy has collapsed, leaving a 2-meter deep open trench. Children and parents are passing within inches of this dangerous drop every day.\n\nPlease order immediate temporary barricading followed by slab replacement.\n\nSincerely,\nPulsePoint AI Child Safety Liaison",
    complaintHindi: "विषय: प्राइमरी स्कूल प्रवेश द्वार के पास खुले गहरे सीवर/नाले की शिकायत\n\nप्रिय मुख्य नगर अभियंता,\n\nयह शिकायत एक अत्यंत गंभीर आपातकालीन स्थिति के संबंध में है। पार्क स्ट्रीट प्राइमरी एकेडमी के प्रवेश द्वार के ठीक बाहर मुख्य जल निकासी नाले की कंक्रीट की भारी स्लैब टूटकर गिर गई है, जिससे लगभग २ मीटर गहरा खुला गड्ढा बन गया है। छोटे बच्चे हर समय यहाँ दुर्घटनाग्रस्त हो सकते हैं।\n\nहम आपसे अनुरोध करते हैं कि स्थल की सुरक्षा के लिए तुरंत मजबूत बैरिकेड लगवाने और नई कंक्रीट स्लैब डलवाने की कृपा करें।\n\nभवदीय,\nपल्सपॉइंट एआई बाल सुरक्षा प्रहरी",
    status: "Reported",
    upvotes: 88,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T15:45:00Z",
    reportedBy: "Ritu Verma"
  },
  {
    id: "rep_9",
    title: "Broken Water Pipeline and Flooding on Sector 15 Boulevard",
    description: "A high-pressure primary clean water pipe has ruptured on Sector 15 Boulevard. Millions of liters of potable water are being wasted, flooding the entire street and causing severe low-pressure in surrounding wards.",
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 13.0827,
      lng: 80.2707,
      address: "Sector 15 Boulevard, near Central Library, Chennai 600008"
    },
    category: "Waterlogging & Flooding",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Deprives thousands of households of daily drinking water. Severe localized street flooding has stalled light motor vehicles and caused road erosions.",
    communityImpactScore: 86,
    priorityScore: 8,
    responsibleAuthority: "Metro Water Supply & Sewerage Board",
    actionPlan: [
      "Isolate and close the primary valve upstream of the rupture to halt flooding.",
      "Excate the road surface surrounding the burst section carefully.",
      "Cut away the fractured cast-iron pipe segment and weld high-durability steel sleeve coupling.",
      "Restore water pressure gradually and backfill the excavation site with aggregate."
    ],
    complaintEnglish: "Subject: Potable Water Wastage and Street Flooding - Sector 15 Boulevard\n\nDear Executive Engineer,\n\nWe are reporting a severe high-pressure water pipeline burst on Sector 15 Boulevard near the Central Library. Fresh drinking water is gushing out with force, flooding the main road and disrupting traffic. Neighboring residential societies are experiencing complete loss of supply.\n\nPlease shut down the main valve and initiate emergency pipe welding operations immediately.\n\nBest regards,\nSector 15 Welfare Association",
    complaintHindi: "विषय: सेक्टर १५ बुलेवार्ड पर मुख्य पेयजल पाइपलाइन फटने और जलभराव की शिकायत\n\nप्रिय अधिशाषी अभियंता,\n\nहम सेक्टर १५ बुलेवार्ड (केंद्रीय पुस्तकालय के पास) में एक मुख्य पेयजल पाइपलाइन के फटने की अत्यंत गंभीर समस्या दर्ज कराना चाहते हैं। यहाँ लाखों लीटर पीने का पानी व्यर्थ बहकर पूरी सड़क को जलमग्न कर रहा है, जिससे आसपास के घरों में पानी का दबाव समाप्त हो गया है।\n\nकृपया तुरंत मुख्य गेट-वाल्व बंद कराकर पाइप मरम्मत का कार्य युद्धस्तर पर शुरू कराएं।\n\nसादर,\nसेक्टर १५ कल्याण समिति",
    status: "Reported",
    upvotes: 35,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T08:30:00Z",
    reportedBy: "Aman Sharma"
  },
  {
    id: "rep_10",
    title: "Unsafe Hanging Overhead Power Cables on Market Lane",
    description: "An bundle of high-voltage transmission lines has sagged dangerously, hanging just 6 feet above the commercial walkway in the busy Market Lane area. Loose sparks have been spotted during afternoon hours.",
    imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 22.5726,
      lng: 88.3639,
      address: "Market Lane Alley, Ward 42, Kolkata, West Bengal 700012"
    },
    category: "Public Safety Hazard",
    severity: "Critical",
    urgency: "Immediate Action",
    communityImpact: "Active threat of fatal electrocution to shoppers, store owners, and commercial delivery workers. Sparks present high hazard of structural fire in a congested wooden market canopy.",
    communityImpactScore: 97,
    priorityScore: 10,
    responsibleAuthority: "State Electricity Distribution Company & Fire Safety Wing",
    actionPlan: [
      "Mobilize an emergency electrical grid maintenance crew to turn off power to the block.",
      "Cordon off the Market Lane walking alley with danger tape.",
      "Tension and re-align the sagging high-voltage cable bundle back to the pole insulators.",
      "Replace legacy uninsulated copper links with modern insulated aerial bundled conductors."
    ],
    complaintEnglish: "Subject: Dangerous Sagging High-Voltage Cables - Market Lane Walkway\n\nDear Safety Director,\n\nThis is an emergency alert regarding low-hanging, high-voltage electrical wires in Market Lane. The heavy bundle has slumped to within 6 feet of the pavement, placing thousands of daily pedestrian shoppers at risk of contact. Visible sparking was observed today during light winds.\n\nWe urge you to de-energize the section and secure these overhead cables immediately.\n\nSincerely,\nMarket Traders Union",
    complaintHindi: "विषय: मार्केट लेन में लटकते बिजली के खतरनाक तारों के संबंध में आपातकालीन शिकायत\n\nप्रिय सुरक्षा निदेशक,\n\nहम मार्केट लेन की व्यस्त गली में हवा में लटकते हुए हाई-वोल्टेज बिजली के तारों की ओर आपका तत्काल ध्यान आकर्षित कराना चाहते हैं। यह तार जमीन से मात्र ६ फीट की ऊंचाई पर लटके हैं, जिससे किसी भी राहगीर को करंट लग सकता है। आज दोपहर तारों से चिंगारियां भी निकलती देखी गई हैं।\n\nअनुरोध है कि क्षेत्र की बिजली आपूर्ति को नियंत्रित कर इन तारों को तुरंत ऊंचा और सुरक्षित कराएं ताकि कोई बड़ा हादसा न हो।\n\nभवदीय,\nमार्केट व्यापारी संघ",
    status: "Reported",
    upvotes: 92,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T13:10:00Z",
    reportedBy: "Meera Nair"
  },
  {
    id: "rep_11",
    title: "Abandoned Construction Debris Blockade on Cycle Path",
    description: "A massive mound of broken concrete blocks, heavy reinforcing iron bars, and soil has been dumped on the dedicated bicycle lane and green pathway, forcing cyclists into high-speed traffic lanes.",
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 12.9716,
      lng: 77.5946,
      address: "Ring Road Cycle Corridor, Sector 2, Bengaluru, Karnataka 560038"
    },
    category: "Other Public Welfare",
    severity: "Medium",
    urgency: "Routine",
    communityImpact: "Forces eco-friendly cycle commuters onto the high-speed main road, posing severe collision risks. Promotes illegal dumping of secondary domestic trash on the debris pile.",
    communityImpactScore: 68,
    priorityScore: 6,
    responsibleAuthority: "Municipal Road Engineering & Encroachment Department",
    actionPlan: [
      "Dispatch an enforcement officer to inspect and identify the responsible building developer.",
      "Issue an immediate fine and legal notice to clear the cycle corridor within 48 hours.",
      "Deploy a front-end loader and dumper truck to clear the remaining masonry blocks.",
      "Sweep and restore the cycle lane surface back to clean operational standards."
    ],
    complaintEnglish: "Subject: Obstruction of Dedicated Bicycle Lane - Ring Road Sector 2\n\nDear Ward Inspector,\n\nI am writing to report that a building contractor has illegally dumped a large pile of concrete rubble and rebar debris directly onto the Ring Road cycle lane. Cycle commuters are forced to suddenly merge into fast-moving vehicle lanes, creating an unsafe scenario.\n\nPlease penalize the offender and ensure immediate removal of this blockage.\n\nBest regards,\nBengaluru Cycling Club",
    complaintHindi: "विषय: रिंग रोड सेक्टर २ पर साइकिल ट्रैक पर अवैध मलबे की रुकावट\n\nप्रिय वार्ड निरीक्षक,\n\nहम आपका ध्यान रिंग रोड सेक्टर २ के समर्पित साइकिल ट्रैक पर डाले गए भारी मात्रा में कंक्रीट और सरियों के मलबे की ओर दिलाना चाहते हैं। इस मलबे के कारण साइकिल चालकों को मुख्य सड़क पर तेज गति से चलने वाले वाहनों के बीच जाने पर मजबूर होना पड़ रहा है।\n\nकृपया निर्माण एजेंसी पर जुर्माना लगाएं और इस मार्ग को तुरंत खाली कराने की व्यवस्था करें।\n\nसादर,\nसाइकिल चालक क्लब",
    status: "In Progress",
    upvotes: 19,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T07:20:00Z",
    reportedBy: "Ritu Verma"
  },
  {
    id: "rep_12",
    title: "Overflowing Sewage Spill on Central Market Road",
    description: "A blocked primary trunk sewer line is discharging black, toxic wastewater directly onto the commercial high street of Central Market. The sewage has spread over 50 meters, emitting severe odor.",
    imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 28.6139,
      lng: 77.2090,
      address: "Main Street, Central Market, Lajpat Nagar, New Delhi 110024"
    },
    category: "Drainage & Sewerage",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Creates extreme sanitary hazard for hundreds of market shoppers and food stall workers. Airborne stench is heavily harming local commercial business revenues.",
    communityImpactScore: 87,
    priorityScore: 9,
    responsibleAuthority: "Sewerage Operations and Maintenance Division",
    actionPlan: [
      "Mobilize high-pressure jetting and vacuum sewer suction tanker vehicles to the site.",
      "Insert robotic mechanical cutting tools into the sewer line to clear massive solid fatberg/silt blocks.",
      "Sanitize and chemical-spray the flooded road surface to destroy pathogens and remove odor.",
      "Inspect the structural integrity of the sewer manhole brickwork."
    ],
    complaintEnglish: "Subject: Emergency Request - Blocked Trunk Sewer Overflow in Central Market\n\nDear Sanitation Chief,\n\nWe are facing an unbearable environmental situation in Central Market, Lajpat Nagar. A choked underground sewer line is overflowing raw sewage onto the main marketplace road. Footwear shoppers and staff are stepping into infected wastewater, and the smell is suffocating.\n\nPlease deploy mechanical jetting trucks to clear the sewer choke on an urgent priority basis.\n\nSincerely,\nLajpat Nagar Merchant Association",
    complaintHindi: "विषय: सेंट्रल मार्केट मुख्य मार्ग पर सीवर के दूषित पानी के बहाव की तत्काल शिकायत\n\nप्रिय स्वच्छता प्रमुख,\n\nलाजपत नगर सेंट्रल मार्केट में वर्तमान में अत्यंत दयनीय स्वच्छता संकट बना हुआ है। मुख्य सड़क पर सीवर का काला और अत्यधिक दुर्गंधयुक्त पानी बह रहा है, जिससे दुकानों में आने वाले ग्राहकों और वहां काम करने वाले लोगों के स्वास्थ्य पर बुरा प्रभाव पड़ रहा है। बाजार का व्यापार पूरी तरह ठप हो गया है।\n\nकृपया सीवर सफाई हेतु तुरंत प्रेशर-जेटिंग मशीनें भेजकर इस अवरोध को हटाए और क्षेत्र का शुद्धिकरण कराएं।\n\nभवदीय,\nलाजपत नगर व्यापार संघ",
    status: "In Progress",
    upvotes: 48,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-24T10:15:00Z",
    reportedBy: "Aman Sharma"
  },
  {
    id: "rep_13",
    title: "Clogged Stormwater Drain near Sector 3 Subway",
    description: "Heavy accumulation of dry leaves, commercial plastic cups, and silt has completely sealed the primary storm water intake grating near Sector 3 Subway, causing immediate localized ponding.",
    imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 19.0760,
      lng: 72.8777,
      address: "Subway Entrance Plaza, Sector 3, Bandra West, Mumbai 400050"
    },
    category: "Drainage & Sewerage",
    severity: "Medium",
    urgency: "Routine",
    communityImpact: "Triggers immediate, dangerous street waterlogging during even light seasonal rainfall, endangering subway staircase access and causing pedestrian slips.",
    communityImpactScore: 72,
    priorityScore: 7,
    responsibleAuthority: "Stormwater Drainage Maintenance Cell",
    actionPlan: [
      "Deploy a manual desilting sanitation crew to remove plastic trash and dry leaves from the grating.",
      "Lift the intake grating and extract heavy underground silt blocks using drag buckets.",
      "Flush the internal storm pipe connections with high-pressure water streams to ensure free discharge flow.",
      "Install trash-catch baskets under the grating to simplify future maintenance."
    ],
    complaintEnglish: "Subject: Preventive Cleaning Required - Blocked Storm Drain near Sector 3 Subway\n\nDear Drainage Officer,\n\nI am reporting a completely choked storm water drainage intake directly adjacent to the Sector 3 subway stairs. The drain intake is fully filled with leaves and dry garbage. During yesterday's brief rain shower, water began pool-up rapidly, threatening to enter the pedestrian passage.\n\nWe request your team to desilt the drain and clean the metal grating.\n\nRegards,\nBandra Commuters Welfare Group",
    complaintHindi: "विषय: सेक्टर ३ सबवे के निकट वर्षा जल निकासी नाले/ग्रेटिंग की सफाई हेतु शिकायत\n\nप्रिय ड्रेनेज अधिकारी,\n\nमैं सेक्टर ३ सबवे की सीढ़ियों के पास स्थित मुख्य वर्षा जल निकासी नाले की ओर आपका ध्यान दिलाना चाहते हैं। नाले के ऊपर लगी लोहे की जाली सूखे पत्तों और प्लास्टिक के मलबे से पूरी तरह बंद हो चुकी है, जिससे कल की मामूली बारिश में भी सबवे के बाहर काफी पानी जमा हो गया था।\n\nकृपया मानसून की भारी बारिश से पहले इस ड्रेनेज ग्रेटिंग और पाइप की गहराई से सफाई कराएं।\n\nसादर,\nबांद्रा यात्री कल्याण समिति",
    status: "Reported",
    upvotes: 24,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T10:00:00Z",
    reportedBy: "Meera Nair"
  },
  {
    id: "rep_14",
    title: "Missing Manhole Cover on Subhash Chandra Bose Road",
    description: "A heavy iron manhole cover on the active pedestrian lane of Subhash Chandra Bose Road is missing, leaving a dark, 10-foot deep vertical shaft fully exposed without any protective warning barriers.",
    imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 22.5726,
      lng: 88.3639,
      address: "Opposite City Post Office, Subhash Chandra Bose Road, Kolkata 700001"
    },
    category: "Drainage & Sewerage",
    severity: "Critical",
    urgency: "Immediate Action",
    communityImpact: "Catastrophic, direct risk of fatal fall for blind pedestrians, distracted walkers, and children. In the event of evening rain, this deep open trap is impossible to see.",
    communityImpactScore: 99,
    priorityScore: 10,
    responsibleAuthority: "Water Supply & Urban Sewerage Board",
    actionPlan: [
      "Immediately place high-visibility barricades and temporary safety plywood boards over the open shaft.",
      "Record dimensions and dispatch a heavy-duty cast-iron replacements cover from the central store.",
      "Align the new cover with high-strength cement concrete bedding to secure it against vehicular movement.",
      "Apply anti-theft locking latch mechanism to the manhole assembly."
    ],
    complaintEnglish: "Subject: Extreme Public Safety Hazard - Missing Manhole Cover on Subhash Chandra Bose Road\n\nDear Municipal Engineer,\n\nThis is a critical emergency report. A primary sewer manhole cover opposite the City Post Office is missing, leaving a deep vertical hole directly in the middle of the footpath. This is an active death trap for any pedestrian walking after dark.\n\nPlease order emergency teams to cordon the site and secure a new cover immediately.\n\nSincerely,\nKolkata Citizens Safety Action Group",
    complaintHindi: "विषय: सुभाष चंद्र बोस मार्ग पर खुले सीवर मेनहोल का गंभीर आपातकालीन खतरा\n\nप्रिय नगर अभियंता,\n\nयह अत्यंत गंभीर आपातकालीन रिपोर्ट है। सिटी पोस्ट ऑफिस के सामने मुख्य फुटपाथ पर स्थित एक गहरे सीवर का लोहे का ढक्कन गायब है। फुटपाथ पर सीधे बना यह १० फीट गहरा खुला गड्ढा रात के समय किसी भी नागरिक के लिए प्राणघातक सिद्ध हो सकता है।\n\nहम आपसे अनुरोध करते हैं कि तुरंत बैरिकेड लगवाकर यहाँ नया ढक्कन लगवाएं और सुरक्षित कंक्रीट बाइंडिंग कराएं।\n\nभवदीय,\nकोलकाता नागरिक सुरक्षा मंच",
    status: "In Progress",
    upvotes: 81,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T11:45:00Z",
    reportedBy: "Ritu Verma"
  },
  {
    id: "rep_15",
    title: "Dangerous Low-Hanging Tree Branches near High-Voltage Transformer",
    description: "Massive, dry branches of a legacy banyan tree have overgrown and are directly leaning on a high-voltage electrical substation transformer and surrounding bare wires, leading to sparks and smoke during wind gusts.",
    imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 13.0827,
      lng: 80.2707,
      address: "Block C, housing Colony Road, Chennai, Tamil Nadu 600020"
    },
    category: "Public Safety Hazard",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Presents severe threat of widespread localized power grid failure, electrical short circuits, or catastrophic fire reaching adjacent residential housing structures.",
    communityImpactScore: 85,
    priorityScore: 9,
    responsibleAuthority: "State Power Corporation & Municipal Horticulture Department",
    actionPlan: [
      "Coordinate with the local electrical substation to temporarily isolate and shut down power to Block C.",
      "Mobilize a professional tree-trimming crew equipped with insulated safety shears and ladder platforms.",
      "Carefully prune the specific overgrown heavy branches overlapping the transformer poles.",
      "Clear the green debris and reactivate the grid safely."
    ],
    complaintEnglish: "Subject: Overgrown Tree Branches Sparking on Electrical Transformer - Block C\n\nDear Forest & Power Officers,\n\nI am writing to report an escalating fire hazard in Block C Housing Colony. Overgrown branches from a banyan tree are directly touching the high-voltage transformer, emitting loud electrical buzzes and sparks during moderate wind. A fire could easily spread to the dry leaves and residential balconies nearby.\n\nPlease arrange a joint team to trim these branches and secure the substation immediately.\n\nBest regards,\nBlock C Resident Welfare Association",
    complaintHindi: "विषय: ब्लॉक सी कॉलोनी में बिजली के ट्रांसफार्मर पर लटकती पेड़ों की खतरनाक डालियों की शिकायत\n\nप्रिय वन एवं विद्युत विभाग अधिकारी,\n\nहम ब्लॉक सी हाउसिंग कॉलोनी के प्रवेश मार्ग पर स्थित हाई-वोल्टेज विद्युत ट्रांसफार्मर की ओर आपका ध्यान दिलाना चाहते हैं। एक विशाल बरगद के पेड़ की सूखी डालियाँ सीधे ट्रांसफार्मर के मुख्य तारों को छू रही हैं, जिससे तेज हवा में चिंगारियाँ उठ रही हैं। इससे कभी भी बड़ी आग लग सकती है।\n\nकृपया बिजली आपूर्ति रोककर इन डालियों की सुरक्षित छंटाई कराने की तत्काल कृपा करें।\n\nसादर,\nब्लॉक सी स्थानीय निवासी निवासी",
    status: "Reported",
    upvotes: 42,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T12:00:00Z",
    reportedBy: "Aman Sharma"
  },
  {
    id: "rep_16",
    title: "Unauthorized Electronic Waste Heap in Sector 11 Public Park",
    description: "An illegal commercial dumping of broken cathode-ray tube television monitors, corroded battery packs, and circuit boards has been left in a corner of Sector 11 Public Family Park, exposing mercury/lead elements.",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 19.0760,
      lng: 72.8777,
      address: "Sector 11 Public Park, Bandra West, Mumbai 400050"
    },
    category: "Garbage & Sanitation",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Extremely harmful to young children playing in the grass. Heavy metals pose direct threat of soil contamination and rainwater runoff poison entering the local shallow groundwater aquifer.",
    communityImpactScore: 83,
    priorityScore: 8,
    responsibleAuthority: "Municipal Environment Protection Cell & Hazardous Waste Management Unit",
    actionPlan: [
      "Isolate the park corner and erect signs prohibiting entry due to toxic hazard.",
      "Deploy specialized environmental workers wearing chemical safety suits to sort the electronic scrap.",
      "Transport all e-waste materials to a licensed recycling facility for safe component extraction.",
      "Perform a soil core test at the spot to analyze chemical concentration."
    ],
    complaintEnglish: "Subject: Hazardous Electronic Waste Dumped Inside Sector 11 Family Park\n\nDear Environment Director,\n\nWe are highly shocked to report that an unidentified commercial vendor has dumped toxic e-waste, including shattered TV screens and lead-acid batteries, in the children's play section of Sector 11 Park. Children have been found playing near these toxic items, creating a massive risk of heavy metal exposure.\n\nWe request immediate removal and professional soil clearance of this zone.\n\nSincerely,\nBandra Green Activists",
    complaintHindi: "विषय: सेक्टर ११ पारिवारिक पार्क के भीतर खतरनाक ई-कचरे की अवैध डंपिंग\n\nप्रिय पर्यावरण निदेशक,\n\nहम आपका ध्यान सेक्टर ११ पारिवारिक पार्क के बच्चों के खेलने वाले हिस्से में अज्ञात व्यापारिक गिरोह द्वारा फेंके गए खतरनाक कंप्यूटर पार्ट्स, टूटी स्क्रीन और पुरानी बैटरियों के मलबे की ओर दिलाना चाहते हैं। इस कचरे से सीसा और पारा रिसने की आशंका है जिससे बच्चों के स्वास्थ्य को सीधा खतरा है।\n\nकृपया तुरंत सुरक्षात्मक ढंग से इस ई-कचरे को उठवाकर प्रमाणित रीसाइक्लिंग केंद्र भिजवाएं।\n\nभवदीय,\nबांद्रा ग्रीन पर्यावरण रक्षक",
    status: "Reported",
    upvotes: 53,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T14:50:00Z",
    reportedBy: "Meera Nair"
  },
  {
    id: "rep_17",
    title: "Broken Pedestrian Crossing Signal on Sector 22 Crossing",
    description: "The walk/stop electronic light signal and the automated pedestrian crossing warning sign at Sector 22 main junction are fully black and non-functional, causing dangerous confusion for children crossing.",
    imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 28.6139,
      lng: 77.2090,
      address: "Sector 22 Intersection, Dwarka, New Delhi 110075"
    },
    category: "Other Public Welfare",
    severity: "Medium",
    urgency: "Routine",
    communityImpact: "Forces elderly people and school students to sprint across high-speed traffic streams without clear visual signals, resulting in close vehicle calls.",
    communityImpactScore: 70,
    priorityScore: 7,
    responsibleAuthority: "Traffic Police Signal Maintenance Wing & Municipal PWD",
    actionPlan: [
      "Deploy a traffic warden to manually direct crossing pedestrians during busy peak-hours.",
      "Conduct electrical diagnosis at the crossroads controller cabin to find power failures.",
      "Replace dead signal light bulbs with high-luminosity solid-state LED light emitting diodes.",
      "Recalibrate the automated push-button timer triggers to match passenger walk timings."
    ],
    complaintEnglish: "Subject: Faulty Pedestrian Traffic Walk Signal - Sector 22 Crossing\n\nDear Traffic Engineer,\n\nI am reporting a complete breakdown of the pedestrian crossing lights at the high-traffic Sector 22 Crossing. The pedestrian 'Walk' indicator remains dark, making it extremely difficult for pedestrians, including children and seniors, to cross the high-speed road safely. Traffic speeds are very high here.\n\nPlease dispatch signal technicians to replace the bulbs and restore automatic control.\n\nBest regards,\nDwarka Commuters Forum",
    complaintHindi: "विषय: सेक्टर २२ मुख्य चौराहे पर पैदल यात्री क्रॉसिंग लाइट खराब होने की शिकायत\n\nप्रिय यातायात अभियंता,\n\nहम आपका ध्यान सेक्टर २२ क्रॉसिंग के अत्यंत व्यस्त चौराहे पर खराब पड़ी पैदल यात्री क्रॉसिंग लाइट (Walk/Stop Signal) की ओर दिलाना चाहते हैं। लाइट बंद होने के कारण स्कूली बच्चों और बुजुर्गों को तेज रफ्तार गाड़ियों के बीच जान जोखिम में डालकर रास्ता पार करना पड़ रहा है।\n\nकृपया मरम्मत दल भेजकर लाइट सिग्नल और सेंसर को तुरंत दुरुस्त कराने का कष्ट करें।\n\nसादर,\nद्वारका नागरिक मंच",
    status: "In Progress",
    upvotes: 22,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T09:00:00Z",
    reportedBy: "Ritu Verma"
  },
  {
    id: "rep_18",
    title: "Toxic Chemical Odor from Open Storm Canal",
    description: "An intense, stinging chemical/acidic smell is rising from the primary stormwater open drainage canal near Sector 18. The water has turned a dark indigo color, indicating illegal industrial waste discharges.",
    imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    location: {
      lat: 19.0810,
      lng: 72.8880,
      address: "Open Drain Corridor, near Sector 18 Industrial Marg, Mumbai 400051"
    },
    category: "Other Public Welfare",
    severity: "High",
    urgency: "Urgent",
    communityImpact: "Emits highly toxic chemical vapors that are triggering respiratory irritation, headaches, and nausea among nearby apartment complex residents.",
    communityImpactScore: 88,
    priorityScore: 9,
    responsibleAuthority: "State Pollution Control Board & Environmental Health Wing",
    actionPlan: [
      "Send environmental inspectors to collect water samples from multiple upstream drain points for lab testing.",
      "Audit industrial units in the Sector 18 park to track and locate the source of the unauthorized dumping.",
      "Apply localized chemical neutralizing agents to treat the active acidity and suppress vapors.",
      "Impose severe environmental penalties and close the offender's effluent valves."
    ],
    complaintEnglish: "Subject: Illegal Industrial Chemical Discharge into Open Storm Canal - Sector 18\n\nDear Pollution Control Chairman,\n\nI want to urgently report a major environmental violation on Sector 18 Industrial Marg. A highly toxic chemical smell has made the air completely unbreathable in neighboring apartments. The storm canal water is dark indigo-purple, showing massive acidic chemical discharge from a nearby industrial unit.\n\nPlease investigate immediately, sample the canal water, and take legal action against the culprit.\n\nSincerely,\nSector 18 Eco-Association",
    complaintHindi: "विषय: सेक्टर १८ औद्योगिक मार्ग के पास नाले में अवैध रासायनिक कचरा बहाने की शिकायत\n\nप्रिय प्रदूषण नियंत्रण अध्यक्ष,\n\nमैं सेक्टर १८ औद्योगिक मार्ग के निकट बहने वाले वर्षा जल नाले में भारी मात्रा में एसिड और रसायनों के अवैध रिसाव की रिपोर्ट दर्ज करा रहा हूँ। हवा में फैली तीव्र रासायनिक गंध के कारण स्थानीय निवासियों का सांस लेना दूभर हो गया है और नाले का पानी गहरे नीले रंग का हो गया है।\n\nहम आपसे अनुरोध करते हैं कि जल के नमूनों की जांच कर जिम्मेदार फैक्टरी का पता लगाएं और उन पर तत्काल कानूनी कार्रवाई करें।\n\nभवदीय,\nसेक्टर १८ पर्यावरण रक्षक समिति",
    status: "Reported",
    upvotes: 67,
    upvotedBy: [],
    comments: [],
    createdAt: "2026-06-25T16:30:00Z",
    reportedBy: "Aman Sharma"
  }
];

// Ensure reports directory exists and is initialized with seed data
function initializeDatabase() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(REPORTS_FILE)) {
      fs.writeFileSync(REPORTS_FILE, JSON.stringify(SEED_REPORTS, null, 2));
      console.log("📂 Database initialized with seed reports.");
    }
    if (!fs.existsSync(DELETED_REPORTS_FILE)) {
      fs.writeFileSync(DELETED_REPORTS_FILE, JSON.stringify([], null, 2));
      console.log("📂 Recycle bin database initialized.");
    }
  } catch (error) {
    console.error("❌ Failed to initialize JSON database:", error);
  }
}
initializeDatabase();

// Helper to read reports
function readReports(): Report[] {
  try {
    if (fs.existsSync(REPORTS_FILE)) {
      const data = fs.readFileSync(REPORTS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading reports file:", err);
  }
  return SEED_REPORTS;
}

// Helper to write reports
function writeReports(reports: Report[]) {
  try {
    fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2));
  } catch (err) {
    console.error("Error writing reports file:", err);
  }
}

// Helper to read deleted reports from Recycle Bin
function readDeletedReports(): Report[] {
  try {
    if (fs.existsSync(DELETED_REPORTS_FILE)) {
      const data = fs.readFileSync(DELETED_REPORTS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading deleted reports file:", err);
  }
  return [];
}

// Helper to write deleted reports to Recycle Bin
function writeDeletedReports(reports: Report[]) {
  try {
    fs.writeFileSync(DELETED_REPORTS_FILE, JSON.stringify(reports, null, 2));
  } catch (err) {
    console.error("Error writing deleted reports file:", err);
  }
}

// ------------------- API ROUTES -------------------

// 1. Get all reports (with searching and filtering)
app.get("/api/reports", (req, res) => {
  try {
    const reports = readReports();
    const { search, category, severity, status, sort } = req.query;

    let filtered = [...reports];

    // Search filter (title, description, address, category)
    if (search && typeof search === "string") {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.location.address.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (category && typeof category === "string" && category !== "All") {
      filtered = filtered.filter((r) => r.category === category);
    }

    // Severity filter
    if (severity && typeof severity === "string" && severity !== "All") {
      filtered = filtered.filter((r) => r.severity === severity);
    }

    // Status filter
    if (status && typeof status === "string" && status !== "All") {
      filtered = filtered.filter((r) => r.status === status);
    }

    // Sort options
    if (sort === "newest") {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sort === "priority") {
      filtered.sort((a, b) => b.priorityScore - a.priorityScore);
    } else if (sort === "upvotes") {
      filtered.sort((a, b) => b.upvotes - a.upvotes);
    } else if (sort === "oldest") {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      // Default: newest first
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    res.json({ success: true, count: filtered.length, reports: filtered });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. Report a new community issue (with Gemini multimodal analysis)
app.post("/api/reports", async (req, res) => {
  try {
    const { title, description, imageBase64, mimeType, location, reportedBy } = req.body;

    if (!title || !imageBase64) {
      return res.status(400).json({
        success: false,
        error: "Title and Image are strictly required to report a community hazard.",
      });
    }

    // Default or user-provided coordinate falls within typical regional ranges or random offsets
    const lat = location?.lat || (28.6 + Math.random() * 0.1);
    const lng = location?.lng || (77.2 + Math.random() * 0.1);
    const address = location?.address || "Simulated Community Ward, New Delhi, India";

    let aiAnalysis = {
      category: "Public Hazard",
      severity: "Medium" as Severity,
      urgency: "Routine" as Urgency,
      communityImpact: "Requires visual verification. The community's movement may be moderately affected.",
      communityImpactScore: 50,
      priorityScore: 5,
      responsibleAuthority: "Local Municipal Corporation",
      actionPlan: [
        "Dispatch sanitation or road inspection crew.",
        "Perform field review to size the remedial materials.",
        "Schedule public works resolution."
      ],
      complaintEnglish: `Subject: Community Issue Report - ${title}\n\nTo the Municipal Officer,\n\nI am reporting a community concern regarding ${title}.\nDetails: ${description || "Please see attached image"}.\nLocation: ${address}.\n\nPlease register this and initiate necessary action.\n\nBest, Local Citizen`,
      complaintHindi: `विषय: नागरिक समस्या रिपोर्ट - ${title}\n\nसेवा में,\nनगर अधिकारी,\n\nमैं ${title} से संबंधित सार्वजनिक समस्या की रिपोर्ट दर्ज कराना चाहता हूँ।\nविवरण: ${description || "कृपया संलग्न चित्र देखें"}\nस्थान: ${address}\n\nकृपया इसे संज्ञान में लें और आवश्यक कार्रवाई शुरू करें।\n\nसादर, स्थानीय नागरिक`
    };

    if (ai) {
      console.log("🤖 Processing Multi-step reasoning with Gemini...");
      // Extract the raw base64 data without the data prefix if present
      const base64Data = imageBase64.includes(";base64,")
        ? imageBase64.split(";base64,")[1]
        : imageBase64;

      const systemPrompt = `You are PulsePoint AI, a highly advanced local community problem-solving agent. 
Analyze the uploaded image of the community issue along with the citizen's optional description: "${description || "None provided"}".

Perform a deep multi-step reasoning analysis. Identify and return a structured JSON response containing:
1. category: The type of community issue. Standard choices: "Pothole & Road Damage", "Broken Streetlight", "Garbage & Sanitation", "Waterlogging & Flooding", "Drainage & Sewerage", "Public Safety Hazard", "Vandalism & Damage", "Other Public Welfare".
2. severity: Evaluate physical danger/extent. Scale: "Low", "Medium", "High", "Critical".
3. urgency: Action speed. Scale: "Routine", "Urgent", "Immediate Action".
4. communityImpact: Clear explanation of who is impacted (pedestrians, cars, elders, children) and what danger it creates (disease, slips, traffic, crime).
5. communityImpactScore: Integer between 1 and 100 representing scale and danger of community impact.
6. priorityScore: Integer between 1 and 10 summarizing the absolute repair precedence (calculated by combining physical severity, impact, and urgency).
7. responsibleAuthority: State the specific local municipal cell or department responsible for solving this issue.
8. actionPlan: An array of 4 sequential tactical steps required by both the community and the responsible authority to resolve the problem.
9. complaintEnglish: A highly formal, convincing, professional email/letter to the Municipal Commissioner written in formal English. Introduce the issue, describe its urgency and the community impact, note the location, and request speedy action.
10. complaintHindi: An exact counterpart email/letter in flawless, professional Hindi using standard Devnagari script (including correct terms like 'नगर आयुक्त', 'दुर्घटना', 'निवारण').

Your output MUST be a valid JSON object matching this structure. Do not wrap it in markdown code blocks or any other characters. Just plain JSON text.`;

      const isTemporaryError = (err: any): boolean => {
        const errMsg = String(err.message || err).toLowerCase();
        return (
          err.status === 503 ||
          err.status === 429 ||
          errMsg.includes("503") ||
          errMsg.includes("unavailable") ||
          errMsg.includes("limit") ||
          errMsg.includes("demand") ||
          errMsg.includes("overloaded")
        );
      };

      const modelsToTry = ["gemini-3.5-flash", "gemini-flash-latest"];
      let result = null;
      let lastError: any = null;

      for (const modelToUse of modelsToTry) {
        let attempts = 0;
        const maxAttempts = 3;
        let delay = 1000;

        while (attempts < maxAttempts) {
          try {
            console.log(`🤖 [Attempt ${attempts + 1}] Requesting analysis from ${modelToUse}...`);
            result = await ai.models.generateContent({
              model: modelToUse,
              contents: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: mimeType || "image/jpeg",
                  },
                },
                systemPrompt,
              ],
              config: {
                responseMimeType: "application/json",
              }
            });
            console.log(`✅ Gemini call to ${modelToUse} succeeded!`);
            break; // Succeeded, exit retry loop for this model
          } catch (err: any) {
            attempts++;
            lastError = err;
            console.warn(`⚠️ [Attempt ${attempts}/${maxAttempts}] Gemini call to ${modelToUse} failed:`, err.message || err);
            
            if (attempts < maxAttempts && isTemporaryError(err)) {
              console.log(`⏳ Sleeping for ${delay}ms before retrying ${modelToUse}...`);
              await new Promise((resolve) => setTimeout(resolve, delay));
              delay *= 2; // exponential backoff
            } else {
              break; // exit retry loop and let it move to fallback model or catch block
            }
          }
        }

        if (result) {
          break; // Got a valid result, stop trying other models
        }
      }

      try {
        if (!result) {
          throw lastError || new Error("All attempts to query Gemini models failed.");
        }

        const textResponse = result.text;
        if (textResponse) {
          const parsed = JSON.parse(textResponse);
          // Apply parsed values with fallback defaults
          aiAnalysis = {
            category: parsed.category || aiAnalysis.category,
            severity: (parsed.severity as Severity) || aiAnalysis.severity,
            urgency: (parsed.urgency as Urgency) || aiAnalysis.urgency,
            communityImpact: parsed.communityImpact || aiAnalysis.communityImpact,
            communityImpactScore: Number(parsed.communityImpactScore) || aiAnalysis.communityImpactScore,
            priorityScore: Number(parsed.priorityScore) || aiAnalysis.priorityScore,
            responsibleAuthority: parsed.responsibleAuthority || aiAnalysis.responsibleAuthority,
            actionPlan: Array.isArray(parsed.actionPlan) ? parsed.actionPlan : aiAnalysis.actionPlan,
            complaintEnglish: parsed.complaintEnglish || aiAnalysis.complaintEnglish,
            complaintHindi: parsed.complaintHindi || aiAnalysis.complaintHindi,
          };
          console.log("✅ Gemini analysis succeeded:", aiAnalysis.category, "Priority:", aiAnalysis.priorityScore);
        }
      } catch (geminiError) {
        console.error("❌ Gemini API processing failed. Using fallback heuristics:", geminiError);
        // Apply basic smart fallback based on titles
        const lowerTitle = title.toLowerCase();
        if (lowerTitle.includes("light") || lowerTitle.includes("dark") || lowerTitle.includes("lamp")) {
          aiAnalysis.category = "Broken Streetlight";
          aiAnalysis.severity = "Medium";
          aiAnalysis.urgency = "Urgent";
          aiAnalysis.communityImpactScore = 70;
          aiAnalysis.priorityScore = 6;
          aiAnalysis.responsibleAuthority = "Municipal Electricity and Lighting Board";
        } else if (lowerTitle.includes("pothole") || lowerTitle.includes("road") || lowerTitle.includes("crack")) {
          aiAnalysis.category = "Pothole & Road Damage";
          aiAnalysis.severity = "High";
          aiAnalysis.urgency = "Immediate Action";
          aiAnalysis.communityImpactScore = 85;
          aiAnalysis.priorityScore = 8;
          aiAnalysis.responsibleAuthority = "Public Works Department (PWD) Roads Cell";
        } else if (lowerTitle.includes("garbage") || lowerTitle.includes("trash") || lowerTitle.includes("waste")) {
          aiAnalysis.category = "Garbage & Sanitation";
          aiAnalysis.severity = "Medium";
          aiAnalysis.urgency = "Urgent";
          aiAnalysis.communityImpactScore = 75;
          aiAnalysis.priorityScore = 7;
          aiAnalysis.responsibleAuthority = "Municipal Waste Management Cell";
        }
      }
    } else {
      console.warn("⚠️ Google GenAI not initialized. Creating mock analysis based on title.");
    }

    // Build the final report item
    const reports = readReports();
    const newReport: Report = {
      id: "rep_" + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
      title,
      description: description || "Reported without manual notes.",
      imageUrl: imageBase64, // Storing base64 directly in reports file for extreme ease of preview
      location: {
        lat,
        lng,
        address
      },
      ...aiAnalysis,
      status: "Reported",
      upvotes: 0,
      upvotedBy: [],
      comments: [],
      createdAt: new Date().toISOString(),
      reportedBy: reportedBy || "Anonymous Community Hero"
    };

    reports.unshift(newReport);
    writeReports(reports);

    res.json({ success: true, report: newReport });
  } catch (error: any) {
    console.error("❌ Post report failed:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. Upvote a report to boost priority
app.post("/api/reports/:id/upvote", (req, res) => {
  try {
    const { id } = req.params;
    const ip = req.ip || req.headers["x-forwarded-for"] as string || "anonymous";
    const reports = readReports();
    const reportIndex = reports.findIndex((r) => r.id === id);

    if (reportIndex === -1) {
      return res.status(404).json({ success: false, error: "Report not found" });
    }

    const report = reports[reportIndex];
    if (report.upvotedBy.includes(ip)) {
      // Toggle upvote off if clicked again (standard elegant toggle)
      report.upvotedBy = report.upvotedBy.filter((u) => u !== ip);
      report.upvotes = Math.max(0, report.upvotes - 1);
    } else {
      report.upvotedBy.push(ip);
      report.upvotes += 1;
    }

    // Dynamicpriority adjustments - community urgency increases priority score if upvotes are massive!
    if (report.upvotes > 20 && report.priorityScore < 10) {
      // Boost score by 1 if community supports it heavily
      report.priorityScore = Math.min(10, report.priorityScore + 1);
    }

    reports[reportIndex] = report;
    writeReports(reports);

    res.json({ success: true, upvotes: report.upvotes, upvoted: report.upvotedBy.includes(ip) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. Add a citizen comment
app.post("/api/reports/:id/comment", (req, res) => {
  try {
    const { id } = req.params;
    const { author, text } = req.body;

    if (!author || !text) {
      return res.status(400).json({ success: false, error: "Author and text are required." });
    }

    const reports = readReports();
    const reportIndex = reports.findIndex((r) => r.id === id);

    if (reportIndex === -1) {
      return res.status(404).json({ success: false, error: "Report not found" });
    }

    const newComment: Comment = {
      id: "com_" + Date.now().toString(36),
      author: author.trim(),
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    reports[reportIndex].comments.push(newComment);
    writeReports(reports);

    res.json({ success: true, comment: newComment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5. Update status (Admin / Authority resolver)
app.patch("/api/reports/:id/status", (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses: IssueStatus[] = ["Reported", "In Progress", "Resolved"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid report status requested." });
    }

    const reports = readReports();
    const reportIndex = reports.findIndex((r) => r.id === id);

    if (reportIndex === -1) {
      return res.status(404).json({ success: false, error: "Report not found" });
    }

    reports[reportIndex].status = status;
    writeReports(reports);

    res.json({ success: true, status: reports[reportIndex].status });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 6. Delete a report (moves to Recycle Bin)
app.delete("/api/reports/:id", (req, res) => {
  try {
    const { id } = req.params;
    let reports = readReports();
    const reportToDelete = reports.find((r) => r.id === id);

    if (!reportToDelete) {
      return res.status(404).json({ success: false, error: "Report not found" });
    }

    // Filter out of active list
    reports = reports.filter((r) => r.id !== id);
    writeReports(reports);

    // Save into Recycle Bin database
    const deletedReports = readDeletedReports();
    const deletedReportWithMeta = {
      ...reportToDelete,
      deletedAt: new Date().toISOString()
    };
    deletedReports.unshift(deletedReportWithMeta);
    writeDeletedReports(deletedReports);

    res.json({ success: true, message: "Report successfully moved to Recycle Bin." });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 7. Get all deleted reports from Recycle Bin
app.get("/api/recycle-bin", (req, res) => {
  try {
    const deleted = readDeletedReports();
    res.json({ success: true, reports: deleted });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 8. Restore a report from Recycle Bin
app.post("/api/reports/:id/restore", (req, res) => {
  try {
    const { id } = req.params;
    let deleted = readDeletedReports();
    const reportToRestore = deleted.find((r) => r.id === id);

    if (!reportToRestore) {
      return res.status(404).json({ success: false, error: "Item not found in Recycle Bin." });
    }

    // Remove from deleted reports
    deleted = deleted.filter((r) => r.id !== id);
    writeDeletedReports(deleted);

    // Add back to active reports list
    const reports = readReports();
    // Destructure to remove any temporary deletedAt metadata
    const { deletedAt, ...restoredReport } = reportToRestore as any;
    reports.push(restoredReport);
    writeReports(reports);

    res.json({ success: true, report: restoredReport });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 9. Permanently delete a report from Recycle Bin
app.delete("/api/recycle-bin/:id/permanent", (req, res) => {
  try {
    const { id } = req.params;
    let deleted = readDeletedReports();
    const exists = deleted.some((r) => r.id === id);

    if (!exists) {
      return res.status(404).json({ success: false, error: "Item not found in Recycle Bin." });
    }

    deleted = deleted.filter((r) => r.id !== id);
    writeDeletedReports(deleted);

    res.json({ success: true, message: "Item permanently destroyed." });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 10. Clear entire Recycle Bin
app.post("/api/recycle-bin/clear", (req, res) => {
  try {
    writeDeletedReports([]);
    res.json({ success: true, message: "Recycle Bin completely emptied." });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 11. Update action plan of an active report
app.patch("/api/reports/:id/action-plan", (req, res) => {
  try {
    const { id } = req.params;
    const { actionPlan } = req.body;

    if (!Array.isArray(actionPlan)) {
      return res.status(400).json({ success: false, error: "actionPlan must be an array of strings" });
    }

    const reports = readReports();
    const reportIndex = reports.findIndex((r) => r.id === id);

    if (reportIndex === -1) {
      return res.status(404).json({ success: false, error: "Report not found" });
    }

    reports[reportIndex].actionPlan = actionPlan;
    writeReports(reports);

    res.json({ success: true, actionPlan: reports[reportIndex].actionPlan });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 12. Seed a realistic built-in demo scenario
app.post("/api/reports/seed-demo", (req, res) => {
  try {
    const { scenarioId, reportedBy } = req.body;
    
    const demoScenarios: Record<string, Partial<Report>> = {
      pothole: {
        title: "Disastrous Pothole Crater on Sector 9 Expressway",
        description: "A huge, deep trench/pothole has opened up in the middle lane of the expressway. It is filled with gravel and rain water, causing extreme traffic bottlenecks and immediate safety danger.",
        imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=800&q=80",
        location: {
          lat: 28.6239,
          lng: 77.2090,
          address: "Sector 9 Expressway, Dwarka, New Delhi, Delhi 110075"
        },
        category: "Pothole & Road Damage",
        severity: "Critical",
        urgency: "Immediate Action",
        communityImpact: "Creates catastrophic risk for high-speed vehicles. Two motorcycles crashed trying to dodge this trench. Massive peak-hour gridlocks.",
        communityImpactScore: 96,
        priorityScore: 10,
        responsibleAuthority: "National Highways Authority & Municipal PWD",
        actionPlan: [
          "Deploy alert beacon signages 50 meters ahead of the hazard point.",
          "Clear the stagnant water and asphalt debris using vacuum equipment.",
          "Apply quick-setting concrete polymer emulsion compound for instant base reinforcement.",
          "Complete thermal hot-mix asphalt sealing with modern roller machinery."
        ],
        complaintEnglish: "Subject: Emergency Repair Needed - Deep Crater on Sector 9 Expressway\n\nDear Chief Engineer,\n\nThis is to formally escalate a critical safety hazard on Sector 9 Expressway. A massive pothole of approximately 1.5 meters wide has formed, posing an active threat to passenger vehicles and commuter motorbikes. There have already been reports of structural vehicle damage and near-miss collisions.\n\nPlease authorize an immediate road maintenance crew to execute hot-mix repairs.\n\nSincerely,\nPulsePoint AI Citizen Safety Agent",
        complaintHindi: "विषय: सेक्टर ९ एक्सप्रेसवे पर गहरे जानलेवा गड्ढे की तत्काल मरम्मत हेतु आपातकालीन शिकायत\n\nप्रिय मुख्य अभियंता,\n\nमैं इस पत्र के माध्यम से सेक्टर ९ एक्सप्रेसवे पर उत्पन्न एक अत्यंत गंभीर सड़क खतरे की ओर आपका ध्यान आकर्षित करना चाहता हूँ। मार्ग के बीचों-बीच लगभग १.५ मीटर चौड़ा एक बहुत ही गहरा गड्ढा बन गया है, जो वाहनों और विशेष रूप से दोपहिया चालकों के लिए दुर्घटना का सीधा कारण बन रहा है। यहाँ पहले ही वाहनों के क्षतिग्रस्त होने की सूचना मिल चुकी है।\n\nअनुरोध है कि किसी बड़ी अनहोनी से बचने के लिए तुरंत मरम्मत दल भेजकर हॉट-मिक्स डामरीकरण कार्य पूर्ण कराएं।\n\nभवदीय,\nपल्सपॉइंट एआई नागरिक सुरक्षा प्रहरी"
      },
      garbage: {
        title: "Illegal Industrial Waste Dumping at Green View Ward",
        description: "Uncontrolled heap of commercial plastic, electronic parts, and organic garbage dumped at the entrance of Green View Residential Area. Foul smell and toxic runoff.",
        imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80",
        location: {
          lat: 12.9716,
          lng: 77.5946,
          address: "Gate 2, Green View Residency, Indiranagar, Bengaluru 560038"
        },
        category: "Garbage & Sanitation",
        severity: "High",
        urgency: "Urgent",
        communityImpact: "Extreme sanitary risks for children and elderly. Severe airborne stench and toxic drainage into nearby stormwater drains. Animal scattering is worsening conditions.",
        communityImpactScore: 89,
        priorityScore: 9,
        responsibleAuthority: "Municipal Solid Waste Management Department",
        actionPlan: [
          "Dispatch heavy skip-loader trucks to completely clear the pile.",
          "Execute mechanical power-scrubbing with disinfectant chemicals.",
          "Install night-vision CCTV cameras to deter further unauthorized commercial dumping.",
          "Reposition the local dumpster with high-frequency collections."
        ],
        complaintEnglish: "Subject: Unlawful Garbage Dumping & Unhygienic Conditions at Green View Ward\n\nDear Health Officer,\n\nI am writing to report the illegal dumping of toxic commercial waste and plastic refuse directly outside the entrance of Green View Ward. This has triggered an active health hazard, drawing disease-carrying rodents and a continuous foul odor. Residents, particularly seniors and young children, are at elevated risk.\n\nWe request immediate waste clearing and disinfection of this area.\n\nSincerely,\nPulsePoint AI Health Sentinel",
        complaintHindi: "विषय: ग्रीन व्यू वार्ड के प्रवेश द्वार पर अवैध औद्योगिक कचरा डंपिंग एवं अस्वच्छता की शिकायत\n\nप्रिय मुख्य स्वास्थ्य अधिकारी,\n\nमैं ग्रीन व्यू वार्ड के मुख्य द्वार पर व्यावसायिक कचरे और प्लास्टिक के मलबे के अवैध रूप से जमा होने की अत्यंत गंभीर समस्या दर्ज करा रहा हूँ। इस स्थान पर कचरे के सड़ने से अत्यंत तीव्र दुर्गंध आ रही है और आवारा पशुओं के कारण संक्रामक बीमारियों के फैलने का खतरा पैदा हो गया है। स्थानीय निवासी इस स्थिति से बेहद चिंतित हैं।\n\nकृपया जल्द से जल्द स्वच्छता वाहन भेजकर इस कचरे को उठवाने और क्षेत्र को विसंक्रमित (sanitize) कराने का कष्ट करें।\n\nभवदीय,\nपल्सपॉइंट एआई स्वास्थ्य प्रहरी"
      },
      waterlogging: {
        title: "Severe Torrential Waterlogging at Lajpat Nagar Subway",
        description: "Heavy rain has flooded the pedestrian subway and surrounding streets under the Lajpat Nagar flyover. Water levels have reached 2 feet, completely halting pedestrian access.",
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=800&q=80",
        location: {
          lat: 28.5682,
          lng: 77.2410,
          address: "Lajpat Nagar Metro Subway Exit, New Delhi 110024"
        },
        category: "Waterlogging & Flooding",
        severity: "Critical",
        urgency: "Immediate Action",
        communityImpact: "Completely cuts off commuter entry to metro station. Poses severe electrocution hazard due to submerged junction boxes. Pedestrians are forced to cross busy high-speed highways above.",
        communityImpactScore: 95,
        priorityScore: 10,
        responsibleAuthority: "Urban Drainage & Sewerage Board",
        actionPlan: [
          "Deploy high-capacity mobile diesel dewatering pump units to clear the subway.",
          "Inspect and clear choked filter screens at the primary drainage outfall.",
          "Isolate electrical distribution boards within 10 meters of the flood level to prevent short-circuits.",
          "Conduct high-pressure silt cleaning to restore proper permanent sewer flow."
        ],
        complaintEnglish: "Subject: Dangerous Waterlogging and Subway Inundation - Lajpat Nagar Metro Exit\n\nDear Drainage Commissioner,\n\nThis is an urgent safety escalation regarding severe waterlogging at the Lajpat Nagar Pedestrian Subway exit. Torrential rainwater has collected up to 2 feet deep, creating an impassable barrier for thousands of metro commuters. Furthermore, submerged power lines pose an active threat of electrocution.\n\nWe request dewatering pump deployment and drainage desilting immediately.\n\nSincerely,\nPulsePoint AI Emergency Liaison",
        complaintHindi: "विषय: लाजपत नगर मेट्रो सबवे के पास गंभीर जलभराव एवं सुरक्षा संकट की शिकायत\n\nप्रिय जल निकासी आयुक्त,\n\nमैं लाजपत नगर सबवे के पास हुए अत्यधिक जलभराव की गंभीर समस्या के संबंध में आपका ध्यान आकर्षित करना चाहता हूँ। बारिश के पानी की निकासी न होने के कारण यहाँ २ फीट से अधिक गहरा पानी भर गया है, जिससे सबवे पूरी तरह बंद हो गया है। हजारों यात्रियों को मजबूरन व्यस्त हाइवे पार करना पड़ रहा है, और बिजली के खंभों से करंट फैलने का खतरा भी बना हुआ है।\n\nहम सबवे से पानी निकालने के लिए तत्काल हेवी-डूटी पंप तैनात करने तथा सीवर लाइनों की सफाई कराने का अनुरोध करते हैं।\n\nभवदीय,\nपल्सपॉइंट एआई आपातकालीन संपर्क सूत्र"
      },
      streetlight: {
        title: "Complete Dark Zone - Non-Functional Lights on Outer Ring Lane",
        description: "Six consecutive streetlights on Outer Ring Lane (behind Community Girls College) are completely dead. The entire corridor is pitch black, making it highly unsafe.",
        imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
        location: {
          lat: 19.0810,
          lng: 72.8880,
          address: "Outer Ring Lane, Bandra Kurla Complex, Mumbai 400051"
        },
        category: "Broken Streetlight",
        severity: "High",
        urgency: "Urgent",
        communityImpact: "Severe threat to female students and late-night commuters. Heightened incidence of snatching and general public vulnerability.",
        communityImpactScore: 84,
        priorityScore: 8,
        responsibleAuthority: "Municipal Energy & Lighting Cell",
        actionPlan: [
          "Mobilize a cherry-picker hydraulic ladder lift truck to check overhead cables.",
          "Conduct circuit loop checks at the main electrical distribution pillar.",
          "Replace all legacy halogen light sources with high-efficiency 150W energy-saving LED fixtures.",
          "Install computerized twilight lux sensors to automate light activation times."
        ],
        complaintEnglish: "Subject: Repair Request - Six Non-Functional Streetlights on Outer Ring Lane\n\nDear Lighting Superintendent,\n\nI wish to report a critical maintenance breakdown on Outer Ring Lane behind the Community Girls College. Six consecutive streetlight units have failed to operate for the last 10 days. This has resulted in a total black zone, increasing safety concerns for female students returning late and commuters.\n\nPlease dispatch an electrical utility crew to replace the bulbs and restore lighting immediately.\n\nBest regards,\nPulsePoint AI Public Safety Representative",
        complaintHindi: "विषय: आउटर रिंग लेन पर बंद पड़ी स्ट्रीटलाइट्स को दुरुस्त करने हेतु शिकायत\n\nप्रिय विद्युत अधीक्षक,\n\nमैं कम्युनिटी गर्ल्स कॉलेज के पीछे आउटर रिंग लेन मार्ग पर बिजली की विफलता के संबंध में शिकायत दर्ज कराना चाहता हूँ। यहाँ सड़क पर लगातार ६ स्ट्रीटलाइट्स पिछले १० दिनों से पूरी तरह बंद हैं। रात के समय पूरा मार्ग घने अंधेरे में डूब जाता है जिससे छात्राओं और कामकाजी महिलाओं की सुरक्षा दांव पर लगी हुई है।\n\nआपसे विनम्र अनुरोध है कि तुरंत विद्युत तकनीशियनों को भेजकर इन बंद पड़ी लाइट्स के बल्ब बदलवाएं और लाइट चालू कराएं।\n\nसादर,\nपल्सपॉइंट एआई जनसुरक्षा प्रकोष्ठ"
      },
      opendrain: {
        title: "Open Main Drainage Canal near Primary School Entrance",
        description: "A broken concrete cover slab has left a wide section of the primary stormwater drain completely open directly next to the school gate. Highly dangerous for children.",
        imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
        location: {
          lat: 22.5726,
          lng: 88.3639,
          address: "Gate 1 Entrance, Park Street Primary Academy, Kolkata 700016"
        },
        category: "Drainage & Sewerage",
        severity: "Critical",
        urgency: "Immediate Action",
        communityImpact: "Immediate structural threat to school-going children and pedestrians. During waterlogging, this open pit is invisible and could lead to fatal accidents.",
        communityImpactScore: 98,
        priorityScore: 10,
        responsibleAuthority: "Municipal Sanitation and Sewage Engineering Directorate",
        actionPlan: [
          "Install standard highly-visible warning barricades and protective mesh around the open canal immediately.",
          "Measure and design custom high-durability reinforced concrete slab coverings.",
          "Bring crane machinery to safely transport and position the new heavy slabs.",
          "Seal the joints to guarantee structural longevity and load-bearing safety."
        ],
        complaintEnglish: "Subject: Dangerous Open Stormwater Drain Directly Outside Primary School Gate\n\nDear Municipal Engineer,\n\nThis is an extreme emergency report. A heavy concrete cover slab of the main stormwater drainage canal outside Park Street Primary Academy has collapsed, leaving a 2-meter deep open trench. Children and parents are passing within inches of this dangerous drop every day.\n\nPlease order immediate temporary barricading followed by slab replacement.\n\nSincerely,\nPulsePoint AI Child Safety Liaison",
        complaintHindi: "विषय: प्राइमरी स्कूल प्रवेश द्वार के पास खुले गहरे सीवर/नाले की शिकायत\n\nप्रिय मुख्य नगर अभियंता,\n\nयह शिकायत एक अत्यंत गंभीर आपातकालीन स्थिति के संबंध में है। पार्क स्ट्रीट प्राइमरी एकेडमी के प्रवेश द्वार के ठीक बाहर मुख्य जल निकासी नाले की कंक्रीट की भारी स्लैब टूटकर गिर गई है, जिससे लगभग २ मीटर गहरा खुला गड्ढा बन गया है। स्कूल आने-जाने वाले छोटे बच्चे हर समय यहाँ दुर्घटनाग्रस्त हो सकते हैं।\n\nहम आपसे अनुरोध करते हैं कि स्थल की सुरक्षा के लिए तुरंत मजबूत बैरिकेड लगवाने और नई कंक्रीट स्लैब डलवाने की कृपा करें।\n\nभवदीय,\nपल्सपॉइंट एआई बाल सुरक्षा प्रहरी"
      }
    };

    const template = demoScenarios[scenarioId];
    if (!template) {
      return res.status(400).json({ success: false, error: "Invalid scenario identifier." });
    }

    const reports = readReports();
    const newReport: Report = {
      id: "rep_demo_" + Date.now().toString(36) + Math.random().toString(36).substr(2, 3),
      title: template.title!,
      description: template.description!,
      imageUrl: template.imageUrl!,
      location: template.location!,
      category: template.category!,
      severity: template.severity as Severity,
      urgency: template.urgency as Urgency,
      communityImpact: template.communityImpact!,
      communityImpactScore: template.communityImpactScore!,
      priorityScore: template.priorityScore!,
      responsibleAuthority: template.responsibleAuthority!,
      actionPlan: template.actionPlan!,
      complaintEnglish: template.complaintEnglish!,
      complaintHindi: template.complaintHindi!,
      status: "Reported",
      upvotes: Math.floor(10 + Math.random() * 30),
      upvotedBy: [],
      comments: [
        {
          id: "com_demo_1",
          author: "PulsePoint AI Observer",
          text: `Demo incident injected securely. Advanced metrics and bilingual templates fully drafted by Gemini modeling. Ready for resolution orchestration.`,
          createdAt: new Date().toISOString()
        }
      ],
      createdAt: new Date().toISOString(),
      reportedBy: reportedBy || "AI Agent Mission Control"
    };

    reports.unshift(newReport);
    writeReports(reports);

    res.json({ success: true, report: newReport });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Vite Integration & SPA fallback
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 PulsePoint AI full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
