/* Declarative metadata for every editable content collection and settings tab. */
import { dateOnly } from "../../shared/format.js";

const half = (key, label, extra = {}) => ({ key, label, type: "text", ...extra });
const area = (key, label, extra = {}) => ({ key, label, type: "textarea", width: "full", rows: 3, ...extra });
const toggle = (key, label, extra = {}) => ({ key, label, type: "checkbox", ...extra });
const image = (key, label, extra = {}) => ({ key, label, type: "image", width: "full", ...extra });

const pair = (base, labelEn, labelKm, extra = {}) => [
  half(`${base}_en`, labelEn, extra),
  half(`${base}_km`, labelKm, { ...extra, lang: "km" }),
];
const areaPair = (base, labelEn, labelKm, extra = {}) => [
  area(`${base}_en`, labelEn, extra),
  area(`${base}_km`, labelKm, { ...extra, lang: "km" }),
];

const baseDefaults = { is_visible: true };
const baseBadges = (r) => (r.is_visible ? [] : [{ text: "Hidden", kind: "muted" }]);

/* ========================================================================== */
/*  Collections                                                               */
/* ========================================================================== */

export const RESOURCES = {
  experiences: {
    endpoint: "experiences",
    title: "Experiences",
    singular: "experience",
    icon: "briefcase",
    description: "Roles shown in the professional experience timeline. Each role can include bilingual bullet points.",
    sortable: true,
    reorderResource: "experiences",
  },

  "summary-facts": {
    endpoint: "summary-facts",
    title: "Summary facts",
    singular: "fact",
    icon: "list",
    description: "Quick facts listed beside the professional summary.",
    sortable: true,
    visible: true,
    fields: [
      ...pair("label", "Label (EN)", "Label (KM)", { placeholder: "Location" }),
      ...pair("value", "Value (EN)", "Value (KM)", { required: ["value_en"], placeholder: "Phnom Penh, Cambodia" }),
    ],
    defaults: baseDefaults,
    listTitle: (r) => r.value_en || r.value_km || "—",
    listSub: (r) => r.label_en || r.label_km || "",
    badges: baseBadges,
  },

  "summary-stats": {
    endpoint: "summary-stats",
    title: "Summary stats",
    singular: "stat",
    icon: "chart",
    description: "Headline numbers displayed in the summary strip.",
    sortable: true,
    visible: true,
    fields: [
      ...pair("figure", "Figure (EN)", "Figure (KM)", { required: ["figure_en"], placeholder: "15+" }),
      ...pair("label", "Label (EN)", "Label (KM)", { required: ["label_en"], placeholder: "Years in the field" }),
    ],
    defaults: baseDefaults,
    listTitle: (r) => `${r.figure_en || r.figure_km || ""} — ${r.label_en || r.label_km || ""}`,
    listSub: () => "",
    badges: baseBadges,
  },

  education: {
    endpoint: "education",
    title: "Education",
    singular: "education entry",
    icon: "cap",
    description: "Degrees and studies shown in the education grid.",
    sortable: true,
    visible: true,
    fields: [
      ...pair("period", "Period (EN)", "Period (KM)", { placeholder: "2025 – Present" }),
      ...pair("degree", "Degree (EN)", "Degree (KM)", { required: ["degree_en"] }),
      ...pair("school", "School (EN)", "School (KM)"),
      ...pair("location", "Location (EN)", "Location (KM)"),
    ],
    defaults: baseDefaults,
    listTitle: (r) => r.degree_en || r.degree_km || "—",
    listSub: (r) => [r.school_en || r.school_km, r.period_en || r.period_km].filter(Boolean).join(" · "),
    badges: baseBadges,
  },

  certifications: {
    endpoint: "certifications",
    title: "Certifications",
    singular: "certification",
    icon: "award",
    description: "Professional certificates. Numbers are generated automatically in order.",
    sortable: true,
    visible: true,
    fields: [
      ...pair("title", "Title (EN)", "Title (KM)", { required: ["title_en"] }),
      ...pair("category", "Category (EN)", "Category (KM)", { placeholder: "Networking" }),
    ],
    defaults: baseDefaults,
    listTitle: (r) => r.title_en || r.title_km || "—",
    listSub: (r) => r.category_en || r.category_km || "",
    badges: baseBadges,
  },

  "skill-groups": {
    endpoint: "skill-groups",
    title: "Skill groups",
    singular: "skill group",
    icon: "tools",
    description: "Groups that organise the technical skills. Manage individual skills in the Skills section.",
    sortable: true,
    visible: true,
    fields: [...pair("title", "Group title (EN)", "Group title (KM)", { required: ["title_en"] })],
    defaults: baseDefaults,
    listTitle: (r) => r.title_en || r.title_km || "—",
    listSub: () => "",
    badges: baseBadges,
  },

  languages: {
    endpoint: "languages",
    title: "Languages",
    singular: "language",
    icon: "globe",
    description: "Spoken languages and working proficiency levels.",
    sortable: true,
    visible: true,
    fields: [
      ...pair("name", "Language (EN)", "Language (KM)", { required: ["name_en"] }),
      ...pair("level", "Level (EN)", "Level (KM)", { required: ["level_en"] }),
    ],
    defaults: baseDefaults,
    listTitle: (r) => r.name_en || r.name_km || "—",
    listSub: (r) => r.level_en || r.level_km || "",
    badges: baseBadges,
  },

  references: {
    endpoint: "references",
    title: "References",
    singular: "reference",
    icon: "users",
    description: "Professional referees shown in the references section.",
    sortable: true,
    visible: true,
    fields: [
      half("initials", "Avatar initials", { hint: "Up to 3 letters, e.g. SL. Leave blank to derive from the name.", maxlength: 3 }),
      half("phone", "Phone", { type: "tel", placeholder: "+855 69 222 221" }),
      half("email", "Email", { type: "email", placeholder: "name@organisation.org" }),
      ...pair("name", "Full name (EN)", "Full name (KM)", { required: ["name_en"] }),
      ...pair("title", "Job title (EN)", "Job title (KM)"),
      ...pair("org", "Organisation (EN)", "Organisation (KM)"),
    ],
    defaults: baseDefaults,
    listTitle: (r) => r.name_en || r.name_km || "—",
    listSub: (r) => [r.title_en || r.title_km, r.org_en || r.org_km].filter(Boolean).join(" · "),
    badges: baseBadges,
  },

  achievements: {
    endpoint: "achievements",
    title: "Achievements",
    singular: "achievement",
    icon: "star",
    description: "Selected impact stories. Long descriptions automatically get a “read more” dialog.",
    sortable: true,
    visible: true,
    fields: [
      ...pair("tag", "Tag / year (EN)", "Tag / year (KM)", { placeholder: "2026 — Present" }),
      ...pair("title", "Title (EN)", "Title (KM)", { required: ["title_en"] }),
      ...areaPair("description", "Description (EN)", "Description (KM)", { required: ["description_en"], rows: 4 }),
    ],
    defaults: baseDefaults,
    listTitle: (r) => r.title_en || r.title_km || "—",
    listSub: (r) => r.tag_en || r.tag_km || "",
    badges: baseBadges,
  },

  "gallery-photos": {
    endpoint: "gallery-photos",
    title: "Gallery",
    singular: "photo",
    icon: "image",
    description: "Photos shown in the gallery page and the home page coverflow.",
    sortable: true,
    visible: true,
    fields: [
      image("thumb_url", "Thumbnail image", { required: ["thumb_url"], hint: "Shown in the grid and coverflow." }),
      image("large_url", "Full-size image", { hint: "Opened in the lightbox. Leave empty to use the thumbnail." }),
      ...pair("alt", "Alt text (EN)", "Alt text (KM)", { hint: "Describes the photo for accessibility and search." }),
      ...pair("caption", "Caption (EN)", "Caption (KM)", { hint: "Shown only when no date is set — photos with a date display the date." }),
      half("taken_on", "Date taken", { type: "date", hint: "Optional. Sets the year filter chip and the date caption." }),
      toggle("show_in_coverflow", "Include in home page coverflow", { hint: "Uncheck to keep the photo in the gallery only." }),
    ],
    defaults: { ...baseDefaults, show_in_coverflow: true },
    listTitle: (r) => r.caption_en || r.caption_km || r.alt_en || r.alt_km || r.thumb_url || "Photo",
    listSub: (r) => (r.taken_on ? `Taken ${dateOnly(r.taken_on)}` : "Undated"),
    thumb: (r) => r.thumb_url,
    badges: (r) => {
      const out = baseBadges(r);
      if (r.show_in_coverflow) out.push({ text: "Coverflow", kind: "brass" });
      return out;
    },
  },

  "signal-categories": {
    endpoint: "signal-categories",
    title: "Knowledge categories",
    singular: "category",
    icon: "folder",
    description: "Filter categories for the Knowledge / News page. The slug links categories to signals.",
    sortable: true,
    fields: [
      half("slug", "Slug", { type: "slug", required: ["slug"], autoFrom: "label_en", hint: "Lowercase letters, numbers and dashes, e.g. ai-health." }),
      ...pair("label", "Label (EN)", "Label (KM)", { required: ["label_en"] }),
    ],
    defaults: {},
    listTitle: (r) => r.label_en || r.label_km || r.slug,
    listSub: (r) => r.slug,
    badges: () => [],
  },

  signals: {
    endpoint: "signals",
    title: "Knowledge signals",
    singular: "signal",
    icon: "radio",
    description: "Cards shown on the Knowledge / News page.",
    sortable: true,
    visible: true,
    related: ["signal-categories"],
    fields: [
      half("category_slug", "Category", {
        type: "select", required: ["category_slug"], optionsFrom: "signal-categories",
        optionValue: "slug", optionLabel: (r) => `${r.label_en || r.label_km || r.slug} (${r.slug})`,
      }),
      half("link_url", "Link URL", { placeholder: "#news", hint: "Where the card link points — an anchor, page or full https:// URL." }),
      ...pair("tag", "Tag (EN)", "Tag (KM)", { placeholder: "AI" }),
      ...pair("meta", "Meta line (EN)", "Meta line (KM)", { placeholder: "Shenzhen, China · 09 Dec 2026" }),
      ...pair("title", "Title (EN)", "Title (KM)", { required: ["title_en"] }),
      ...areaPair("body", "Body (EN)", "Body (KM)", { required: ["body_en"], rows: 3 }),
      ...pair("link_label", "Link label (EN)", "Link label (KM)", { placeholder: "Read the signal" }),
      half("hue", "Card hue (0–360)", { type: "number", min: 0, max: 360, hint: "Controls the colour of the card artwork." }),
    ],
    defaults: { ...baseDefaults, hue: 210, link_url: "#news" },
    listTitle: (r) => r.title_en || r.title_km || "—",
    listSub: (r) => [r.meta_en || r.meta_km, r.category_slug].filter(Boolean).join(" · "),
    badges: baseBadges,
  },
};

/* ========================================================================== */
/*  Settings tabs                                                             */
/* ========================================================================== */

const sectionBlock = (key, title, note, fields) => ({ title, note, prefix: key, fields });

export const SETTINGS_TABS = [
  {
    key: "seo",
    label: "SEO & sharing",
    icon: "search",
    description: "Browser titles, search descriptions, social sharing cards and the site address.",
    blocks: [
      {
        title: "Home page",
        fields: [
          ...pair("title", "Page title (EN)", "Page title (KM)"),
          ...areaPair("description", "Meta description (EN)", "Meta description (KM)"),
          half("canonical_base", "Canonical site URL", {
            width: "full",
            hint: "Public address used for canonical links, social cards and sitemap.xml — e.g. https://your-domain.com (no trailing slash).",
            placeholder: "https://your-domain.com",
          }),
          image("og_image", "Default sharing image", { hint: "Used for social cards when a page has no dedicated image. Example: logo/logo.png or an uploaded image." }),
        ],
      },
      {
        title: "Gallery page",
        fields: [...pair("gallery_title", "Page title (EN)", "Page title (KM)"), ...areaPair("gallery_description", "Meta description (EN)", "Meta description (KM)")],
      },
      {
        title: "Knowledge / News page",
        fields: [...pair("news_title", "Page title (EN)", "Page title (KM)"), ...areaPair("news_description", "Meta description (EN)", "Meta description (KM)")],
      },
    ],
  },
  {
    key: "profile",
    label: "Profile & contact",
    icon: "user",
    description: "Name, role and contact details used in the summary panel, footer and structured data.",
    blocks: [
      {
        title: "Identity",
        fields: [
          ...pair("name", "Name (EN)", "Name (KM)"),
          ...pair("role", "Role headline (EN)", "Role headline (KM)"),
          ...pair("location", "Location (EN)", "Location (KM)"),
          half("email", "Email", { type: "email" }),
          half("phone1", "Primary phone"),
          half("phone2", "Secondary phone"),
        ],
      },
    ],
  },
  {
    key: "hero",
    label: "Hero",
    icon: "star",
    description: "The opening section of the home page.",
    blocks: [
      {
        title: "Headline & buttons",
        fields: [
          ...pair("line1", "Headline line 1 (EN)", "Headline line 1 (KM)"),
          ...pair("line2", "Headline line 2 (EN)", "Headline line 2 (KM)"),
          ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
          ...areaPair("lede", "Intro paragraph (EN)", "Intro paragraph (KM)"),
          ...pair("btn_primary", "Primary button label (EN)", "Primary button label (KM)"),
          half("btn_primary_href", "Primary button link", { placeholder: "#experiences" }),
          ...pair("btn_secondary", "Secondary button label (EN)", "Secondary button label (KM)"),
          half("btn_secondary_href", "Secondary button link", { placeholder: "#contact" }),
          image("portrait_url", "Portrait image", { hint: "Example: Photos/sections/Hero-portrait.webp or an uploaded image." }),
          ...pair("portrait_alt", "Portrait alt text (EN)", "Portrait alt text (KM)"),
        ],
      },
    ],
  },
  {
    key: "summary",
    label: "Summary",
    icon: "list",
    description: "The professional summary block. Edit the facts and stats in their own sections.",
    blocks: [
      {
        title: "Summary copy",
        fields: [
          ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
          ...pair("title", "Heading (EN)", "Heading (KM)"),
          ...areaPair("lead", "Lead paragraph (EN)", "Lead paragraph (KM)", { rows: 5 }),
          ...pair("btn_primary", "Primary button label (EN)", "Primary button label (KM)"),
          half("btn_primary_href", "Primary button link", { placeholder: "#experiences" }),
          ...pair("btn_secondary", "Secondary button label (EN)", "Secondary button label (KM)"),
          half("btn_secondary_href", "Secondary button link", { placeholder: "#references" }),
        ],
      },
    ],
  },
  {
    key: "sections",
    label: "Section headings",
    icon: "sliders",
    description: "Eyebrow, heading and intro text for every section across the site.",
    blocks: [
      sectionBlock("experiences", "Experiences", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("education", "Education", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("certification", "Certifications", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("skills", "Technical skills", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("references", "References", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
        ...areaPair("note", "Note under the cards (EN)", "Note under the cards (KM)"),
      ]),
      sectionBlock("achievements", "Achievements", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("homeGallery", "Home page gallery", "Text before “ · ” in the eyebrow becomes a link to the gallery page.", [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("gallery", "Gallery page", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
      ]),
      sectionBlock("news", "Knowledge / News page", null, [
        ...pair("eyebrow", "Eyebrow (EN)", "Eyebrow (KM)"),
        ...pair("title", "Heading (EN)", "Heading (KM)"),
        ...areaPair("subtitle", "Intro text (EN)", "Intro text (KM)"),
        ...areaPair("disclaimer", "Disclaimer (EN)", "Disclaimer (KM)"),
      ]),
    ],
  },
  {
    key: "footer",
    label: "Footer",
    icon: "briefcase",
    description: "About text and copyright line in the footer.",
    blocks: [
      {
        title: "Footer copy",
        fields: [...areaPair("about", "About text (EN)", "About text (KM)"), ...pair("copyright", "Copyright (EN)", "Copyright (KM)")],
      },
    ],
  },
  {
    key: "extras",
    label: "Extra headings",
    icon: "bulb",
    description: "Small supporting headings inside other sections.",
    blocks: [
      {
        title: "Languages sub-section",
        fields: [...pair("languages_heading", "Heading (EN)", "Heading (KM)"), ...pair("languages_sub", "Subheading (EN)", "Subheading (KM)")],
      },
    ],
  },
];
