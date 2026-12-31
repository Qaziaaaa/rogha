export type EventStatus = 'upcoming' | 'done';
export type RegistrationStatus = 'pending' | 'approved' | 'declined';
export type FormFieldType = 'text' | 'email' | 'phone' | 'textarea' | 'select';
export type PaymentCategory = '' | 'regular' | 'student';

export interface EventFormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder: string;
  options: string[];
}

export interface RegistrationAnswer {
  id: string;
  label: string;
  value: string;
}

export interface RoghaEvent {
  slug: string;
  title: string;
  subtitle: string;
  speaker: string;
  shortDescription: string;
  description: string;
  date: string;
  time: string;
  venueName: string;
  venueAddress: string;
  coverImageUrl: string;
  feeAmount: number;
  feeCurrency: string;
  paymentInstructions: string;
  status: EventStatus;
  registrationOpen: boolean;
  featured: boolean;
  formFields: EventFormField[];
  createdAt: string;
  updatedAt: string;
}

export interface EventRegistration {
  id: string;
  referenceCode: string;
  eventSlug: string;
  eventTitle: string;
  fullName: string;
  email: string;
  phone: string;
  note: string;
  answers: RegistrationAnswer[];
  paymentCategory: PaymentCategory;
  screenshotFile: string;
  studentIdFile: string;
  status: RegistrationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RegistrationStatusLookupItem {
  referenceCode: string;
  eventSlug: string;
  eventTitle: string;
  fullName: string;
  status: RegistrationStatus;
  date: string;
  time: string;
  venueName: string;
  createdAt: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  eventSlug: string;
  eventTitle: string;
  takenDate: string;
  featured: boolean;
  createdAt: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
}

export interface Collaborator {
  name: string;
  logoUrl: string;
  note: string;
  url: string;
}

export interface SiteSettings {
  instagramUrl: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  communityStatement: string;
  aboutParagraphs: string;
  defaultPaymentNote: string;
  teamMembers: TeamMember[];
  collaborators: Collaborator[];
}

export const DEFAULT_FORM_FIELDS: EventFormField[] = [
  {
    id: 'full_name',
    label: 'Full name',
    type: 'text',
    required: true,
    placeholder: 'Your full name',
    options: [],
  },
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    placeholder: 'you@example.com',
    options: [],
  },
  {
    id: 'phone',
    label: 'Phone / WhatsApp',
    type: 'phone',
    required: true,
    placeholder: '03XX XXXXXXX',
    options: [],
  },
  {
    id: 'affiliation',
    label: 'Profession',
    type: 'text',
    required: false,
    placeholder: 'Student, researcher, engineer, reader...',
    options: [],
  },
  {
    id: 'note',
    label: 'Question or note',
    type: 'textarea',
    required: false,
    placeholder: 'Any thought or question you want to bring',
    options: [],
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  instagramUrl: 'https://instagram.com/rogha_pk',
  contactEmail: '',
  contactPhone: '',
  city: 'Peshawar, Pakistan',
  communityStatement:
    'A community club of intellectuals gathering across Peshawar for sharp debate, heritage walks, and unhurried conversation over chai.',
  aboutParagraphs:
    'Rogha (روغه) is an intellectual community club rooted in Peshawar. Instead of formal lecture halls or rehearsed panels, we meet in cafes, courtyards, and historic quarters where ideas can be tested openly and strangers leave as peers.\n\nWhether around a table for Social Gossip aur Ek Cup Chai or walking the lanes of Androon-e-Shehar with historians and archaeologists, each gathering stays small, curious, and honest.',
  defaultPaymentNote:
    'Transfer the fee, choose your payment category, and attach the required screenshots. Student applications need both a student ID and payment screenshot.',
  teamMembers: [
    {
      name: 'Rogha Team',
      role: 'Organizer',
      bio: 'Building spaces for honest conversation, curiosity, and community in Peshawar.',
      imageUrl: '',
    },
    {
      name: 'Rogha Team',
      role: 'Co-organizer',
      bio: 'Helping bring thoughtful people together over chai, ideas, and shared learning.',
      imageUrl: '',
    },
  ],
  collaborators: [],
};

export const ROGHA_LOGO_PATH = '/assets/aistudio/image.png_2f3f8311_a2763ca2.jpg';
