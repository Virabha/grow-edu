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
          { key: 'label', label: 'Label', type: 'text', placeholder: 'Learners enrolled' },
        ],
      },
    ],
    defaults: {
      items: [
        { value: '50,000', suffix: '+', label: 'Learners enrolled' },
        { value: '500', suffix: '+', label: 'Expert-led courses' },
        { value: '100', suffix: '+', label: 'Mentors and instructors' },
        { value: '95', suffix: '%', label: 'Completion satisfaction' },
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
      { key: 'learnerTitle', label: 'Learner column heading', type: 'text' },
      {
        key: 'learnerPoints',
        label: 'Learner bullet points',
        type: 'list',
        placeholder: 'Live cohorts with real mentors',
      },
      { key: 'learnerCtaText', label: 'Learner button text', type: 'text' },
      { key: 'learnerCtaLink', label: 'Learner button link', type: 'text' },
      { key: 'instructorTitle', label: 'Instructor column heading', type: 'text' },
      {
        key: 'instructorPoints',
        label: 'Instructor bullet points',
        type: 'list',
        placeholder: 'Reach thousands of motivated learners',
      },
      { key: 'instructorCtaText', label: 'Instructor button text', type: 'text' },
      { key: 'instructorCtaLink', label: 'Instructor button link', type: 'text' },
    ],
    defaults: {
      learnerTitle: 'For learners',
      learnerPoints: [
        'Live cohorts with mentors who have done the work',
        'Graded assignments and real feedback',
        'Lifetime access to every recording',
      ],
      learnerCtaText: 'Browse batches',
      learnerCtaLink: '/batches',
      instructorTitle: 'For instructors',
      instructorPoints: [
        'Reach thousands of motivated learners',
        'Tools for live classes, grading and doubts',
        'Transparent revenue share',
      ],
      instructorCtaText: 'Teach with us',
      instructorCtaLink: '/become-teacher',
    },
  },
};

export const CONTENT_BLOCK_KEYS = Object.keys(CONTENT_BLOCKS);
