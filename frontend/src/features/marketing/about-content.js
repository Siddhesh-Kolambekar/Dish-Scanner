import {
  Calculator,
  Clock,
  Database,
  QrCode,
  Settings,
  Shield,
  Users,
} from "lucide-react";

export const ABOUT_TABS = ["features", "how it works", "technical", "faq"];

export const FEATURES = [
  {
    icon: QrCode,
    title: "QR Code Scanning",
    description:
      "Our advanced QR scanning technology provides instant access to detailed nutritional information. Simply point your camera at any compatible QR code to receive comprehensive dish details.",
    highlights: [
      { icon: Clock, text: "Instant recognition" },
      { icon: Shield, text: "Verified data" },
    ],
  },
  {
    icon: Calculator,
    title: "Dynamic Tracking",
    description:
      "Experience real-time calorie updates as you modify portions and ingredients. Our sophisticated calculation engine ensures accuracy while maintaining ease of use.",
    highlights: [
      { icon: Users, text: "Multi-portion support" },
      { icon: Database, text: "Extensive database" },
    ],
  },
  {
    icon: Settings,
    title: "Smart Customization",
    description:
      "Tailor your meals to your preferences with our intuitive portion adjustment system. Save your modifications for quick access in future scans.",
    highlights: [
      { icon: Clock, text: "Quick modifications" },
      { icon: Users, text: "Personal profiles" },
    ],
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    icon: QrCode,
    label: "Step 1:",
    text: "Scan the QR code on your food dish.",
  },
  {
    icon: Calculator,
    label: "Step 2:",
    text: "The app automatically calculates the total calorie count of the dish based on its ingredients and portions.",
  },
  {
    icon: Clock,
    label: "Step 3:",
    text: "Track your food consumption and make informed decisions about your dietary habits.",
  },
];

export const TECHNICAL_DETAILS = [
  {
    label: "Frontend:",
    text: "The frontend is built using React, offering a smooth and interactive user experience. The UI is fully responsive and optimized for both mobile and desktop devices.",
  },
  {
    label: "Backend:",
    text: "The backend is powered by Node.js and Express, providing a RESTful API to handle all app interactions. The system processes QR code data, performs calorie calculations, and updates the database.",
  },
  {
    label: "Database:",
    text: "MongoDB is used to store nutritional information, food dish data, and user profiles. This flexible, NoSQL database allows for easy management and scaling.",
  },
  {
    label: "QR Code Scanning:",
    text: "We use a custom QR code format that includes detailed information about the dish, such as ingredients, portion sizes, and calorie content. The QR code is processed by our system to extract and display the relevant data.",
  },
];

export const FAQ_ITEMS = [
  {
    question: "How accurate is the calorie counting?",
    answer:
      "Our system uses a regularly updated database of verified nutritional information. Calorie counts are accurate to within ±5% for standard portions.",
  },
  {
    question: "What types of QR codes are supported?",
    answer:
      "We support our standardized JSON-based QR format that includes dish name, ingredients, and portions. The system can process both static and dynamic QR codes.",
  },
  {
    question: "Can I share this QR code with others?",
    answer:
      "Yes, you can easily share the QR code. It will provide universal access to the information, making it convenient for anyone who scans it.",
  },
  {
    question: "How can I modify the quantities of dish items?",
    answer:
      "Once a QR code is scanned, you can adjust the quantity of individual ingredients, and the app will automatically recalculate the total calorie count in real-time.",
  },
  {
    question: "Is there a backend for managing dishes and constituents?",
    answer:
      "Yes, the backend is built with Node.js and MongoDB to manage the inventory of dishes and constituent items, allowing CRUD operations for dish creation and updating calorie information.",
  },
];
