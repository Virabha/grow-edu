import type { BlockDefinition } from './content-blocks.types';

export const CONTENT_BLOCKS: Record<string, BlockDefinition> = {
  stats: {
    meta: {
      title: 'Stats strip',
      description:
        'The headline numbers shown directly under the hero on the landing page.',
    },
    fields: [
      {
        key: 'items',
        label: 'Statistics',
        type: 'repeater',
        help: 'Shown left to right. Remove them all to hide the strip.',
        itemFields: [
          { key: 'value', label: 'Value', type: 'text', placeholder: '50,000' },
          { key: 'suffix', label: 'Suffix', type: 'text', placeholder: '+' },
          { key: 'label', label: 'Label', type: 'text', placeholder: 'Active Students' },
        ],
      },
    ],
    defaults: {
      items: [
        { value: '50,000', suffix: '+', label: 'Active Students' },
        { value: '500', suffix: '+', label: 'Expert Courses' },
        { value: '100', suffix: '+', label: 'Expert Tutors' },
        { value: '95', suffix: '%', label: 'Success Rate' },
      ],
    },
  },

  'workshop-cta': {
    meta: {
      title: 'Workshop call to action',
      description:
        'The two-column call to action near the bottom of the landing page.',
    },
    fields: [
      { key: 'headingKicker', label: 'Section kicker', type: 'text' },
      { key: 'heading', label: 'Section heading', type: 'text' },
      {
        key: 'subheading',
        label: 'Section subheading',
        type: 'textarea',
      },
      { key: 'learnerKicker', label: 'Learner column kicker', type: 'text' },
      { key: 'learnerTitle', label: 'Learner column heading', type: 'text' },
      {
        key: 'learnerPoints',
        label: 'Learner bullet points',
        type: 'list',
        placeholder: 'Learn from India\'s best tutors',
      },
      { key: 'learnerCtaText', label: 'Learner button text', type: 'text' },
      { key: 'learnerCtaLink', label: 'Learner button link', type: 'text' },
      { key: 'instructorKicker', label: 'Instructor column kicker', type: 'text' },
      { key: 'instructorTitle', label: 'Instructor column heading', type: 'text' },
      {
        key: 'instructorPoints',
        label: 'Instructor bullet points',
        type: 'list',
        placeholder: 'Teach from anywhere in India',
      },
      { key: 'instructorCtaText', label: 'Instructor button text', type: 'text' },
      { key: 'instructorCtaLink', label: 'Instructor button link', type: 'text' },
    ],
    defaults: {
      headingKicker: 'Join',
      heading: 'Limitless Learning, Limitless Possibilities!',
      subheading:
        'Join grotutor and unlock a world of knowledge. Our expert-led courses are designed to take you from where you are to where you want to be — at your own pace.',
      learnerKicker: 'Learners',
      learnerTitle: 'Enrol as a Student',
      learnerPoints: [
        "Learn from India's best tutors",
        "Lifetime course access",
        "Industry-recognised certificates",
        "AI-powered personalized paths",
        "Expert-led courses with real-world projects and mentorship.",
      ],
      learnerCtaText: 'JOIN US NOW',
      learnerCtaLink: '/register',
      instructorKicker: 'Teachers',
      instructorTitle: 'Become an Instructor',
      instructorPoints: [
        'Teach from anywhere in India',
        'Earn from your expertise',
        'Full production support',
        'Free marketing on our platform',
      ],
      instructorCtaText: 'Start Teaching',
      instructorCtaLink: '/become-teacher',
    },
  },

  explore: {
    meta: {
      title: 'Explore tiles',
      description: 'Shortcut cards on the homepage explore strip.',
    },
    fields: [
      {
        key: 'tiles',
        label: 'Tiles',
        type: 'repeater',
        help: 'Remove them all to hide the strip.',
        itemFields: [
          { key: 'href', label: 'Link', type: 'text', placeholder: '/batches' },
          { key: 'mark', label: 'Mark', type: 'text', placeholder: 'EX' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'detail', label: 'Detail', type: 'text' },
          { key: 'tone', label: 'Tone', type: 'text', placeholder: 'batch | course | neutral' },
          { key: 'actionLabel', label: 'Action label', type: 'text', placeholder: 'Open' },
        ],
      },
    ],
    defaults: {
      tiles: [
        {
          href: '/batches',
          mark: 'EX',
          title: 'Exams / batches',
          detail: 'Live timetable',
          tone: 'batch',
          actionLabel: 'Open',
        },
        {
          href: '/courses',
          mark: 'CR',
          title: 'Career / courses',
          detail: 'Recorded library',
          tone: 'course',
          actionLabel: 'Open',
        },
        {
          href: '/coding',
          mark: 'CD',
          title: 'Coding tests',
          detail: 'Problem set',
          tone: 'neutral',
          actionLabel: 'Open',
        },
      ],
    },
  },

  'page-chrome': {
    meta: {
      title: 'Page chrome',
      description:
        'Headings and calls to action on About, Instructors, and Services pages.',
    },
    fields: [
      { key: 'aboutKicker', label: 'About kicker', type: 'text' },
      { key: 'aboutInstructorsTitle', label: 'About instructors heading', type: 'text' },
      { key: 'aboutInstructorsAction', label: 'About instructors link label', type: 'text' },
      { key: 'aboutInstructorsHref', label: 'About instructors link', type: 'text' },
      { key: 'aboutCtaTitle', label: 'About bottom heading', type: 'text' },
      { key: 'aboutCtaBody', label: 'About bottom text', type: 'textarea' },
      { key: 'aboutCtaPrimaryLabel', label: 'About primary button', type: 'text' },
      { key: 'aboutCtaPrimaryHref', label: 'About primary link', type: 'text' },
      { key: 'aboutCtaSecondaryLabel', label: 'About secondary button', type: 'text' },
      { key: 'aboutCtaSecondaryHref', label: 'About secondary link', type: 'text' },
      { key: 'instructorsKicker', label: 'Instructors page kicker', type: 'text' },
      { key: 'instructorsTitle', label: 'Instructors page title', type: 'text' },
      { key: 'instructorsSubtitle', label: 'Instructors page subtitle', type: 'textarea' },
      { key: 'instructorsTeachCta', label: 'Instructors hero button', type: 'text' },
      { key: 'instructorsTeachHref', label: 'Instructors hero link', type: 'text' },
      { key: 'instructorsSearchPlaceholder', label: 'Instructors search placeholder', type: 'text' },
      { key: 'instructorsTeachKicker', label: 'Instructors footer kicker', type: 'text' },
      { key: 'instructorsTeachHeading', label: 'Instructors footer heading', type: 'text' },
      { key: 'instructorsTeachBody', label: 'Instructors footer text', type: 'textarea' },
      { key: 'instructorsTeachPrimaryLabel', label: 'Instructors footer primary button', type: 'text' },
      { key: 'instructorsTeachPrimaryHref', label: 'Instructors footer primary link', type: 'text' },
      { key: 'instructorsTeachSecondaryLabel', label: 'Instructors footer secondary button', type: 'text' },
      { key: 'instructorsTeachSecondaryHref', label: 'Instructors footer secondary link', type: 'text' },
      { key: 'servicesKicker', label: 'Services page kicker', type: 'text' },
      { key: 'servicesTitle', label: 'Services page title', type: 'text' },
      { key: 'servicesSubtitle', label: 'Services page subtitle', type: 'textarea' },
      { key: 'servicesApplyLabel', label: 'Services row action', type: 'text' },
    ],
    defaults: {
      aboutKicker: 'Institute',
      aboutInstructorsTitle: 'Instructors',
      aboutInstructorsAction: 'All instructors',
      aboutInstructorsHref: '/instructors',
      aboutCtaTitle: 'Start with a batch',
      aboutCtaBody: 'Browse live batches or recorded courses.',
      aboutCtaPrimaryLabel: 'Browse batches',
      aboutCtaPrimaryHref: '/batches',
      aboutCtaSecondaryLabel: 'Teach with us',
      aboutCtaSecondaryHref: '/become-teacher',
      instructorsKicker: 'Learn from the Best',
      instructorsTitle: 'Our Instructors',
      instructorsSubtitle:
        'Meet our team of expert instructors — industry leaders, researchers, and educators who are passionate about helping you succeed.',
      instructorsTeachCta: 'Teach with us',
      instructorsTeachHref: '/become-teacher',
      instructorsSearchPlaceholder: 'Search faculty…',
      instructorsTeachKicker: 'For educators',
      instructorsTeachHeading: 'Want to teach on grotutor?',
      instructorsTeachBody: 'Share your expertise with a cohort. We handle the platform.',
      instructorsTeachPrimaryLabel: 'Become an instructor',
      instructorsTeachPrimaryHref: '/become-teacher',
      instructorsTeachSecondaryLabel: 'Browse courses',
      instructorsTeachSecondaryHref: '/courses',
      servicesKicker: 'What We Offer',
      servicesTitle: 'Our Services',
      servicesSubtitle:
        'Comprehensive learning solutions designed to help you succeed in your academic and professional journey.',
      servicesApplyLabel: 'Apply',
    },
  },
};

export const CONTENT_BLOCK_KEYS = Object.keys(CONTENT_BLOCKS);
