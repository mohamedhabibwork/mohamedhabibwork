# Specs for the editorial site components (the layouts mohamedhabib.work actually ships, from src/site.css).
# exec()'d by build_ds.py after components_cv.py. Demo copy is the site's real content (scripts/seed.ts, messages/).
WIDE.update({"Intro": 1100, "WorkIndex": 1100, "OfferList": 1100, "PageHead": 1100})

comp("Intro", "Site", 1320, """
The home page opener: a fluid Barlow title, one lead sentence, two actions, and a "now" aside with the current role, location and availability.

- The title is a statement of role, sentence case, ending with a full stop. It scales with `fluid-hero` (44px to 104px); never uppercase it, that is the lockup's job.
- `now` takes at most three facts. Mark the availability line `live` to give it the lime dot.
- One `primary` action, one `outline`. Under 900px the aside drops below the text.
- In Arabic the title keeps a 1.4 line height and no tracking (see Arabic in the brand book).
- Consumer provides: title, lead, the action buttons and the `now` facts.
""", """
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  /** Up to three facts shown beside the title. `live` adds the lime dot. */
  now?: { label: string; value: ReactNode; live?: boolean }[];
  className?: string;
""", """
h("div",{className:"mh-stack",style:{gap:32}},
  h(M.Intro,{title:"Senior Full-Stack Engineer & team leader.",lead:"Microservices, cloud-native and scalable systems — from product requirements to production.",actions:[h(M.Button,{key:1,size:"lg",trailingIcon:"arrow-right"},"See my work"),h(M.Button,{key:2,size:"lg",variant:"outline",leadingIcon:"download"},"Download CV")],now:[{label:"Currently",value:"Senior Full Stack Developer at BlackStone eIT"},{label:"Based in",value:"Cairo, Egypt · Remote worldwide"},{label:"Availability",value:"Open to cloud-native, high-impact products · replies within 24 hours",live:true}]}),
  h("div",{lang:"ar",dir:"rtl"},h(M.Intro,{title:"مهندس برمجيات متكامل أول وقائد فريق.",lead:"مهندس برمجيات أول وقائد فريق بخبرة تتجاوز ٧ سنوات في بناء منصات ويب قابلة للتوسّع لقطاعات النقل والرعاية الصحية والتقنية المالية.",actions:[h(M.Button,{key:1,size:"lg",trailingIcon:"arrow-right"},"شاهد أعمالي"),h(M.Button,{key:2,size:"lg",variant:"outline",leadingIcon:"download"},"حمّل السيرة الذاتية")],now:[{label:"المقر",value:"القاهرة، مصر · عن بُعد حول العالم"},{label:"التوفّر",value:"متاح للمنتجات السحابية عالية الأثر · أردّ خلال ٢٤ ساعة",live:true}]})))
""")

comp("Facts", "Site", 110, """
A single line of headline numbers under the intro: the number in Barlow, its label after it. No cards, no icons.

- Three to five facts. Numbers over adjectives: "7+", "95%", never "many".
- Only numbers you can back up; these are read as claims.
- Wraps to more lines on narrow screens; the number and its label never split.
""", """
  items: { label: string; value: string }[];
  /** Accessible name of the list. Default "Highlights". */
  label?: string;
  className?: string;
""", """
h(M.Facts,{items:[{label:"Years experience",value:"7+"},{label:"Projects delivered",value:"50+"},{label:"Industries served",value:"6+"},{label:"Delivery success",value:"95%"}]})
""")

comp("PageHead", "Site", 170, """
The title of a page or of a home-page section: a fluid Barlow heading (`fluid-page`, 32px to 56px), an optional link on the same line, and one sentence beneath.

- Use `as="h1"` once per page, `h2` (default) for sections.
- For small in-page headings with an eyebrow, use SectionHeading instead.
- Consumer provides: title, and optionally the description and a ghost Button as `action`.
""", """
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  as?: "h1" | "h2";
  className?: string;
""", """
h(M.PageHead,{title:"Projects",description:"Platforms I've built and led across transportation, healthcare, fintech and more.",action:h(M.Button,{variant:"ghost",trailingIcon:"arrow-right"},"All 8 projects")})
""")

comp("WorkIndex", "Site", 470, """
Projects as an index, not a card grid: year, title with a one-line summary, the first three technologies, and the category, separated by hairlines.

- This is the site's default way to list work. Use ProjectCard only where a picture has to lead (a case-study footer, a slide).
- The title turns `accent-text` on hover and focus. With a `cover`, the picture fades in beside the row on pointer devices 900px and wider (`duration-base`); it is decoration, so its alt is empty.
- Under 900px the row stacks: category, title, summary.
- Consumer provides: the items and each row's `href`.
""", """
  items: { title: string; summary?: string; year?: string; category?: string; stack?: string[]; href?: string; cover?: string; coverAsset?: string }[];
  /** Accessible name of the list. */
  label?: string;
  className?: string;
""", """
h(M.WorkIndex,{label:"Selected work",items:[{year:"2021–2023",title:"TOO APP",category:"Transportation",stack:["Laravel","GoLang","MySQL"],summary:"Full-stack ride-hailing platform with real-time GPS tracking, payment gateways, driver management and ERP/CRM."},{year:"2024–2025",title:"Team1",category:"Healthcare",stack:["Laravel","Node.js","MySQL"],summary:"Healthcare transport coordination with real-time emergency dispatch, medical team chat and patient tracking."},{year:"2022",title:"Mappy",category:"Navigation",stack:["ASP.NET","React","PostgreSQL"],summary:"Custom mapping engine with navigation, location services, route optimisation and enterprise mapping APIs."}]})
""")

comp("OfferList", "Site", 400, """
Services as rows: icon, title, what the client gets, and the price or "Ask for a quote" at the end.

- A price is written as a fact ("$100 / hour"). When there is none, the row says `quoteLabel`.
- The summary is one sentence about the outcome, not a feature list.
- Under 760px the summary and price stack under the title.
""", """
  items: { title: string; summary: string; icon?: IconName; price?: string; href?: string }[];
  /** Shown when an item has no price. Default "Ask for a quote". */
  quoteLabel?: string;
  label?: string;
  className?: string;
""", """
h(M.OfferList,{label:"Services",items:[{icon:"phone",title:"1-hour technical consultation",price:"$100 / hour",summary:"A focused one-hour video call on your architecture, stack, scaling or hiring questions — with written follow-up notes."},{icon:"code",title:"Full stack web development",summary:"End-to-end web platforms: APIs, dashboards and customer-facing apps built to scale."},{icon:"map-pin",title:"Real-time tracking & dispatch",summary:"Live GPS tracking, dispatch and notifications for fleets, rides, deliveries and field teams."}]})
""")

comp("PostList", "Site", 400, """
Blog posts as rows: reading time and tag, then the title, then an optional excerpt.

- The blog is written in Arabic with English technical terms inline. Give each Arabic item `lang="ar"` and `dir="rtl"` so it sets in Readex Pro, right-aligned, without tracking, even on an English page.
- Leave the English terms as they are inside the Arabic sentence; the browser orders them.
- Titles stay under 32 characters wide per line (`max-width: 32ch`) so they wrap into a block rather than one long line.
""", """
  items: { title: string; excerpt?: string; date?: string; readTime?: string; tag?: string; href?: string; lang?: string; dir?: "ltr" | "rtl" }[];
  label?: string;
  className?: string;
""", """
h(M.PostList,{label:"Latest posts",items:[{lang:"ar",dir:"rtl",readTime:"3 min",tag:"PostgreSQL",title:"ليه COUNT بطيء في PostgreSQL؟ وإمتى تستخدم reltuples بدالها"},{lang:"ar",dir:"rtl",readTime:"3 min",tag:"DevOps",title:"OIDC بدل AWS keys في GitHub Actions: امسح الـ secrets الثابتة من الـ CI"},{lang:"ar",dir:"rtl",readTime:"3 min",tag:"Observability",title:"Wide Events بدل metrics و logs و traces متفرقة — Full Stack Tips ج٣٧"}]})
""")

comp("Availability", "Site", 90, """
The "available for new projects" line: a lime dot that pulses every two seconds, and a short status.

- One per page, in the footer or the intro. It is a promise, so remove it when you are not taking work.
- The pulse stops under `prefers-reduced-motion`; the dot stays.
""", """
  /** Status text. Default "Available for new projects". */
  label?: string;
  children?: ReactNode;
  className?: string;
""", """
h("div",{className:"mh-stack"},h(M.Availability,null,"Available for new projects"),h("div",{lang:"ar",dir:"rtl"},h(M.Availability,null,"متاح لمشاريع جديدة")))
""")

comp("SpecPanel", "Site", 330, """
The side panel of a case study or service page: a price or headline figure, a short list of facts, and the actions.

- On service pages it leads with the price; on project pages leave `price` out and list role, year and stack.
- Stick it to the top of the column on desktop (`position: sticky; top: 96px`) and move it above the body under 900px.
- One primary action; a second one is `outline`.
""", """
  price?: string;
  priceNote?: string;
  items?: { label: string; value: ReactNode }[];
  actions?: ReactNode;
  /** Accessible name. Default "Details". */
  label?: string;
  className?: string;
""", """
h("div",{style:{maxWidth:300}},h(M.SpecPanel,{price:"$100",priceNote:"per hour",items:[{label:"Format",value:"One-hour video call"},{label:"You get",value:"Written follow-up notes"}],actions:[h(M.Button,{key:1},"Book a call"),h(M.Button,{key:2,variant:"outline",leadingIcon:"mail"},"Ask a question")]}))
""")
