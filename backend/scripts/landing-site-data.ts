export const HERO_CONFIG = {
  headline: "Transform Your Learning Journey",
  subtitle:
    "grotutor offers 500+ expert-led online courses. Competitive Exams, Professional Skills, Academics & more.",
  mediaType: "image" as const,
  searchPlaceholder: "Search batches, courses, tests…",
  searchButtonLabel: "Search",
};

export const STATS_BLOCK = {
  items: [
    { value: "50,000", suffix: "+", label: "Active Students" },
    { value: "500", suffix: "+", label: "Expert Courses" },
    { value: "100", suffix: "+", label: "Expert Tutors" },
    { value: "95", suffix: "%", label: "Success Rate" },
  ],
};

export const WORKSHOP_CTA_BLOCK = {
  headingKicker: "Join",
  heading: "Limitless Learning, Limitless Possibilities!",
  subheading:
    "Join grotutor and unlock a world of knowledge. Our expert-led courses are designed to take you from where you are to where you want to be — at your own pace.",
  learnerKicker: "Learners",
  learnerTitle: "Enrol as a Student",
  learnerPoints: [
    "Learn from India's best tutors",
    "Lifetime course access",
    "Industry-recognised certificates",
    "AI-powered personalized paths",
    "Expert-led courses with real-world projects and mentorship.",
  ],
  learnerCtaText: "JOIN US NOW",
  learnerCtaLink: "/register",
  instructorKicker: "Teachers",
  instructorTitle: "Become an Instructor",
  instructorPoints: [
    "Teach from anywhere in India",
    "Earn from your expertise",
    "Full production support",
    "Free marketing on our platform",
  ],
  instructorCtaText: "Start Teaching",
  instructorCtaLink: "/become-teacher",
};

export const ABOUT_HERO = {
  title: "About grotutor",
  subtitle:
    "Redefining the future of learning — bridging aspiration and achievement through technology, innovation, and expert-led education.",
};

export const ABOUT_VISION_MISSION = {
  visionTitle: "Our Vision",
  visionText:
    "To be the most trusted platform for learning, growth, and transform millions to progress confidently in a rapidly evolving world.",
  visionIcon: "Eye",
  missionTitle: "Our Mission",
  missionText:
    "Deliver accessible, high-quality, industry-relevant education by leveraging technology, expert guidance, and innovation million learners to achieve lifelong success.",
  missionIcon: "Rocket",
};

export const ABOUT_VALUES = {
  items: [
    {
      iconName: "Target",
      title: "Mission-Driven",
      description: "Accessible, high-quality, industry-relevant education for all.",
    },
    {
      iconName: "Users",
      title: "Community First",
      description: "50,000+ learners and instructors powering everything we build.",
    },
    {
      iconName: "Award",
      title: "Excellence Always",
      description: "Rigorous quality review for every course and certificate.",
    },
    {
      iconName: "BookOpen",
      title: "Lifelong Learning",
      description: "Lifetime access, monthly content, non-stop growth.",
    },
    {
      iconName: "Globe",
      title: "Global Reach",
      description: "Learners from India and across the world, connected.",
    },
    {
      iconName: "Sparkles",
      title: "AI-Powered",
      description: "Smart, adaptive learning paths tailored to each student.",
    },
  ],
};

export const ABOUT_WHAT_WE_OFFER = {
  items: [
    {
      iconName: "Target",
      title: "Competitive Exam Prep",
      description: "UPSC, SSC, Banking, Railways, State PSCs",
    },
    {
      iconName: "Briefcase",
      title: "Professional Skills",
      description: "Management, Sales, Digital Transformation & Technology",
    },
    {
      iconName: "Rocket",
      title: "Career Readiness",
      description: "Resume building, Interview prep, Professional Development",
    },
    {
      iconName: "GraduationCap",
      title: "Live Learning & Mentorship",
      description: "Interactive live classes with top educators",
    },
    {
      iconName: "Bot",
      title: "Customized Learning Paths",
      description: "AI-powered, goal-based, adaptive modules",
    },
    {
      iconName: "BookOpen",
      title: "Books & Test Series",
      description: "Study materials and mock tests with detailed analytics",
    },
  ],
};

export const ABOUT_LEADERSHIP = {
  employees: [] as { designation: string; name: string }[],
  importantDirectors: [
    {
      name: "Mrs. Ashwini Vuppala",
      designation: "Executive Director",
      bio: "Seasoned leader in education, finance, and institutional operations. Corporate experience from global organizations driving process excellence. Finance & operations teaching — real-world concepts into practical outcomes. Managed curriculum execution, faculty coordination, academic workflows. Corporate best practices for structured, compliant education systems. Multi-stakeholder coordination across faculty, students, and leadership.",
      photoUrl:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&h=240&fit=crop&q=80",
    },
    {
      name: "Mrs. Mattewada Ramya",
      designation: "Executive Director",
      bio: "Commerce graduate with 5+ years in education & business management. Teaching commerce and business subjects with a practical approach. Family business management — sales, customer relations, inventory, finance. Handling operational and strategic responsibilities in parallel. Integrating theoretical knowledge with real-world business practices. Known for discipline, trust, ethical values, and customer-centric thinking.",
      photoUrl:
        "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=240&h=240&fit=crop&q=80",
    },
    {
      name: "Mr. Jaligama Arun",
      designation: "Chief Executive Officer",
      bio: "Visionary CEO with 10+ years building high-performing organizations. Deep expertise in leadership, talent management, and performance governance. Aligns human capital strategy with business objectives and productivity. Decisive execution, clear communication, effective conflict resolution. Shaping positive workplace cultures and scalable operating models. Innovation, disciplined governance, and people-first leadership.",
      photoUrl:
        "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=240&h=240&fit=crop&q=80",
    },
  ],
};

export const ABOUT_SETTINGS = {
  heroTitle: "Transforming Education, Empowering Futures",
  heroDescription:
    "grotutor is a leading online learning platform dedicated to making quality education accessible to everyone, everywhere.",
  mission:
    "To democratize education by providing affordable, high-quality online courses that empower learners to achieve their professional and personal goals.",
  vision:
    "To become the world's most trusted and impactful online learning platform, shaping the future of education through technology and innovation.",
  stats: [
    { label: "Active Learners", value: "50,000+" },
    { label: "Expert Instructors", value: "200+" },
    { label: "Courses Available", value: "500+" },
    { label: "Countries Reached", value: "45+" },
  ],
  values: ABOUT_VALUES.items.map((item) => ({
    title: item.title,
    description: item.description,
    icon: item.iconName,
  })),
};

export const BANNER_COPY = [
  {
    url: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1920&h=800&fit=crop&q=80",
    title: "Career Focused Professional Courses",
    subtitle: "Designed for the Modern Workforce",
    description:
      "Industry Ready Professional Learning across Business, Finance, and Software Engineering.",
    ctaText: "Explore Courses",
    ctaLink: "/courses",
    secondaryCtaText: "Become an Instructor",
    secondaryCtaLink: "/become-teacher",
    badgeText: "Industry Ready Professional Learning",
    badgeColor: "#6366f1",
    textAlign: "left",
  },
  {
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1920&h=800&fit=crop&q=80",
    title: "Personalized IIT-JEE Mains & Advanced Preparation Programs for Future Engineers",
    subtitle: "Elite Engineering Entrance Preparation",
    description:
      "Comprehensive coaching designed to help students master Physics, Chemistry, and Mathematics with conceptual clarity, mock tests, and performance analytics.",
    ctaText: "Start Learning",
    ctaLink: "/batches",
    secondaryCtaText: "View Categories",
    secondaryCtaLink: "/batches",
    badgeText: "Elite Engineering Entrance Preparation",
    badgeColor: "#f97316",
    textAlign: "left",
  },
  {
    url: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1920&h=800&fit=crop&q=80",
    title: "Smart NEET Preparation for Future Doctors",
    subtitle: "Advanced Medical Entrance Training",
    description:
      "Structured learning programs focused on Biology, Physics, and Chemistry with expert mentorship, test series, and in-depth concept learning.",
    ctaText: "Get Started",
    ctaLink: "/batches",
    secondaryCtaText: "Learn More",
    secondaryCtaLink: "/about-us",
    badgeText: "Advanced Medical Entrance Training",
    badgeColor: "#10b981",
    textAlign: "left",
  },
  {
    url: "https://images.unsplash.com/photo-1588075592446-265fd1e6e76f?w=1920&h=800&fit=crop&q=80",
    title: "Limitless Learning, Limitless Possibilities!",
    subtitle: "Expert-led courses with real-world projects and mentorship",
    description:
      "Join grotutor and unlock a world of knowledge. Learn at your own pace with lifetime access to all materials.",
    ctaText: "JOIN US NOW",
    ctaLink: "/register",
    secondaryCtaText: null as string | null,
    secondaryCtaLink: null as string | null,
    badgeText: "Workshops & Bootcamps",
    badgeColor: "#8b5cf6",
    textAlign: "center",
  },
  {
    url: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1920&h=800&fit=crop&q=80",
    title: "Empowering the Next Generation of Leaders",
    subtitle: "Corporate training solutions for teams of all sizes",
    description:
      "Upskill your workforce with customized training programs designed for enterprise success.",
    ctaText: "Contact Us",
    ctaLink: "/contact",
    secondaryCtaText: "For Teams",
    secondaryCtaLink: "/contact",
    badgeText: "Enterprise Solutions",
    badgeColor: "#ec4899",
    textAlign: "right",
  },
];

export const FOOTER_BLURB =
  "Redefining the future of learning — bridging the gap between aspiration and achievement. At grotutor, we don't just teach; we transform potential into performance.";

export const EXPLORE_BLOCK = {
  tiles: [
    {
      href: "/batches",
      mark: "EX",
      title: "Exams / batches",
      detail: "Live timetable",
      tone: "batch",
      actionLabel: "Open",
    },
    {
      href: "/courses",
      mark: "CR",
      title: "Career / courses",
      detail: "Recorded library",
      tone: "course",
      actionLabel: "Open",
    },
    {
      href: "/coding",
      mark: "CD",
      title: "Coding tests",
      detail: "Problem set",
      tone: "neutral",
      actionLabel: "Open",
    },
  ],
};

export const PAGE_CHROME_BLOCK = {
  aboutKicker: "Institute",
  aboutInstructorsTitle: "Instructors",
  aboutInstructorsAction: "All instructors",
  aboutInstructorsHref: "/instructors",
  aboutCtaTitle: "Start with a batch",
  aboutCtaBody: "Browse live batches or recorded courses.",
  aboutCtaPrimaryLabel: "Browse batches",
  aboutCtaPrimaryHref: "/batches",
  aboutCtaSecondaryLabel: "Teach with us",
  aboutCtaSecondaryHref: "/become-teacher",
  aboutValuesKicker: "What We Stand For",
  aboutValuesTitle: "Our Core Values",
  aboutOfferingsKicker: "Our Services",
  aboutOfferingsTitle: "What We Offer",
  aboutLeadershipKicker: "People",
  aboutLeadershipTitle: "Leadership",
  instructorsKicker: "Learn from the Best",
  instructorsTitle: "Our Instructors",
  instructorsSubtitle:
    "Meet our team of expert instructors — industry leaders, researchers, and educators who are passionate about helping you succeed.",
  instructorsTeachCta: "Teach with us",
  instructorsTeachHref: "/become-teacher",
  instructorsSearchPlaceholder: "Search faculty…",
  instructorsTeachKicker: "For educators",
  instructorsTeachHeading: "Want to teach on grotutor?",
  instructorsTeachBody: "Share your expertise with a cohort. We handle the platform.",
  instructorsTeachPrimaryLabel: "Become an instructor",
  instructorsTeachPrimaryHref: "/become-teacher",
  instructorsTeachSecondaryLabel: "Browse courses",
  instructorsTeachSecondaryHref: "/courses",
  servicesKicker: "What We Offer",
  servicesTitle: "Our Services",
  servicesSubtitle:
    "Comprehensive learning solutions designed to help you succeed in your academic and professional journey.",
  servicesApplyLabel: "Apply",
  blogKicker: "Writing",
  blogTitle: "The grotutor blog",
  blogSubtitle:
    "Study method, exam strategy, and what we are changing in the product.",
};

export const HOME_SECTION_COPY: {
  key: string;
  title: string;
  subtitle: string | null;
  config: Record<string, string>;
}[] = [
    {
      key: "banners",
      title: "Transform Your Learning Journey",
      subtitle: null,
      config: { kicker: "Offers" },
    },
    { key: "hero", title: "", subtitle: null, config: {} },
    {
      key: "categories",
    title: "Our Best Categories",
    subtitle: "Explore our wide range of courses across different domains",
    config: {
      kicker: "Browse Categories",
      actionLabel: "See all",
      actionHref: "/batches",
      rowAction: "Open",
    },
  },
  {
    key: "courses",
    title: "Most Popular Courses",
    subtitle: null,
    config: {
      kicker: "Featured Courses",
      actionLabel: "See all courses",
      actionHref: "/batches",
      cardStyle: "portrait",
      layout: "showcase",
      libraryKicker: "Library",
      libraryTitle: "Most Popular Courses",
      libraryActionLabel: "See all courses",
      libraryActionHref: "/courses",
    },
  },
  {
    key: "why",
    title: "Why Students Choose Us for Gaining Knowledge!",
    subtitle:
      "We combine expert instruction, cutting-edge technology, and a supportive community to create learning experiences that truly transform careers. Our students consistently achieve top ranks and land dream roles. Join With Us to Learn Future-Ready Skills — become part of our learning community and gain access to industry-relevant courses designed by experts.",
    config: {
      kicker: "Campus",
      actionLabel: "More About Us",
      actionHref: "/about-us",
    },
  },
  {
    key: "instructors",
    title: "Meet the Instructors",
    subtitle: "Learn from industry leaders and experienced educators",
    config: {
      kicker: "Our Experts",
      actionLabel: "All instructors",
      actionHref: "/instructors",
    },
  },
  {
    key: "workshop",
    title: WORKSHOP_CTA_BLOCK.heading,
    subtitle: WORKSHOP_CTA_BLOCK.subheading,
    config: { kicker: "Join" },
  },
  {
    key: "faq",
    title: "Have Questions? We've Got Answers",
    subtitle: null,
    config: { kicker: "FAQ" },
  },
  {
    key: "testimonials",
    title: "What Our Learners Say",
    subtitle: null,
    config: { kicker: "Notes" },
  },
  {
    key: "about",
    title: ABOUT_HERO.title,
    subtitle: ABOUT_HERO.subtitle,
    config: {
      kicker: "Institute",
      actionLabel: "More About Us",
      actionHref: "/about-us",
    },
  },
  { key: "stats", title: "Platform statistics", subtitle: null, config: {} },
  {
    key: "services",
    title: "Our Services",
    subtitle:
      "Comprehensive learning solutions designed to help you succeed in your academic and professional journey.",
    config: {
      kicker: "What We Offer",
      actionLabel: "All services",
      actionHref: "/services",
      rowAction: "Open",
    },
  },
  { key: "brands", title: "Partners", subtitle: null, config: {} },
  {
    key: "explore",
    title: "Explore",
    subtitle: null,
    config: { kicker: "Start" },
  },
  {
    key: "coding",
    title: "Coding tests",
    subtitle: null,
    config: {
      kicker: "Lab",
      actionLabel: "View all",
      actionHref: "/coding",
      guestTitle: "Sign in to open the problem set",
      guestBody: "Guest listing needs a public problems API.",
      guestCta: "Sign in",
      guestHref: "/login?redirect=/coding",
    },
  },
];
