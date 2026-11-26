export type Achievement = {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  description: string;
  link?: string;
  linkLabel?: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "elsevier-paper",
    title: "Co-Author — Journal Article",
    subtitle: "Elsevier · Social Sciences & Humanities Open (SSHO)",
    date: "Dec 2025",
    description: `Co-authored **"Reimagining Personalized Learning: A Gamified, Culturally Responsive Approach to Multiple Intelligence Assessment through the Buddhimotta App for University Students in Bangladesh"** — published in Social Sciences & Humanities Open, Elsevier. Open access (CC BY-NC-ND 4.0).\n\nAuthors: Sumona Afroz, Swapnil Tarafdar, **June Chakma**, Md. Ashraf Uzzaman\n\nDOI: **10.1016/j.ssaho.2025.102296**`,
    link: "https://doi.org/10.1016/j.ssaho.2025.102296",
    linkLabel: "View Publication (DOI)",
  },
  {
    id: "iccit-paper",
    title: "Co-Author — IEEE Conference Paper",
    subtitle: "28th International Conference on Computer and Information Technology (ICCIT 2025)",
    date: "Dec 2025",
    description: `Co-authored **"Buddhimotta: A React Native Mobile Application for Gamified Assessment of Multiple Intelligences and Personalized Learning in Bengali"** — presented at ICCIT 2025 and published in IEEE Xplore.\n\nAuthors: Swapnil Tarafdar, Sumona Afroz, **June Chakma**, Md. Ashraf Uzzaman\n\nDOI: **10.1109/ICCIT68739.2025.11491167**`,
    link: "https://doi.org/10.1109/ICCIT68739.2025.11491167",
    linkLabel: "View Publication (DOI)",
  },
  {
    id: "book-ekushey",
    title: "Co-Writer — Technology in Education & Smart Bangladesh",
    subtitle: "Gourab Prokashon · Amar Ekushey Book Fair 2024",
    date: "2024",
    description: `Co-wrote a book showcased at the **Amar Ekushey Book Fair 2024**. Published by Gourab Prokashon.\n\nISBN: **9789849875499** — Available at Rokomari.`,
    link: "https://www.rokomari.com/book/search/result?pub_name=Gourab+Prokashon",
    linkLabel: "View on Rokomari",
  },
];
