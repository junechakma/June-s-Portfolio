export const USER = {
  name: "June Chakma",
  username: "junechakma",
  pronouns: "he/him",
  gender: "male" as const,
  location: "Dhaka, Bangladesh",
  locationMapUrl: "https://www.google.com/maps/search/?api=1&query=Dhaka+Bangladesh",
  email: "junechakma50@gmail.com",
  phone: "+8801533552438",
  phoneDisplay: "+880 1533 552438",
  whatsappUrl: `https://wa.me/8801533552438?text=${encodeURIComponent("Hi June, I found your portfolio and would like to talk.")}`,
  timeZone: "Asia/Dhaka",
  avatarDark: "/images/me-black.png",
  avatarLight: "/images/me-white.png",
  flipSentences: [
    "Web Developer",
    "Tech Enthusiast",
    "Dedicated Professional",
    "Researcher",
    "App Developer",
    "Educator",
  ],
  about: `- **Fullstack developer** (frontend, backend, and mobile) with expertise in **React.js**, **Next.js**, **Node.js**, **Flutter**, and **JavaScript** — building web and mobile applications with a focus on clean architecture and attention to detail.
- Co-founder of **Wydiz** — a results-driven web studio delivering premium websites in a **7–10 day sprint**: clear offers, clean design, strong CTAs, and mobile-first performance built for businesses that need results, not just aesthetics.
- Delivered projects for **25+ international clients** on Fiverr and Upwork; worked as Jr. Frontend Developer at **CompileQ** and currently serving as **Executive Officer (IT)** at the Faculty of **FCSDI**, UCSI University BD.
- Completed the **B-JET** (Bangladesh-Japan ICT Engineers' Training Program) 6-month training and currently working contractually as a **Web Developer** for the program — grooming Bangladeshi ICT engineers for the Japanese IT sector.
- Proficient in AI-assisted development using **Claude Code**, **Cursor**, and **Windsurf** — leveraging **ChatGPT**, **Claude**, **Gemini**, and **Grok** to streamline coding, debugging, and optimization.
- Creator of **ChangmaBhach**: an ML-powered mobile app for Chakma language learning built with **Flutter** and **TensorFlow Lite**.
- **Researcher** in low-resource language computing — building phonetic input and RAG-based translation tools for the **Chakma script**; co-author of two peer-reviewed papers in **Elsevier SSHO** and **IEEE ICCIT 2025**.
- **Co-wrote** a book showcased at Amar Ekushey Book Fair 2024 — combining technical expertise with an **Educational Technology** background.
- **Mission:** Creating software that delivers exceptional user experiences while constantly adapting to stay at the forefront of technology.`,
  jobs: [
    {
      title: "Freelancer & Co-founder",
      company: "Wydiz",
    },
    {
      title: "Executive Officer (IT)",
      company: "UCSI University BD",
      website: "https://www.bangladesh.ucsiuniversity.edu.my/",
    },
    {
      title: "Published Researcher",
      company: "IEEE ICCIT 2025 & Elsevier SSHO",
      website: "https://doi.org/10.1109/ICCIT68739.2025.11491167",
    },
  ] as { title: string; company: string; website?: string }[],
};
